// WEB LEAF — plain React DOM + Tailwind, following the APG menu-button
// pattern: a `aria-haspopup="menu"` trigger and a `role="menu"` surface whose
// items take REAL focus, one at a time, through a roving tabindex.
//
// The item order comes from the DOM rather than from a registry, which is the
// point dropdown.props.ts argues: the nodes on screen ARE the list, so the
// keyboard can never walk an order the user cannot see.
//
// SUB-MENUS are a second `role="menu"` nested inside the first, anchored to
// the `Dropdown.SubTrigger` item that opens it. Two things keep the nesting
// honest, and both are about scope: `items()` returns only the items whose
// NEAREST menu is the one being walked, so a parent never arrows into its
// child's rows; and each menu's key handler ignores keys that were pressed
// inside a nested menu, so one keystroke is answered by exactly one menu.
//
// ON A DEVICE THAT CANNOT HOVER, a sub-menu drills down instead: its rows
// replace the menu's in the same surface, under a Back row (dropdown.props.ts
// has the why). The mode is `(hover: none)` rather than `(pointer: coarse)`
// because hover is what the flyout depends on: a tablet with a trackpad
// attached hovers and keeps the flyout, and a stylus is coarse-free but still
// cannot rest on a row.
import * as React from 'react';

import { cn } from '../lib/cn';
import { anchoredEnter } from '../lib/motion';
import { disabledStyles, focusRing } from '../lib/styles';
import {
  DropdownContext,
  DropdownLevelContext,
  DropdownSubContext,
  useDrilledAway,
  useDropdownContext,
  useDropdownLevel,
  useDropdownState,
  useDropdownSubContext,
  useDropdownSubState,
  type DropdownIconOwnProps,
  type DropdownItemOwnProps,
  type DropdownRootOwnProps,
  type DropdownSubOwnProps,
} from './dropdown.props';
import { Icon } from '../lib/icon/icon.web';

const ITEM_SELECTOR =
  '[role="menuitem"]:not([aria-disabled="true"]), [role="menuitemradio"]:not([aria-disabled="true"])';
const MENU_SELECTOR = '[role="menu"]';

function items(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  // Scoped to THIS menu: a sub-menu's rows are descendants of the parent's
  // node too, and without the filter End would land on the last row of
  // whichever flyout happened to be open.
  // And visible: a drilled-in menu hides its other rows with `hidden`, which
  // takes them out of the walk as well as off the screen.
  return Array.from(menu.querySelectorAll<HTMLElement>(ITEM_SELECTOR)).filter(
    (item) => item.closest(MENU_SELECTOR) === menu && !item.closest('[hidden]'),
  );
}

const HOVERLESS = '(hover: none)';

function subscribeHoverless(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {};
  const query = window.matchMedia(HOVERLESS);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

/** True on a device whose primary pointer cannot hover — a touch screen. */
function useHoverless(): boolean {
  return React.useSyncExternalStore(
    subscribeHoverless,
    () => typeof window.matchMedia === 'function' && window.matchMedia(HOVERLESS).matches,
    () => false,
  );
}

function focusItem(menu: HTMLElement | null, index: number): void {
  const all = items(menu);
  if (all.length === 0) return;
  // Clamped, not wrapped — the same choice `stepEnabled` makes for Select, and
  // for the same reason: holding an arrow key settles at an end instead of
  // cycling forever. Home/End are the way to jump.
  const clamped = Math.max(0, Math.min(index, all.length - 1));
  all[clamped]?.focus();
}

/** True when the key was pressed on a row of `menu` itself, not of a nested menu. */
function ownsEvent(menu: HTMLElement | null, event: React.KeyboardEvent): boolean {
  return (event.target as HTMLElement | null)?.closest(MENU_SELECTOR) === menu;
}

/**
 * The vertical walk every menu shares — root and sub alike. Returns true when
 * it consumed the key, so the caller can layer its own keys (Escape, Tab,
 * ArrowLeft) on top without re-listing these.
 */
function walkMenu(menu: HTMLElement | null, event: React.KeyboardEvent): boolean {
  const all = items(menu);
  const current = all.indexOf(document.activeElement as HTMLElement);
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault();
      focusItem(menu, current + 1);
      return true;
    case 'ArrowUp':
      event.preventDefault();
      focusItem(menu, current - 1);
      return true;
    case 'Home':
      event.preventDefault();
      focusItem(menu, 0);
      return true;
    case 'End':
      event.preventDefault();
      focusItem(menu, all.length - 1);
      return true;
  }
  return false;
}

function useMergedRef<T>(
  ref: React.ForwardedRef<T>,
): [React.MutableRefObject<T | null>, (node: T | null) => void] {
  const inner = React.useRef<T | null>(null);
  const set = React.useCallback(
    (node: T | null) => {
      inner.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
  return [inner, set];
}

// `compact:` (see `[data-density]` in theme.css) is the measured menu: 7px
// above the first row, each row's highlight an inset pill 6px in from either
// panel edge, rounded at `md` inside a surface rounded at `lg` so the corners
// stay concentric, and the label 14px in (38px behind an icon). The shadow is NOT here: the root and the sub-menu
// each name their own, and two shadow utilities would be settled by stylesheet
// order rather than by which one the menu asked for.
const menuSurface =
  'z-20 flex w-max min-w-[12rem] flex-col rounded-md border-hairline border-popover-line bg-popover py-xs font-body text-sm text-ink compact:rounded-lg compact:px-0 compact:py-[7px]';

// `[&[hidden]]:hidden` because `flex` would otherwise beat the browser's own
// `[hidden]` rule wherever Tailwind's preflight is not loaded.
const itemSurface =
  '[&[hidden]]:hidden group flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center gap-sm px-sm py-xs text-left hover:bg-popover-hover focus:bg-popover-hover focus:outline-none compact:mx-[6px] compact:w-[calc(100%-12px)] compact:min-h-8 compact:rounded-md compact:py-0 compact:pl-sm compact:pr-[12px] compact:text-[13px]';

/** The leading icon: a 16px box, `ink` whenever its row is highlighted. */
function RowIcon({ icon, inert = false }: { icon: React.ReactNode; inert?: boolean }) {
  if (icon === undefined || icon === null) return null;
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-4 shrink-0 items-center justify-center text-muted',
        !inert && 'group-hover:text-ink group-focus:text-ink group-aria-expanded:text-ink',
      )}
    >
      {icon}
    </span>
  );
}

export interface DropdownRootProps extends DropdownRootOwnProps {
  children?: React.ReactNode;
}

const DropdownRoot = ({ open, defaultOpen, onOpenChange, children }: DropdownRootProps) => {
  const ctx = useDropdownState(open, defaultOpen, onOpenChange);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const { open: isOpen, setOpen } = ctx;

  React.useEffect(() => {
    if (!isOpen) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node | null)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isOpen, setOpen]);

  return (
    <DropdownContext.Provider value={ctx}>
      <div ref={rootRef} className="relative inline-flex">
        {children}
      </div>
    </DropdownContext.Provider>
  );
};

export type DropdownTriggerProps = React.ComponentPropsWithoutRef<'button'>;

const DropdownTrigger = React.forwardRef<HTMLButtonElement, DropdownTriggerProps>(
  ({ className, onClick, onKeyDown, ...props }, ref) => {
    const { open, setOpen, menuId, triggerId } = useDropdownContext('Trigger');
    return (
      <button
        ref={ref}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(!open);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          // ArrowDown/ArrowUp open the menu AND move into it, which is what
          // the APG pattern specifies — opening without entering leaves a
          // keyboard user with a menu they have to find a second time.
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={cn('cursor-pointer touch-manipulation', focusRing, disabledStyles, className)}
        {...props}
      />
    );
  },
);
DropdownTrigger.displayName = 'Dropdown.Trigger';

export type DropdownContentProps = React.ComponentPropsWithoutRef<'div'>;

const DropdownContent = React.forwardRef<HTMLDivElement, DropdownContentProps>(
  ({ className, children, onKeyDown, ...props }, ref) => {
    const { open, setOpen, menuId, triggerId } = useDropdownContext('Content');
    const [menuRef, setRefs] = useMergedRef(ref);
    const level = useDropdownLevel();

    // Mounted only while open, so mount IS open: focus the first item, and
    // hand focus back to the trigger on the way out. Without the return leg a
    // keyboard user is dropped at the top of the document every time a menu
    // closes.
    React.useEffect(() => {
      if (!open) return undefined;
      focusItem(menuRef.current, 0);
      return () => document.getElementById(triggerId)?.focus();
    }, [open, triggerId, menuRef]);

    if (!open) return null;

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      // A key pressed in an open sub-menu bubbles up through here. That menu
      // has already answered it; answering again would walk THIS menu's rows
      // from an index of -1.
      if (!ownsEvent(menuRef.current, event)) return;
      if (walkMenu(menuRef.current, event)) return;

      switch (event.key) {
        case 'Escape':
          event.preventDefault();
          setOpen(false);
          break;
        case 'Tab':
          // Tab leaves the menu entirely. NOT prevented — focus has to keep
          // going — but the menu closes behind it.
          setOpen(false);
          break;
      }
    };

    return (
      <div
        ref={setRefs}
        id={menuId}
        role="menu"
        aria-labelledby={triggerId}
        onKeyDown={handleKeyDown}
        className={cn(
          'absolute left-0 top-full mt-xs origin-top-left',
          menuSurface,
          'shadow-popover',
          anchoredEnter,
          className,
        )}
        {...props}
      >
        <DropdownLevelContext.Provider value={level}>{children}</DropdownLevelContext.Provider>
      </div>
    );
  },
);
DropdownContent.displayName = 'Dropdown.Content';

export interface DropdownItemProps
  extends Omit<React.ComponentPropsWithoutRef<'button'>, 'onSelect'>, DropdownItemOwnProps {}

const DropdownItem = React.forwardRef<HTMLButtonElement, DropdownItemProps>(
  (
    { className, children, disabled = false, onSelect, onClick, shortcut, icon, checked, ...props },
    ref,
  ) => {
    const { setOpen } = useDropdownContext('Item');
    const away = useDrilledAway();
    return (
      <button
        ref={ref}
        hidden={away || undefined}
        type="button"
        role={checked === undefined ? 'menuitem' : 'menuitemradio'}
        aria-checked={checked}
        // Roving tabindex: the menu is one tab stop, and the arrows move
        // within it. Every item is reachable by focus() and none by Tab.
        tabIndex={-1}
        // `aria-disabled` rather than the `disabled` attribute: a disabled
        // button is removed from the focus order entirely, and APG wants a
        // disabled menu item to stay arrow-reachable so its presence is
        // discoverable. The click guard below is what makes it inert.
        aria-disabled={disabled ? true : undefined}
        onClick={(event) => {
          if (disabled) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
          if (event.defaultPrevented) return;
          onSelect?.();
          // The ROOT's setOpen, however deep this item sits: choosing a
          // command closes the whole tree, not just the flyout it was in.
          setOpen(false);
        }}
        className={cn(
          itemSurface,
          disabled && 'cursor-not-allowed text-muted hover:bg-transparent',
          className,
        )}
        {...props}
      >
        <RowIcon icon={icon} inert={disabled} />
        {children}
        {shortcut !== undefined && (
          <span aria-hidden="true" className="ml-auto pl-md text-[11px] font-medium text-muted">
            {shortcut}
          </span>
        )}
        {checked !== undefined && (
          // The box is reserved whether or not it is checked, so a column of
          // choices keeps its trailing edge.
          <span
            aria-hidden="true"
            className={cn('size-3.5 shrink-0', shortcut === undefined ? 'ml-auto' : 'ml-sm')}
          >
            {checked && (
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3.5"
              >
                <path d="M3 8.5l3.2 3L13 4.5" />
              </svg>
            )}
          </span>
        )}
      </button>
    );
  },
);
DropdownItem.displayName = 'Dropdown.Item';

/**
 * A section heading inside the menu.
 *
 * `role="presentation"` removes it from the accessibility tree: `role="menu"`
 * requires its children to be menu items, groups or separators, and a stray
 * labelled node would be an `aria-required-children` failure. Sighted users get
 * the grouping; screen-reader users get an unbroken run of items, which is the
 * lesser of the two compromises available here.
 */
const DropdownLabel = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      hidden={useDrilledAway() || undefined}
      role="presentation"
      className={cn(
        'px-sm py-xs font-body text-xs font-semibold text-muted compact:px-[14px]',
        className,
      )}
      {...props}
    />
  ),
);
DropdownLabel.displayName = 'Dropdown.Label';

const DropdownDivider = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      hidden={useDrilledAway() || undefined}
      role="separator"
      className={cn('my-xs h-(--border-width-hairline) bg-popover-line', className)}
      {...props}
    />
  ),
);
DropdownDivider.displayName = 'Dropdown.Divider';

// ---------------------------------------------------------------------------
// Sub-menus.

export interface DropdownSubProps extends DropdownSubOwnProps {
  children?: React.ReactNode;
}

/**
 * Wraps one `SubTrigger` and its `SubContent`. As a flyout, the wrapper is
 * what it anchors to, and it is the hover boundary: the pointer leaving the
 * trigger AND the flyout together is what closes it, so crossing from one to
 * the other never does. `role="none"` keeps it out of the accessibility tree —
 * a `menu` may only own items, groups, separators and menus, and this is none
 * of those.
 */
const DropdownSub = ({ open, defaultOpen, onOpenChange, children }: DropdownSubProps) => {
  const ctx = useDropdownSubState(open, defaultOpen, onOpenChange, useHoverless());
  const { setOpen, drill, subMenuId } = ctx;
  const away = useDrilledAway(subMenuId);
  return (
    <DropdownSubContext.Provider value={ctx}>
      <div
        role="none"
        hidden={away || undefined}
        className="relative"
        onPointerLeave={(event) => {
          // A finger lifting off fires pointerleave too, right after the tap
          // that opened the sub — only a mouse leaving means "moved away".
          if (!drill && event.pointerType === 'mouse') setOpen(false);
        }}
      >
        {children}
      </div>
    </DropdownSubContext.Provider>
  );
};

export interface DropdownSubTriggerProps
  extends React.ComponentPropsWithoutRef<'button'>, DropdownIconOwnProps {}

// Long enough that a pointer passing over the row on its way down the menu
// does not flash the flyout open, short enough not to feel like waiting.
const HOVER_OPEN_DELAY_MS = 100;

/**
 * A menu item that opens a sub-menu instead of running a command. A mouse
 * resting on it opens the flyout after a short delay; ArrowRight, Enter, Space
 * and a press open it too, and move focus into it — the pointer user can see
 * the flyout, the keyboard user has to be put there. On a touch screen it
 * drills down, and hides itself while drilled in: the Back row repeats its label.
 */
const DropdownSubTrigger = React.forwardRef<HTMLButtonElement, DropdownSubTriggerProps>(
  (
    { className, children, icon, onClick, onKeyDown, onPointerEnter, onPointerLeave, ...props },
    ref,
  ) => {
    const { open, setOpen, subMenuId, subTriggerId, focusOnOpen, drill, setLabel } =
      useDropdownSubContext('SubTrigger');
    const hoverTimer = React.useRef<number | undefined>(undefined);
    React.useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

    React.useLayoutEffect(() => setLabel(children), [children, setLabel]);

    const openAndFocus = () => {
      // The sub-menu mounts on the next commit; its own effect focuses the
      // first row when it does (see `SubContent`). A synchronous focus here
      // would find nothing to land on.
      focusOnOpen.current = true;
      setOpen(true);
    };

    return (
      <button
        ref={ref}
        id={subTriggerId}
        hidden={(drill && open) || undefined}
        type="button"
        role="menuitem"
        tabIndex={-1}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? subMenuId : undefined}
        onPointerEnter={(event) => {
          onPointerEnter?.(event);
          if (event.defaultPrevented) return;
          // A tap arrives as a pointerenter first (iOS Safari: pointerType
          // "touch"), and its click would then toggle the sub straight shut.
          // Only a mouse hovers.
          if (drill || event.pointerType !== 'mouse') return;
          window.clearTimeout(hoverTimer.current);
          hoverTimer.current = window.setTimeout(() => {
            focusOnOpen.current = false;
            setOpen(true);
          }, HOVER_OPEN_DELAY_MS);
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          window.clearTimeout(hoverTimer.current);
        }}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          if (open) setOpen(false);
          else openAndFocus();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            openAndFocus();
          }
          // Enter and Space fall through to the button's native click.
        }}
        // An open flyout keeps its trigger highlighted; the chevron sits 13px
        // from the panel edge, so this row's trailing padding is the pill's 7.
        className={cn(itemSurface, 'aria-expanded:bg-popover-hover compact:pr-[7px]', className)}
        {...props}
      >
        <RowIcon icon={icon} />
        {children}
        <span aria-hidden="true" className="ml-auto inline-flex shrink-0 text-muted">
          <Icon name="chevron-right" size={16} />
        </span>
      </button>
    );
  },
);
DropdownSubTrigger.displayName = 'Dropdown.SubTrigger';

export type DropdownSubContentProps = React.ComponentPropsWithoutRef<'div'>;

const DropdownSubContent = React.forwardRef<HTMLDivElement, DropdownSubContentProps>(
  ({ className, children, onKeyDown, ...props }, ref) => {
    const { setOpen: setRootOpen } = useDropdownContext('SubContent');
    const { open, setOpen, subMenuId, subTriggerId, focusOnOpen, drill, label } =
      useDropdownSubContext('SubContent');
    const [menuRef, setRefs] = useMergedRef(ref);
    const level = useDropdownLevel();
    // Flies out to the right unless that would cross the viewport's edge, in
    // which case it mirrors to the left. Measured once per open, before paint.
    // A drilled-in list sits in the menu's own flow, so it never flips.
    const [flip, setFlip] = React.useState(false);
    React.useLayoutEffect(() => {
      const menu = menuRef.current;
      if (!open || drill || !menu) {
        setFlip(false);
        return;
      }
      const rect = menu.getBoundingClientRect();
      const parent = menu.parentElement?.getBoundingClientRect();
      const viewport = document.documentElement.clientWidth;
      setFlip(rect.right > viewport && (parent?.left ?? 0) - rect.width >= 0);
    }, [open, drill, menuRef]);

    // Same in-and-out leg as Content, ONE difference: focus moves in only
    // when a key or a press opened the flyout. A hover-opened flyout must not
    // pull focus — the pointer is on the trigger and the arrows should keep
    // walking the parent menu — and the trigger says which it was. A
    // drilled-in list always takes focus, onto its Back row: the row that
    // opened it is hidden, so focus left there would be nowhere.
    React.useEffect(() => {
      if (!open) return undefined;
      if (focusOnOpen.current || drill) focusItem(menuRef.current, 0);
      focusOnOpen.current = false;
      return () => {
        // Return focus only if it was IN the sub-menu. When the whole menu
        // closes, Content's cleanup has already put focus on the root
        // trigger, and this must not steal it back to a row that is gone.
        const active = document.activeElement;
        if (active === document.body || menuRef.current?.contains(active)) {
          document.getElementById(subTriggerId)?.focus();
        }
      };
    }, [open, subTriggerId, menuRef, focusOnOpen, drill]);

    if (!open) return null;

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (!ownsEvent(menuRef.current, event)) return;
      if (walkMenu(menuRef.current, event)) return;

      switch (event.key) {
        case 'ArrowLeft':
        case 'Escape':
          // APG: Escape closes the menu that CONTAINS focus and returns focus
          // to where it was opened from — one level, not the whole tree. A
          // drilled-in list goes back one level the same way.
          event.preventDefault();
          event.stopPropagation();
          setOpen(false);
          break;
        case 'Tab':
          setRootOpen(false);
          break;
      }
    };

    // Hidden, like every other row here, once a Sub inside this list drills
    // in further: Back goes one level at a time.
    const deeper = level.drilled !== null || undefined;

    return (
      <div
        ref={setRefs}
        id={subMenuId}
        role="menu"
        aria-labelledby={subTriggerId}
        onKeyDown={handleKeyDown}
        // As a flyout: overlapping the parent panel's edge by 2px, its first
        // row level with the trigger (the negative top cancels the surface's
        // own padding). No gap on purpose: a gap is a place the pointer can be
        // that is neither on the trigger nor in the flyout, and the wrapper
        // would close it mid-crossing. Drilled in: no surface of its own — it
        // IS the menu's surface now, in the rows' place.
        className={cn(
          drill
            ? 'flex flex-col'
            : cn(
                'absolute -top-xs compact:-top-[7px]',
                flip
                  ? 'right-[calc(100%-2px)] origin-top-right'
                  : 'left-[calc(100%-2px)] origin-top-left',
                menuSurface,
                'shadow-popover-nested',
                anchoredEnter,
              ),
          className,
        )}
        {...props}
      >
        {drill && (
          <>
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              hidden={deeper}
              // Named "Back <the trigger's name>", whatever the label is made
              // of: a referenced node counts even while hidden.
              aria-labelledby={`${subMenuId}-back ${subTriggerId}`}
              onClick={() => setOpen(false)}
              className={cn(itemSurface, 'gap-xs font-semibold')}
            >
              <span id={`${subMenuId}-back`} hidden>
                Back
              </span>
              <span aria-hidden="true" className="inline-flex text-muted">
                <Icon name="chevron-left" size={14} />
              </span>
              {label}
            </button>
            <div
              hidden={deeper}
              role="separator"
              className="my-xs h-(--border-width-hairline) bg-popover-line"
            />
          </>
        )}
        <DropdownLevelContext.Provider value={level}>{children}</DropdownLevelContext.Provider>
      </div>
    );
  },
);
DropdownSubContent.displayName = 'Dropdown.SubContent';

export const Dropdown = {
  Root: DropdownRoot,
  Trigger: DropdownTrigger,
  Content: DropdownContent,
  Item: DropdownItem,
  Label: DropdownLabel,
  Divider: DropdownDivider,
  Sub: DropdownSub,
  SubTrigger: DropdownSubTrigger,
  SubContent: DropdownSubContent,
};
