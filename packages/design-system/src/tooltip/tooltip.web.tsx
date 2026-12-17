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
  ({ className, children, ...props }, ref) => {
    const { open, tooltipId } = useTooltipContext('Content');
    const { instant } = React.useContext(TooltipInstantContext);
    if (!open) return null;
    return (
      <div
        ref={ref}
        id={tooltipId}
        data-instant={instant ? '' : undefined}
        role="tooltip"
        className={cn(
          // `tooltip`/`tooltip-text` follow `popover`/`ink`: a tooltip is a
          // small floating surface, bordered like a menu so it still reads as
          // raised where it lands on a surface of its own colour.
          'absolute bottom-full left-1/2 z-20 mb-xs w-max max-w-[16rem] -translate-x-1/2',
          'rounded-md border-hairline border-popover-line bg-tooltip px-sm py-xs font-body text-xs text-tooltip-text shadow-popover',
          // Grows up out of the trigger beneath it. The fast duration, not the
          // base one: a tooltip is small and is read in a glance.
          'origin-bottom transition-[opacity,scale] duration-fast ease-standard',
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
