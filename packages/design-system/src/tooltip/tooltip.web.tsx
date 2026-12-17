// WEB LEAF — plain React DOM + Tailwind.
//
// Rendered INLINE and absolutely positioned rather than portaled, the way
// Select's list is: a tooltip is small, never scrolls, and belongs in the DOM
// beside the thing it describes so `aria-describedby` reads naturally.
//
// The trigger owns hover AND focus. Dropping the focus half is the classic
// tooltip defect — it makes the content unreachable by keyboard — and Escape
// dismissal is a WCAG 1.4.13 requirement for anything that appears on hover.
//
// HOVER WAITS, FOCUS DOES NOT. A pointer crossing a toolbar on its way
// somewhere else should not strobe a tooltip off every control it passes, so
// hover dwells `OPEN_DELAY_MS` first. Focus is a deliberate act and opens at
// once. And once one tooltip has been read, its neighbours open instantly and
// without the grow — the delay has done its job, and making the user wait
// again for every adjacent control is what makes a tooltip toolbar feel slow.
import * as React from 'react';

import { cn } from '../lib/cn';
import { disabledStyles, focusRing } from '../lib/styles';
import {
  TooltipContext,
  useTooltipContext,
  useTooltipState,
  type TooltipRootOwnProps,
} from './tooltip.props';

/** How long a hover dwells before the tooltip appears. */
const OPEN_DELAY_MS = 400;
/** After a tooltip closes, a hover landing on another within this window opens it at once. */
const SKIP_DELAY_MS = 300;

/**
 * The end of the skip-delay window, shared by EVERY tooltip on the page —
 * module scope on purpose, because "the neighbour opens instantly" is a fact
 * about two different Roots. Web-only: the native leaf summons by long press,
 * which has no hover to delay.
 */
let warmUntil = 0;

/** Whether the open bubble skipped the delay, and so skips the grow too. Web-only. */
const TooltipInstantContext = React.createContext<{
  instant: boolean;
  setInstant: (instant: boolean) => void;
}>({ instant: false, setInstant: () => {} });

export interface TooltipRootProps extends TooltipRootOwnProps {
  children?: React.ReactNode;
}

const TooltipRoot = ({ open, defaultOpen, onOpenChange, children }: TooltipRootProps) => {
  const ctx = useTooltipState(open, defaultOpen, onOpenChange);
  const [instant, setInstant] = React.useState(false);
  const instantCtx = React.useMemo(() => ({ instant, setInstant }), [instant]);
  return (
    <TooltipContext.Provider value={ctx}>
      <TooltipInstantContext.Provider value={instantCtx}>
        {/* `inline-flex` + `relative` so the bubble positions against the
            trigger rather than the page. */}
        <span className="relative inline-flex">{children}</span>
      </TooltipInstantContext.Provider>
    </TooltipContext.Provider>
  );
};

export type TooltipTriggerProps = React.ComponentPropsWithoutRef<'button'>;

const TooltipTrigger = React.forwardRef<HTMLButtonElement, TooltipTriggerProps>(
  ({ className, onMouseEnter, onMouseLeave, onFocus, onBlur, onKeyDown, ...props }, ref) => {
    const { open, setOpen, tooltipId } = useTooltipContext('Trigger');
    const { setInstant } = React.useContext(TooltipInstantContext);
    const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const cancel = React.useCallback(() => {
      clearTimeout(timer.current);
      timer.current = undefined;
    }, []);
    React.useEffect(() => cancel, [cancel]);

    const show = (skipped: boolean) => {
      cancel();
      setInstant(skipped);
      setOpen(true);
    };
    const hide = () => {
      cancel();
      // Only a tooltip that was actually seen warms its neighbours.
      if (open) warmUntil = Date.now() + SKIP_DELAY_MS;
      setOpen(false);
    };

    return (
      <button
        ref={ref}
        type="button"
        // `aria-describedby` and not `aria-labelledby`: a tooltip adds detail
        // to a control that already has a name. Pointed at only while the
        // bubble exists, so it never names an element that is not there.
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={(event) => {
          onMouseEnter?.(event);
          if (Date.now() < warmUntil) {
            show(true);
          } else {
            cancel();
            timer.current = setTimeout(() => show(false), OPEN_DELAY_MS);
          }
        }}
        onMouseLeave={(event) => {
          onMouseLeave?.(event);
          hide();
        }}
        onFocus={(event) => {
          onFocus?.(event);
          show(false);
        }}
        onBlur={(event) => {
          onBlur?.(event);
          hide();
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          // WCAG 1.4.13: content shown on hover or focus must be dismissable
          // without moving the pointer or the focus.
          if (event.key === 'Escape') {
            // Dismissed, not read: cancels a pending open and warms nothing.
            cancel();
            setOpen(false);
          }
        }}
        className={cn('cursor-default', focusRing, disabledStyles, className)}
        {...props}
      />
    );
  },
);
TooltipTrigger.displayName = 'Tooltip.Trigger';

export type TooltipContentProps = React.ComponentPropsWithoutRef<'div'>;

const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(
  ({ className, children, style, ...props }, ref) => {
    const { open, tooltipId } = useTooltipContext('Content');
    const { instant } = React.useContext(TooltipInstantContext);
    const own = React.useRef<HTMLDivElement | null>(null);
    const setRef = (node: HTMLDivElement | null) => {
      own.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };
    // Start-aligned, so only the RIGHT edge can clip it: shift it back inside
    // the viewport by its overflow (plus an 8px margin), measured before paint.
    const [shift, setShift] = React.useState(0);
    const shiftRef = React.useRef(0);
    React.useLayoutEffect(() => {
      if (!open || !own.current) return;
      const rect = own.current.getBoundingClientRect();
      const over = rect.right - shiftRef.current - (document.documentElement.clientWidth - 8);
      const next = Math.max(0, Math.min(over, rect.left - shiftRef.current - 8));
      shiftRef.current = next;
      setShift(next);
    }, [open]);
    if (!open) return null;
    return (
      <div
        ref={setRef}
        style={shift ? { translate: `${-shift}px 0`, ...style } : style}
        id={tooltipId}
        data-instant={instant ? '' : undefined}
        role="tooltip"
        className={cn(
          // `tooltip`/`tooltip-text` follow `popover`/`ink`: a tooltip is a
          // small floating surface, bordered like a menu so it still reads as
          // raised where it lands on a surface of its own colour.
          // Start-aligned with the trigger, as the native leaf is: centred, it ran
          // off the left edge under a trigger near it and got cut off.
          // A trigger near the RIGHT edge shifts it back in (see `shift`).
          'absolute bottom-full left-0 z-20 mb-xs w-max max-w-[16rem]',
          'rounded-md border-hairline border-popover-line bg-tooltip px-sm py-xs font-body text-xs text-tooltip-text shadow-popover',
          // Grows up out of the trigger beneath it. The fast duration, not the
          // base one: a tooltip is small and is read in a glance.
          'origin-bottom-left transition-[opacity,scale] duration-fast ease-standard',
          'starting:opacity-0 starting:scale-[0.97] motion-reduce:transition-opacity',
          // Skipped the delay → skips the grow: it appears already in place.
          'data-instant:transition-none',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);
TooltipContent.displayName = 'Tooltip.Content';

export const Tooltip = {
  Root: TooltipRoot,
  Trigger: TooltipTrigger,
  Content: TooltipContent,
};
