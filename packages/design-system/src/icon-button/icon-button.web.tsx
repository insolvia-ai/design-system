// WEB LEAF — plain React DOM + Tailwind. No react-native. Vite resolves this.
import * as React from 'react';

import { cn } from '../lib/cn';
import { Spinner } from '../spinner/spinner.web';
import { iconButtonClass, type IconButtonOwnProps } from './icon-button.props';

// `aria-label` and `title` are Omit-ed from the button props because `label`
// owns both: leaving them open would let a caller name the control twice, and
// the two names would be free to disagree — the aria-label wins in the
// accessibility tree and the title is what a pointer user reads, so a
// disagreement is invisible to whoever wrote it. `children` is Omit-ed and
// re-declared REQUIRED (see IconButtonOwnProps).
export interface IconButtonProps
  extends
    Omit<React.ComponentPropsWithoutRef<'button'>, 'aria-label' | 'title' | 'children'>,
    IconButtonOwnProps {}

/**
 * A square, icon-only `<button>`. Anything that NAVIGATES is an `<a>` styled
 * with `iconButtonClass`, not this — the same split Button documents.
 */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  (
    {
      className,
      label,
      intent = 'ghost',
      size = 'md',
      pressed,
      loading = false,
      type,
      children,
      onClick,
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type ?? 'button'}
        aria-label={label}
        title={label}
        // `undefined` omits the attribute entirely rather than rendering
        // `aria-pressed="false"`, which would announce a toggle on a button
        // that is not one. See IconButtonOwnProps.pressed.
        aria-pressed={pressed}
        // The busy pair Button sets — see button.props.
        aria-busy={loading || undefined}
        aria-disabled={loading || undefined}
        className={iconButtonClass({
          intent,
          size,
          pressed,
          // `active:scale-100`: a busy button does not give under a press it ignores.
          className: cn(loading && 'relative cursor-wait active:scale-100', className),
        })}
        {...props}
        onClick={loading ? (event) => event.preventDefault() : onClick}
      >
        {loading ? (
          <>
            {/* The icon keeps its box so nothing beside the button moves. */}
            <span className="inline-flex opacity-0">{children}</span>
            <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
              <Spinner size="sm" tone="current" />
            </span>
          </>
        ) : (
          children
        )}
      </button>
    );
  },
);

IconButton.displayName = 'IconButton';
