// NATIVE LEAF — RN primitives over @insolvia-ai/tokens.
//
// The menu is inline and absolutely positioned under the trigger, as Select's
// list is, and it is driven by press rather than by focus: React Native has no
// roving tabindex to rove, and a touch screen has no arrow keys to rove with.
// The web leaf's whole keyboard walk therefore has no counterpart here — which
// is why dropdown.props.ts deliberately keeps the grammar OUT of the shared
// module rather than sharing a machine only one leaf could ever run.
//
// Dismissal is the same limitation Popover's native leaf documents: without a
// Modal there is no press-anywhere to listen for, so the menu closes by
// choosing an item or pressing the trigger again.
//
// SUB-MENUS FLY OUT when there is room, and DRILL DOWN when there is not.
// This leaf also renders on desktop web through react-native-web, where a
// drill-down inside a menu is the wrong shape — so on a window at least
// FLYOUT_MIN_WINDOW wide, with FLYOUT_ROOM to spare beside the measured panel,
// the sub-menu is a second panel absolutely positioned to its right (or left,
// if only that side has room), overlapping the parent by 2dp with its first
// row level with the trigger, as the web leaf's is. On a phone there is no
// room beside a menu that already sits at the edge of the screen, so pressing
// the sub trigger replaces the menu's rows with the sub-menu's, in the same
// surface, under a Back row carrying the trigger's label — the shape a
// phone's own menus take (dropdown.props.ts has the mechanism). Either way
// the roles are the web leaf's exactly: a `menuitem` with
// `aria-haspopup="menu"` and `aria-expanded`, and a second `menu` labelled by
// it.
import * as React from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { shadows, spacing } from '@insolvia-ai/tokens';

import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import {
  useNativeBorderWidths,
  useNativeColors,
  useNativeDensity,
  useNativeRadii,
} from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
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
import { Icon } from '../lib/icon/icon.native';
import {
  OverlayPortal,
  overlayPortalEnabled,
  overlayPortalPosition,
  useOverlayAnchor,
} from '../lib/overlay-portal.native';

// Narrower than this the window is a phone's, and a sub-menu unfolds inline.
const FLYOUT_MIN_WINDOW = 640;
// The room a flyout needs beside its parent panel: the panel's own minWidth.
const FLYOUT_ROOM = 192;

const HOVER_OPEN_DELAY_MS = 100;

type FlyoutSide = 'left' | 'right' | null;

/**
 * Where the nearest enclosing panel sits in the window, once measured. Null
 * until then — measurement can only VETO a flyout, never be required for
 * one, so a panel that is never measured (a test, a first frame) still flies
 * out on a wide window.
 */
const PanelRectContext = React.createContext<{ x: number; width: number } | null>(null);
const FlyoutSideContext = React.createContext<FlyoutSide>(null);
// The Root's View, which an open menu measures to place itself when it
// portals out (see DropdownContent).
const DropdownAnchorContext = React.createContext<React.RefObject<View | null> | null>(null);

function usePanelRect(onLayout: ViewProps['onLayout']) {
  const ref = React.useRef<View>(null);
  const [rect, setRect] = React.useState<{ x: number; width: number } | null>(null);
  const handleLayout = (event: LayoutChangeEvent) => {
    onLayout?.(event);
    ref.current?.measureInWindow((x, _y, width) => setRect({ x, width }));
  };
  return { ref, rect, onLayout: handleLayout };
}

// The few DOM members this needs, typed here because the native program has
// no DOM lib; reached only when react-native-web renders the leaf.
interface WebNode {
  querySelectorAll(selector: string): ArrayLike<WebNode>;
  closest(selector: string): unknown;
  getAttribute(name: string): string | null;
  focus(): void;
  addEventListener(type: 'keydown', listener: (event: WebKey) => void): void;
  removeEventListener(type: 'keydown', listener: (event: WebKey) => void): void;
}
interface WebKey {
  key: string;
  preventDefault(): void;
}
const webDocument = () =>
  (
    globalThis as {
      document?: { activeElement: unknown; getElementById(id: string): WebNode | null };
    }
  ).document;

/**
 * In a browser (react-native-web) the panel is a real DOM node, so it gets the
 * web leaf's keyboard model: focus the first row on open, Up/Down/Home/End
 * move between rows, and focus goes back to the trigger on close. A device
 * has no focus to move for a touch menu, so this does nothing there.
 */
function useWebMenuKeyboard(ref: React.RefObject<View | null>, open: boolean, triggerId: string) {
  React.useEffect(() => {
    const doc = webDocument();
    if (Platform.OS !== 'web' || !open || !doc) return undefined;
    const node = ref.current as unknown as WebNode | null;
    if (!node) return undefined;
    // This panel's own rows; a flyout's rows sit inside its own [role="menu"].
    const rows = () =>
      Array.from(node.querySelectorAll('[role^="menuitem"]')).filter(
        (row) =>
          row.closest('[role="menu"]') === node && row.getAttribute('aria-disabled') !== 'true',
      );
    rows()[0]?.focus();
    const onKeyDown = (event: WebKey) => {
      const all = rows();
      const at = all.indexOf(doc.activeElement as WebNode);
      if (all.length === 0 || at < 0) return;
      const to = (
        {
          ArrowDown: (at + 1) % all.length,
          ArrowUp: (at - 1 + all.length) % all.length,
          Home: 0,
          End: all.length - 1,
        } as Record<string, number>
      )[event.key];
      if (to === undefined) return;
      event.preventDefault();
      all[to]?.focus();
    };
    node.addEventListener('keydown', onKeyDown);
    return () => {
      node.removeEventListener('keydown', onKeyDown);
      doc.getElementById(triggerId)?.focus();
    };
  }, [ref, open, triggerId]);
}

function useFlyoutSide(): FlyoutSide {
  const { width } = useWindowDimensions();
  const panel = React.useContext(PanelRectContext);
  if (width < FLYOUT_MIN_WINDOW) return null;
  if (!panel || panel.x + panel.width + FLYOUT_ROOM <= width) return 'right';
  if (panel.x - FLYOUT_ROOM >= 0) return 'left';
  return null;
}

export interface DropdownRootProps extends DropdownRootOwnProps {
  children?: React.ReactNode;
}

const DropdownRoot = ({ open, defaultOpen, onOpenChange, children }: DropdownRootProps) => {
  const ctx = useDropdownState(open, defaultOpen, onOpenChange);
  const rootRef = React.useRef<View | null>(null);
  // A portaled menu has no sibling to beat, so the root elevates only where
  // the menu renders inline (a real device).
  const elevate = ctx.open && !overlayPortalEnabled();
  return (
    <DropdownContext.Provider value={ctx}>
      <DropdownAnchorContext.Provider value={rootRef}>
        <View ref={rootRef} style={[styles.root, elevate && styles.rootOpen]}>
          {children}
        </View>
      </DropdownAnchorContext.Provider>
    </DropdownContext.Provider>
  );
};

export interface DropdownTriggerProps {
  children?: React.ReactNode;
}

const DropdownTrigger = ({ children }: DropdownTriggerProps) => {
  const { open, setOpen, menuId, triggerId } = useDropdownContext('Trigger');
  const c = useNativeColors();
  const body = useNativeBodyFamily();

  const webAria = {
    'aria-haspopup': 'menu',
    ...(open ? { 'aria-controls': menuId } : {}),
  } as object;

  const ring = useNativeFocusRing();
  return (
    <Pressable
      nativeID={triggerId}
      accessibilityRole="button"
      // Both spellings — accordion.native.tsx has the reasoning: a device
      // reads the nested state, react-native-web only the flat prop.
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      {...webAria}
      onPress={() => setOpen(!open)}
      onFocus={ring.focus}
      onBlur={ring.blur}
      style={[styles.trigger, ring.ringStyle ?? suppressPlatformFocusRing]}
    >
      <Text style={[styles.triggerLabel, { fontFamily: body }, { color: c.ink }]}>{children}</Text>
    </Pressable>
  );
};

export interface DropdownContentProps extends ViewProps {
  children?: React.ReactNode;
}

const DropdownContent = ({ style, children, onLayout, ...props }: DropdownContentProps) => {
  const { open, menuId, triggerId } = useDropdownContext('Content');
  const level = useDropdownLevel();
  const surface = usePanelSurface();
  const panel = usePanelRect(onLayout);
  // In a browser the open menu portals to document.body, placed from the
  // measured Root. Inline, its zIndex only ordered it against the Root's
  // SIBLINGS — react-native-web makes every View a stacking context — so a
  // card further down the page painted over the menu. overlay-portal.native.ts
  // has the whole story; Select's list took the same fix. On a real device
  // `anchor` stays null and the menu renders inline as before.
  const anchorRef = React.useContext(DropdownAnchorContext);
  const portalEnabled = overlayPortalEnabled();
  const anchor = useOverlayAnchor(open, anchorRef ?? NO_ANCHOR);
  // Mounted, not merely open: a portaled menu waits one layout effect for its
  // anchor, and the first row can only take focus once it exists.
  useWebMenuKeyboard(panel.ref, open && (!portalEnabled || anchor !== null), triggerId);
  if (!open) return null;

  // RN's `Role` union carries 'menu' and 'menuitem'; `aria-labelledby` on a
  // View does not exist in its types, and react-native-web forwards it to the
  // DOM regardless — the same containment shape as Select's native leaf.
  const webAria = { 'aria-labelledby': triggerId } as object;

  const menu = (
    <View
      nativeID={menuId}
      role="menu"
      {...webAria}
      style={
        anchor
          ? [contentWidth, surface, portaledPlacement(anchor, style)]
          : [styles.content, contentWidth, surface, style]
      }
      {...props}
      ref={panel.ref}
      onLayout={panel.onLayout}
    >
      <PanelRectContext.Provider value={panel.rect}>
        <DropdownLevelContext.Provider value={level}>{children}</DropdownLevelContext.Provider>
      </PanelRectContext.Provider>
    </View>
  );
  // Waits for the first measurement (a layout effect, so never painted).
  return portalEnabled ? anchor !== null && <OverlayPortal>{menu}</OverlayPortal> : menu;
};

const NO_ANCHOR: React.RefObject<View | null> = { current: null };

/**
 * The caller's `style` re-read for a menu that portaled out. Its offsets were
 * written against the Root (`right: 0, left: 'auto'` to end-align a menu under
 * a trigger at the edge of a toolbar), so they are kept as alignment against
 * the measured Root rather than dropped; everything else (a minWidth, a
 * colour) passes through.
 */
function portaledPlacement(
  anchor: { bottom: number; left: number; right: number },
  style: DropdownContentProps['style'],
): ViewStyle {
  const {
    position: _position,
    top: _top,
    bottom: _bottom,
    left,
    right,
    marginTop,
    ...rest
  } = StyleSheet.flatten(style) ?? {};
  const top = anchor.bottom + (typeof marginTop === 'number' ? marginTop : spacing.xs);
  const endAligned = typeof right === 'number' && typeof left !== 'number';
  return {
    ...rest,
    ...overlayPortalPosition(
      endAligned
        ? { top, right: anchor.right - right }
        : { top, left: anchor.left + (typeof left === 'number' ? left : 0) },
    ),
  };
}

/** The panel chrome the menu and a flown-out sub-menu share. */
function usePanelSurface(shadow: string = shadows.popover) {
  const c = useNativeColors();
  const r = useNativeRadii();
  const bw = useNativeBorderWidths();
  const compact = useNativeDensity() === 'compact';
  return [
    styles.panel,
    compact && styles.panelCompact,
    { borderRadius: compact ? r.lg : r.md, borderWidth: bw.hairline },
    { borderColor: c.popoverLine, backgroundColor: c.popover, boxShadow: shadow },
  ];
}

/**
 * The leading icon: a 16dp box, `ink` while its row is highlighted. A string
 * is drawn as a glyph in that colour; any other node brings its own.
 */
function RowIcon({ icon, highlighted }: DropdownIconOwnProps & { highlighted: boolean }) {
  const c = useNativeColors();
  if (icon === undefined || icon === null) return null;
  return (
    <View aria-hidden style={styles.icon}>
      {typeof icon === 'string' ? (
        // A glyph in a fixed box — the body family carve-out.
        <Text style={[styles.iconGlyph, { color: highlighted ? c.ink : c.muted }]}>{icon}</Text>
      ) : (
        icon
      )}
    </View>
  );
}

export interface DropdownItemProps extends DropdownItemOwnProps {
  children?: React.ReactNode;
}

/**
 * The row surface every item shares: a highlight on hover (a pointer, or
 * react-native-web in a browser) as well as on press, and the compact
 * density's 32dp inset row with its own rounded highlight — the web leaf's
 * `compact:` classes.
 */
function useItemSurface(disabled: boolean, held = false) {
  const c = useNativeColors();
  const r = useNativeRadii();
  const compact = useNativeDensity() === 'compact';
  const [hovered, setHovered] = React.useState(false);
  // Keyboard focus highlights a row as hover does, as `focus:bg-popover-hover`
  // does on web; react-native-web moves focus between rows (see Content).
  const [focused, setFocused] = React.useState(false);
  const lit = hovered || focused || held;
  return {
    compact,
    highlighted: lit && !disabled,
    hoverProps: {
      onHoverIn: () => setHovered(true),
      onHoverOut: () => setHovered(false),
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
    style: ({ pressed }: { pressed: boolean }) => [
      styles.item,
      compact && [styles.itemCompact, { borderRadius: r.md }],
      (pressed || lit) && !disabled ? { backgroundColor: c.popoverHover } : null,
    ],
  };
}

const DropdownItem = ({
  disabled = false,
  onSelect,
  shortcut,
  icon,
  checked,
  children,
}: DropdownItemProps) => {
  const { setOpen } = useDropdownContext('Item');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const surface = useItemSurface(disabled);
  if (useDrilledAway()) return null;
  return (
    <Pressable
      // A choice: a device reads accessibilityRole + the nested state;
      // react-native-web reads `role` and the flat `aria-checked`, and axe
      // allows `aria-checked` only on `menuitemradio`, which RN's `Role` union
      // lacks — hence the cast.
      role={checked === undefined ? 'menuitem' : ('menuitemradio' as 'menuitem')}
      {...(checked === undefined
        ? null
        : { accessibilityRole: 'menuitem' as const, accessibilityState: { checked, disabled } })}
      aria-checked={checked}
      // Matches the web leaf: `aria-disabled` rather than removal, so the item
      // stays discoverable, with the press guard making it inert.
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => {
        if (disabled) return;
        onSelect?.();
        setOpen(false);
      }}
      {...surface.hoverProps}
      style={surface.style}
    >
      <RowIcon icon={icon} highlighted={surface.highlighted} />
      <Text
        style={[
          styles.itemLabel,
          surface.compact && styles.itemLabelCompact,
          { fontFamily: body },
          { color: disabled ? c.muted : c.ink },
        ]}
      >
        {children}
      </Text>
      {shortcut !== undefined && (
        <Text aria-hidden style={[styles.shortcut, { fontFamily: body }, { color: c.muted }]}>
          {shortcut}
        </Text>
      )}
      {checked !== undefined && (
        // Reserved whether or not checked, as on web. A glyph in a fixed box.
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          style={[styles.check, shortcut === undefined ? styles.checkAuto : styles.checkAfter]}
        >
          {checked && <Text style={[styles.checkGlyph, { color: c.ink }]}>✓</Text>}
        </View>
      )}
    </Pressable>
  );
};

/**
 * A section heading. Hidden from assistive tech for the same reason the web
 * leaf hides it: `role="menu"` wants menu items, groups and separators as its
 * children, and a labelled stray would be an `aria-required-children` failure.
 */
const DropdownLabel = ({ children }: { children?: React.ReactNode }) => {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  if (useDrilledAway()) return null;
  return (
    <View accessible={false} style={[styles.label, compact && styles.labelCompact]}>
      <Text style={[styles.labelText, { fontFamily: body }, { color: c.muted }]}>{children}</Text>
    </View>
  );
};

const DropdownDivider = () => {
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  if (useDrilledAway()) return null;
  return (
    <View
      role="separator"
      style={[styles.divider, { height: bw.hairline, backgroundColor: c.popoverLine }]}
    />
  );
};

// ---------------------------------------------------------------------------
// Sub-menus.

export interface DropdownSubProps extends DropdownSubOwnProps {
  children?: React.ReactNode;
}

const DropdownSub = ({ open, defaultOpen, onOpenChange, children }: DropdownSubProps) => {
  const side = useFlyoutSide();
  // No room for a flyout: drill down instead.
  const ctx = useDropdownSubState(open, defaultOpen, onOpenChange, side === null);
  if (useDrilledAway(ctx.subMenuId)) return null;
  return (
    <DropdownSubContext.Provider value={ctx}>
      <FlyoutSideContext.Provider value={side}>
        {/* `accessible={false}`, the same hiding Label uses: a `menu` may own
            items, groups, separators and menus, and this wrapper is none. It
            is also the hover boundary of a flyout, as the web leaf's is, and
            lifts an open one above the rows painted after it. */}
        <View
          accessible={false}
          onPointerLeave={side ? () => ctx.setOpen(false) : undefined}
          style={side && ctx.open ? styles.subOpen : null}
        >
          {children}
        </View>
      </FlyoutSideContext.Provider>
    </DropdownSubContext.Provider>
  );
};

export interface DropdownSubTriggerProps extends DropdownIconOwnProps {
  children?: React.ReactNode;
}

const DropdownSubTrigger = ({ icon, children }: DropdownSubTriggerProps) => {
  const { open, setOpen, subMenuId, subTriggerId, drill, setLabel } =
    useDropdownSubContext('SubTrigger');
  const side = React.useContext(FlyoutSideContext);
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  // An open flyout keeps its trigger highlighted, as on web.
  const surface = useItemSurface(false, side !== null && open);
  const hoverTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(hoverTimer.current), []);

  React.useLayoutEffect(() => setLabel(children), [children, setLabel]);

  const webAria = {
    'aria-haspopup': 'menu',
    ...(open ? { 'aria-controls': subMenuId } : {}),
  } as object;

  return (
    <Pressable
      nativeID={subTriggerId}
      role="menuitem"
      // Both spellings, as accordion.native.tsx explains: react-native-web
      // reads the flat prop and ignores the nested state's `expanded`, and
      // a device reads the nested state.
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      {...webAria}
      onPress={() => setOpen(!open)}
      onHoverIn={() => {
        surface.hoverProps.onHoverIn();
        // Hover opens only a flyout — unfolding inline would shove the rows
        // below out from under the pointer — and after the web leaf's short
        // delay, so a pointer passing over the row does not flash it open.
        if (side) hoverTimer.current = setTimeout(() => setOpen(true), HOVER_OPEN_DELAY_MS);
      }}
      onHoverOut={() => {
        surface.hoverProps.onHoverOut();
        clearTimeout(hoverTimer.current);
      }}
      style={(state) => [
        surface.style(state),
        styles.subTrigger,
        surface.compact && styles.subTriggerCompact,
        // Hidden, not unmounted, while drilled in: the sub-menu is labelled
        // by this row's id, and the Back row repeats its label.
        drill && open ? styles.gone : null,
      ]}
    >
      <RowIcon icon={icon} highlighted={surface.highlighted} />
      <Text
        style={[
          styles.itemLabel,
          surface.compact && styles.itemLabelCompact,
          { fontFamily: body },
          { color: c.ink },
        ]}
      >
        {children}
      </Text>
      {/* A chevron in a fixed box — the carve-out from the body family. */}
      <View aria-hidden style={styles.subGlyphBox}>
        <Icon name="chevron-right" size={16} color={c.muted} />
      </View>
    </Pressable>
  );
};

export interface DropdownSubContentProps extends ViewProps {
  children?: React.ReactNode;
}

const DropdownSubContent = ({ style, children, onLayout, ...props }: DropdownSubContentProps) => {
  const { open, setOpen, subMenuId, subTriggerId, drill, label } =
    useDropdownSubContext('SubContent');
  const side = React.useContext(FlyoutSideContext);
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  const body = useNativeBodyFamily();
  const surface = usePanelSurface(shadows.popoverNested);
  const backSurface = useItemSurface(false);
  const compact = useNativeDensity() === 'compact';
  const panel = usePanelRect(onLayout);
  const level = useDropdownLevel();
  const back = React.useRef<View>(null);
  // In a browser a drilled-in list gets the menu's keyboard walk, which lands
  // focus on its first row — the Back row — as the web leaf does: the row that
  // opened it is hidden, so focus left there would be nowhere. A flyout keeps
  // focus where it is, as a hover-opened flyout must.
  useWebMenuKeyboard(panel.ref, open && drill, subTriggerId);

  // A device has no DOM focus to move; it gets an accessibility event instead.
  React.useEffect(() => {
    const node = back.current;
    if (!open || !drill || !node || Platform.OS === 'web') return;
    AccessibilityInfo.sendAccessibilityEvent(node, 'focus');
  }, [open, drill]);

  if (!open) return null;

  const webAria = { 'aria-labelledby': subTriggerId } as object;
  // Once a Sub in this list drills in further, its Back row goes too.
  const deeper = level.drilled !== null;

  return (
    <View
      nativeID={subMenuId}
      role="menu"
      {...webAria}
      style={[
        // Drilled in: no surface of its own — it IS the menu's surface now,
        // in the rows' place.
        side === null
          ? null
          : [
              surface,
              styles.flyout,
              side === 'right' ? styles.flyoutRight : styles.flyoutLeft,
              // The negative top cancels the panel's own padding, so the
              // flyout's first row sits level with its trigger.
              { top: compact ? -PANEL_PAD_COMPACT : -spacing.xs },
            ],
        style,
      ]}
      {...props}
      ref={panel.ref}
      onLayout={panel.onLayout}
    >
      {drill && !deeper && (
        <>
          <Pressable
            ref={back}
            role="menuitem"
            // The web leaf names it "Back <label>" by reference; a View
            // cannot, so a label that is not plain text reads as itself.
            aria-label={typeof label === 'string' ? `Back ${label}` : undefined}
            onPress={() => setOpen(false)}
            {...backSurface.hoverProps}
            style={(state) => [backSurface.style(state), styles.back]}
          >
            {/* A chevron in a fixed box — the carve-out from the body family. */}
            <Icon name="chevron-left" size={14} color={c.muted} />
            <Text
              style={[
                styles.itemLabel,
                backSurface.compact && styles.itemLabelCompact,
                styles.backLabel,
                { fontFamily: body, color: c.ink },
              ]}
            >
              {label}
            </Text>
          </Pressable>
          <View
            role="separator"
            style={[styles.divider, { height: bw.hairline, backgroundColor: c.popoverLine }]}
          />
        </>
      )}
      <PanelRectContext.Provider value={panel.rect}>
        <DropdownLevelContext.Provider value={level}>{children}</DropdownLevelContext.Provider>
      </PanelRectContext.Provider>
    </View>
  );
};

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

// Compact panel padding above the first row and below the last.
const PANEL_PAD_COMPACT = 7;

// In react-native-web an absolute box's width is capped by its containing
// block (the Root, often just a small trigger), so long rows wrapped there.
// Yoga sizes it to its content on a device; the web leaf says `w-max`.
const contentWidth = (Platform.OS === 'web' ? { width: 'max-content' } : null) as ViewStyle | null;

const styles = StyleSheet.create({
  root: { position: 'relative', alignSelf: 'flex-start' },
  rootOpen: { zIndex: 20 },
  trigger: { alignSelf: 'flex-start' },
  // Regular weight: the web trigger is a bare button and sets none.
  triggerLabel: { ...textScale.base },
  content: { position: 'absolute', top: '100%', left: 0, marginTop: spacing.xs, zIndex: 20 },
  panel: { minWidth: FLYOUT_ROOM, paddingVertical: spacing.xs },
  // Compact: rows are pills inset from the panel edge (itemCompact), so the
  // panel itself pads only above and below.
  panelCompact: { paddingVertical: PANEL_PAD_COMPACT, paddingHorizontal: 0 },
  item: {
    // Matches the web leaf's `min-h-[44px]` — the WCAG 2.5.5 target-size floor
    // Select's option rows already hold.
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  // Compact density: 32dp rows, above the 24px WCAG 2.5.8 floor.
  // The highlight is a pill 6dp in from each panel edge; the label sits 14dp in.
  itemCompact: {
    minHeight: 32,
    paddingVertical: 0,
    marginHorizontal: 6,
    paddingLeft: spacing.sm,
    paddingRight: 12,
  },
  icon: {
    width: 16,
    height: 16,
    marginRight: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlyph: { fontSize: 13, lineHeight: 16 },
  itemLabel: { ...textScale.sm, flexShrink: 1 },
  itemLabelCompact: { fontSize: 13, lineHeight: 18 },
  shortcut: {
    marginLeft: 'auto',
    paddingLeft: spacing.md,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '500',
  },
  check: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  checkAuto: { marginLeft: 'auto', marginRight: 0 },
  checkAfter: { marginLeft: spacing.sm },
  checkGlyph: { fontSize: 12, lineHeight: 14, fontWeight: '600' },
  label: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  labelCompact: { paddingHorizontal: 14 },
  labelText: { ...textScale.xs, fontWeight: '600' },
  divider: { marginVertical: spacing.xs },
  subTrigger: { flexDirection: 'row', alignItems: 'center' },
  // The chevron's box ends 13dp from the panel edge: the pill's 6 plus 7.
  subTriggerCompact: { paddingRight: 7 },
  subGlyphBox: { marginLeft: 'auto', paddingLeft: spacing.sm },
  subOpen: { zIndex: 1 },
  // Overlapping the parent panel's edge by 2dp, as the web leaf's flyout does.
  flyout: { position: 'absolute' },
  flyoutRight: { left: '100%', marginLeft: -2 },
  flyoutLeft: { right: '100%', marginRight: -2 },
  back: { justifyContent: 'flex-start', gap: spacing.xs },
  backLabel: { fontWeight: '600' },
  gone: { display: 'none' },
});
