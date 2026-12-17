// WEB LEAF — plain React DOM + Tailwind. No react-native. Vite resolves this.
import * as React from 'react';

import { cn } from '../lib/cn';
import { Spinner } from '../spinner/spinner.web';
import {
  buttonClass,
  iconPaddingStyles,
  loadingSpinnerSize,
  type ButtonIntent,
  type ButtonSize,
} from './button.props';

export interface ButtonProps extends React.ComponentPropsWithoutRef<'button'> {
  intent?: ButtonIntent;
  size?: ButtonSize;
  /**
   * Let a sentence-length label wrap onto more than one line. Off by default:
   * a button's label is usually a word, and a one-line label lays out
   * identically either way. See `wrapSizeStyles` in button.props.
   */
  wrap?: boolean;
  /**
   * Busy: a Spinner over the (kept, transparent) label, `aria-busy`, and
   * presses ignored — while the button stays focusable and keeps its fill.
   * See `loadingSpinnerSize` in button.props for why it is not `disabled`.
   */
  loading?: boolean;
  /** A 14px glyph before the label, in the label's colour, hidden from
   *  assistive tech — the label names the button. */
  icon?: React.ReactNode;
}

// A plain `<button>` for real buttons (form submits). Anything that *navigates*
// is a `<Link>`/`<a>` styled with `buttonClass`, not this. `type` defaults to
// "button" so a button inside a form never submits by accident.
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      intent = 'primary',
      size = 'md',
      wrap = false,
      loading = false,
      type,
      icon,
      children,
      onClick,
      ...props
    },
    ref,
  ) => {
    const iconSlot =
      icon !== undefined ? (
        <span
          aria-hidden="true"
          className="inline-flex size-3.5 shrink-0 items-center justify-center [&>svg]:size-3.5"
        >
          {icon}
        </span>
      ) : null;
    return (
      <button
        ref={ref}
        type={type ?? 'button'}
        className={buttonClass({
          intent,
          size,
          wrap,
          className: cn(
            icon !== undefined && iconPaddingStyles[intent],
            // `active:scale-100`: a busy button does not give under a press it ignores.
            loading && 'relative cursor-wait active:scale-100',
            className,
          ),
        })}
        // `|| undefined` so an idle button carries neither attribute rather
        // than announcing `aria-busy="false"`.
        aria-busy={loading || undefined}
        aria-disabled={loading || undefined}
        {...props}
        // After the spread, so a caller's `onClick` cannot sneak past the busy
        // guard. `preventDefault` is what stops a `type="submit"` from
        // resubmitting its form while the first submit is still in flight.
        onClick={loading ? (event) => event.preventDefault() : onClick}
      >
        {loading ? (
          <>
            {/* The label stays in the layout and in the accessible name — only
                its paint goes. `gap-[inherit]` keeps an icon + label pair
                spaced exactly as it is when idle. */}
            <span className="inline-flex min-w-0 items-center justify-center gap-[inherit] opacity-0">
              {iconSlot}
              {children}
            </span>
            {/* Decorative: `aria-busy` on the button already says it, and a
                second named node inside a button would be read as part of its
                name. */}
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
              <Spinner size={loadingSpinnerSize[size]} tone="current" />
            </span>
          </>
        ) : (
          <>
            {iconSlot}
            {children}
          </>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
