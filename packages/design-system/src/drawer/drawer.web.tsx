// WEB LEAF — plain React DOM + Tailwind. A modal dialog anchored to an edge.
//
// Everything Dialog's web leaf does, this does: portal to document.body,
// `role="dialog"`/`aria-modal`, a hand-rolled focus trap with focus-return to
// the opener, Escape and backdrop-click dismissal, and a body scroll lock.
// Closed means unmounted, so the panel's MOUNT effects are its open effects.
//
// The panel is the only thing that differs, and `sideStyles` holds that.
//
// Every panel carries a × in its top corner (`closeButton`, on by default),
// and a bottom one a handle that drags it away — pointer events on the handle
// strip only, captured so the drag survives leaving the strip, and never on
// the body, which keeps its own scroll.
//
// `Drawer.Root`'s `container` aims both portals somewhere other than the body,
// for the fullscreen case; dialog.web.tsx's header carries the reasoning and
// the positioning note, which applies here unchanged — `sideStyles` is
// `inset-*` on a `fixed` box, so it resolves against the viewport wherever the
// panel is mounted, and only a transform/filter/contain/will-change ancestor
// inside the container would re-anchor it.
import * as React from 'react';
import { createPortal } from 'react-dom';

import { cn } from '../lib/cn';
import { Icon } from '../lib/icon/icon.web';
import { scrimEnter } from '../lib/motion';
import { coarseTouchOverlay, disabledStyles, focusRing } from '../lib/styles';
import {
  canRound,
  DEFAULT_DRAWER_CLOSE_LABEL,
  DrawerPanelContext,
  DrawerRootContext,
  hasDragHandle,
  shouldDismissDrag,
  sideEnterStyles,
  sideStyles,
  useDrawerRootContext,
  useDrawerState,
  type DrawerPanelOwnProps,
  type DrawerRootOwnProps,
  type DrawerSide,
} from './drawer.props';

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/** Keep Tab / Shift+Tab cycling inside the panel. Same walk as Dialog's. */
function trapTabKey(
  event: React.KeyboardEvent<HTMLDivElement>,
  panel: HTMLDivElement | null,
): void {
  if (!panel) return;
  const focusables = Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector));
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === panel)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || active === panel)) {
    event.preventDefault();
    first.focus();
  }
}

// WEB-ONLY, and its own context rather than a member on DrawerContextValue:
// `drawer.props.ts` is compiled by the native program, which has no DOM lib.
// Same split as Dialog's, for the same reason.
const DrawerPortalContext = React.createContext<HTMLElement | null>(null);

/** Where the parts portal: the Root's `container`, else `document.body`. */
function usePortalContainer(): HTMLElement {
  return React.useContext(DrawerPortalContext) ?? document.body;
}

export interface DrawerRootProps extends DrawerRootOwnProps {
  children?: React.ReactNode;
  /**
   * Portal the backdrop and panel into this element instead of
   * `document.body`. Omitted or `null` is today's behavior exactly. An
   * ELEMENT, not a ref — see `DialogRootProps.container` for why.
   */
  container?: HTMLElement | null | undefined;
}

const DrawerRoot = ({
  open,
  defaultOpen,
  onOpenChange,
  side = 'right',
  container = null,
  children,
}: DrawerRootProps) => {
  const state = useDrawerState(open, defaultOpen, onOpenChange);
  const ctx = React.useMemo(() => ({ ...state, side }), [state, side]);
  return (
    <DrawerRootContext.Provider value={ctx}>
      <DrawerPortalContext.Provider value={container}>{children}</DrawerPortalContext.Provider>
    </DrawerRootContext.Provider>
  );
};

const DrawerTrigger = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<'button'>>(
  ({ className, onClick, ...props }, ref) => {
    const { open, setOpen } = useDrawerRootContext('Trigger');
    return (
      <button
        ref={ref}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(true);
        }}
        className={cn('cursor-pointer', focusRing, disabledStyles, className)}
        {...props}
      />
    );
  },
);
DrawerTrigger.displayName = 'Drawer.Trigger';

const DrawerBackdrop = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<'div'>>(
  ({ className, onClick, ...props }, ref) => {
    const { open, setOpen } = useDrawerRootContext('Backdrop');
    const container = usePortalContainer();
    if (!open) return null;
    return createPortal(
      <div
        ref={ref}
        data-drawer-backdrop=""
        aria-hidden="true"
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(false);
        }}
        className={cn('fixed inset-0 z-40 bg-overlay-scrim/40', scrimEnter, className)}
        {...props}
      />,
      container,
    );
  },
);
DrawerBackdrop.displayName = 'Drawer.Backdrop';

// `title` is the panel's heading here, not the HTML tooltip attribute.
export interface DrawerPanelProps
  extends Omit<React.ComponentPropsWithoutRef<'div'>, 'title'>, DrawerPanelOwnProps {}

/**
 * The handle's drag, in pointer events: how far down the panel has been pulled
 * (never up past rest), and the strip's handlers. Velocity is the last move's
 * distance over its elapsed ms (a frame at least), the same unit RN's `vy` is in.
 */
function useDragToDismiss(close: () => void) {
  const [offset, setOffset] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const start = React.useRef<number | null>(null);
  const last = React.useRef({ y: 0, t: 0, v: 0 });

  const handlers = {
    onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
      start.current = event.clientY;
      last.current = { y: event.clientY, t: event.timeStamp, v: 0 };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      setDragging(true);
    },
    onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
      if (start.current === null) return;
      const elapsed = event.timeStamp - last.current.t;
      // A frame at least: two events a fraction of a ms apart would otherwise
      // read as an enormous flick.
      const v = (event.clientY - last.current.y) / Math.max(elapsed, 16);
      last.current = { y: event.clientY, t: event.timeStamp, v };
      setOffset(Math.max(0, event.clientY - start.current));
    },
    onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
      if (start.current === null) return;
      const distance = Math.max(0, event.clientY - start.current);
      start.current = null;
      setDragging(false);
      if (shouldDismissDrag(distance, last.current.v)) close();
      else setOffset(0);
    },
    onPointerCancel() {
      start.current = null;
      setDragging(false);
      setOffset(0);
    },
  };
  return { offset, dragging, handlers };
}

const DrawerPanelImpl = React.forwardRef<HTMLDivElement, DrawerPanelProps>(
  (
    {
      className,
      side: sideProp,
      closeButton = true,
      closeLabel = DEFAULT_DRAWER_CLOSE_LABEL,
      title,
      rounded = false,
      children,
      onKeyDown,
      style,
      ...props
    },
    ref,
  ) => {
    const { setOpen, titleId, descriptionId, side: rootSide } = useDrawerRootContext('Panel');
    const container = usePortalContainer();
    const side = sideProp ?? rootSide;
    const handle = hasDragHandle(side);
    const close = React.useCallback(() => setOpen(false), [setOpen]);
    const drag = useDragToDismiss(close);
    const panelCtx = React.useMemo(() => ({ closeButton }), [closeButton]);
    const panelRef = React.useRef<HTMLDivElement | null>(null);
    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        panelRef.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );

    let hasTitle = title != null;
    let hasDescription = false;
    React.Children.forEach(children, (child) => {
      if (!React.isValidElement(child)) return;
      if (child.type === DrawerTitle) hasTitle = true;
      if (child.type === DrawerDescription) hasDescription = true;
    });

    React.useEffect(() => {
      const panel = panelRef.current;
      if (!panel) return undefined;
      const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      (panel.querySelector<HTMLElement>(focusableSelector) ?? panel).focus();
      return () => opener?.focus();
    }, []);

    // The scroll lock stays on the BODY whatever `container` is — the body is
    // what scrolls the page, wherever the panel is mounted.
    React.useEffect(() => {
      const previous = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = previous;
      };
    }, []);

    return createPortal(
      <div
        ref={setRefs}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hasTitle ? titleId : undefined}
        aria-describedby={hasDescription ? descriptionId : undefined}
        tabIndex={-1}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === 'Escape') {
            event.preventDefault();
            setOpen(false);
            return;
          }
          if (event.key === 'Tab') trapTabKey(event, panelRef.current);
        }}
        className={cn(
          'fixed z-50 flex flex-col gap-md overflow-auto overscroll-contain bg-raised p-lg shadow-dialog compact:p-md outline-none',
          sideStyles[side],
          sideEnterStyles[side],
          // Room for the handle; while it is held the panel follows the
          // pointer exactly, and let go short of closing it eases home.
          handle && 'pt-[calc(var(--spacing-lg)+var(--spacing-md))]',
          handle && !drag.dragging && 'transition-[translate] duration-base ease-standard',
          rounded && canRound(side) && roundedEdge[side],
          className,
        )}
        style={handle && drag.offset ? { ...style, translate: `0 ${drag.offset}px` } : style}
        {...props}
      >
        {handle ? (
          // The strip is the grip, wider than the bar it draws. Decorative to
          // assistive tech — the × is the accessible way out.
          <div
            aria-hidden="true"
            data-drawer-handle=""
            className="absolute inset-x-0 top-0 flex h-[calc(var(--spacing-lg)+var(--spacing-sm))] cursor-grab touch-none items-center justify-center active:cursor-grabbing"
            {...drag.handlers}
          >
            <div className="h-1 w-9 rounded-full bg-line" />
          </div>
        ) : null}
        <DrawerPanelContext.Provider value={panelCtx}>
          {title != null ? <DrawerTitle>{title}</DrawerTitle> : null}
          {/* No title to share the top row with: hold the row open anyway, so
              the first content starts below the ×, not under it. */}
          {closeButton && !hasTitle ? <div aria-hidden="true" className="h-7 shrink-0" /> : null}
          {children}
        </DrawerPanelContext.Provider>
        {closeButton ? (
          <button
            type="button"
            aria-label={closeLabel}
            onClick={close}
            className={cn(
              'absolute right-md inline-flex size-9 cursor-pointer items-center justify-center rounded-full border-[0.5px] border-line bg-surface-alt text-ink hover:bg-line',
              // Centred on the title's first line, below the handle when there is one.
              handle
                ? 'top-[calc(var(--spacing-lg)+var(--spacing-md)-4px)]'
                : 'top-[calc(var(--spacing-lg)-4px)]',
              // The overlay alone: the button is already `absolute`, which `relative` would undo.
              coarseTouchOverlay,
              focusRing,
              'touch-manipulation',
            )}
          >
            <Icon name="close" size={18} />
          </button>
        ) : null}
      </div>,
      container,
    );
  },
);
DrawerPanelImpl.displayName = 'Drawer.PanelImpl';

const DrawerPanel = React.forwardRef<HTMLDivElement, DrawerPanelProps>((props, ref) => {
  const { open } = useDrawerRootContext('Panel');
  if (!open) return null;
  return <DrawerPanelImpl ref={ref} {...props} />;
});
DrawerPanel.displayName = 'Drawer.Panel';

const DrawerTitle = React.forwardRef<HTMLHeadingElement, React.ComponentPropsWithoutRef<'h2'>>(
  ({ className, ...props }, ref) => {
    const { titleId } = useDrawerRootContext('Title');
    const { closeButton } = React.useContext(DrawerPanelContext);
    return (
      <h2
        ref={ref}
        id={titleId}
        className={cn(
          // Centred, always — the top of a sheet is its own header row — with
          // the same room on both sides as the × takes on one.
          'text-center font-heading text-lg font-semibold text-ink',
          closeButton && 'mx-9',
          className,
        )}
        {...props}
      />
    );
  },
);
DrawerTitle.displayName = 'Drawer.Title';

const DrawerDescription = React.forwardRef<
  HTMLParagraphElement,
  React.ComponentPropsWithoutRef<'p'>
>(({ className, ...props }, ref) => {
  const { descriptionId } = useDrawerRootContext('Description');
  return (
    <p
      ref={ref}
      id={descriptionId}
      className={cn('font-body text-sm text-muted compact:text-[13px]/[18px]', className)}
      {...props}
    />
  );
});
DrawerDescription.displayName = 'Drawer.Description';

const DrawerClose = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<'button'>>(
  ({ className, onClick, ...props }, ref) => {
    const { setOpen } = useDrawerRootContext('Close');
    return (
      <button
        ref={ref}
        type="button"
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(false);
        }}
        className={cn(
          'cursor-pointer self-start py-xs text-sm font-medium text-ink compact:text-[13px]',
          focusRing,
          'touch-manipulation',
          disabledStyles,
          className,
        )}
        {...props}
      />
    );
  },
);
DrawerClose.displayName = 'Drawer.Close';

// The corners facing the page, for `rounded`. 1rem is DRAWER_ROUNDED_RADIUS.
const roundedEdge: Partial<Record<DrawerSide, string>> = {
  bottom: 'rounded-t-[1rem]',
  top: 'rounded-b-[1rem]',
};

export const Drawer = {
  Root: DrawerRoot,
  Trigger: DrawerTrigger,
  Backdrop: DrawerBackdrop,
  Panel: DrawerPanel,
  Title: DrawerTitle,
  Description: DrawerDescription,
  Close: DrawerClose,
};
