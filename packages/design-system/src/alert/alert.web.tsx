// WEB LEAF — plain React DOM + Tailwind.
import * as React from 'react';

import { cn } from '../lib/cn';
import { coarseTouchTarget, disabledStyles, focusRing } from '../lib/styles';
import {
  AlertContext,
  alertRole,
  DEFAULT_DISMISS_LABEL,
  useAlertContext,
  type AlertIntent,
} from './alert.props';
import { Icon } from '../lib/icon/icon.web';

// Literal class strings: Tailwind cannot see a name assembled at runtime.
const tint: Record<AlertIntent, string> = {
  info: 'border-info/20 bg-info/[0.02]',
  success: 'border-success/20 bg-success/[0.02]',
  warning: 'border-caution/20 bg-caution/[0.02]',
  danger: 'border-danger/20 bg-danger/[0.02]',
};
const iconColor: Record<AlertIntent, string> = {
  info: 'text-info',
  success: 'text-success',
  warning: 'text-caution',
  danger: 'text-danger',
};

/** A filled circle in the accent with the glyph knocked out in the canvas colour. */
function AlertIcon({ intent }: { intent: AlertIntent }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 16 16"
      className={cn('absolute left-[15px] top-[14px] size-4', iconColor[intent])}
    >
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      {intent === 'info' ? (
        <>
          <circle cx="8" cy="4.9" r="1" className="fill-bg" />
          <rect x="7.25" y="7" width="1.5" height="5" rx="0.5" className="fill-bg" />
        </>
      ) : intent === 'success' ? (
        <path
          d="M4.8 8.3l2.1 2.1 4.3-4.5"
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-bg"
        />
      ) : (
        <>
          <rect x="7.25" y="3.9" width="1.5" height="5.6" rx="0.5" className="fill-bg" />
          <circle cx="8" cy="11.9" r="0.95" className="fill-bg" />
        </>
      )}
    </svg>
  );
}

export interface AlertRootProps extends React.ComponentPropsWithoutRef<'div'> {
  intent?: AlertIntent | undefined;
  /** Omit to make the alert permanent — `Alert.Close` then renders nothing. */
  onDismiss?: (() => void) | undefined;
  /** Accessible name for the dismiss control. */
  dismissLabel?: string | undefined;
}

// The alert holds no open/closed state of its own: it renders while the
// consumer renders it, and `onDismiss` tells them to stop. A component that
// hid itself would be unable to come back for the next occurrence of the same
// error, which is the case that matters.
const AlertRoot = React.forwardRef<HTMLDivElement, AlertRootProps>(
  (
    {
      className,
      intent = 'info',
      onDismiss,
      dismissLabel = DEFAULT_DISMISS_LABEL,
      children,
      ...props
    },
    ref,
  ) => {
    const ctx = React.useMemo(
      () => ({ intent, onDismiss, dismissLabel }),
      [intent, onDismiss, dismissLabel],
    );
    return (
      <AlertContext.Provider value={ctx}>
        <div
          ref={ref}
          role={alertRole(intent)}
          className={cn(
            'relative flex w-full items-start gap-sm rounded-md border-hairline py-[10px] pl-[38px] pr-[16px]',
            tint[intent],
            className,
          )}
          {...props}
        >
          <AlertIcon intent={intent} />
          {/* One inline text block: Title and Description flow together. */}
          <div className="min-w-0 flex-1 font-body text-[15px]/6 font-normal text-ink">
            {children}
          </div>
          {onDismiss ? (
            <button
              type="button"
              aria-label={dismissLabel}
              onClick={onDismiss}
              className={cn(
                'flex h-6 shrink-0 cursor-pointer items-center rounded-sm px-xs text-muted',
                // A 22×24 mark; the overlay makes it a finger's target.
                coarseTouchTarget,
                focusRing,
                disabledStyles,
              )}
            >
              {/* Decorative; the button's name comes from aria-label. */}
              <Icon name="close" size={14} />
            </button>
          ) : null}
        </div>
      </AlertContext.Provider>
    );
  },
);
AlertRoot.displayName = 'Alert.Root';

const AlertTitle = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<'span'>>(
  ({ className, children, ...props }, ref) => (
    <>
      <span ref={ref} className={cn('font-medium text-ink', className)} {...props}>
        {children}
      </span>{' '}
    </>
  ),
);
AlertTitle.displayName = 'Alert.Title';

const AlertDescription = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<'span'>>(
  ({ className, ...props }, ref) => (
    <span ref={ref} className={cn('text-ink', className)} {...props} />
  ),
);
AlertDescription.displayName = 'Alert.Description';

/**
 * An explicit dismiss control INSIDE the alert body — for a "Dismiss" text
 * button beside an action, where `Root`'s corner × would read as the same
 * command twice. Renders nothing when the alert is not dismissible.
 */
const AlertClose = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<'button'>>(
  ({ className, onClick, children, ...props }, ref) => {
    const { onDismiss } = useAlertContext('Close');
    if (!onDismiss) return null;
    return (
      <button
        ref={ref}
        type="button"
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) onDismiss();
        }}
        className={cn(
          'mt-xs block w-fit cursor-pointer py-xs font-body text-sm font-medium text-ink',
          // A 28px-tall word; the overlay takes the target to 44.
          coarseTouchTarget,
          focusRing,
          disabledStyles,
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);
AlertClose.displayName = 'Alert.Close';

export const Alert = {
  Root: AlertRoot,
  Title: AlertTitle,
  Description: AlertDescription,
  Close: AlertClose,
};
