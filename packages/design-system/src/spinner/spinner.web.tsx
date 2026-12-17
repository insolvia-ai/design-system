// WEB LEAF — plain React DOM + Tailwind. A CSS-animated ring rather than an
// SVG: no markup to keep in sync with the native leaf, and `animate-spin` is
// already in Tailwind's own layer.
//
// `role="progressbar"` with no `aria-valuenow`, which is how ARIA spells
// "indeterminate" — the native leaf says the same thing through
// `accessibilityRole="progressbar"`, so both panes announce identically.
import * as React from 'react';

import { cn } from '../lib/cn';
import {
  DEFAULT_SPINNER_LABEL,
  sizeStyles,
  toneStyles,
  type SpinnerSize,
  type SpinnerTone,
} from './spinner.props';

export interface SpinnerProps extends React.ComponentPropsWithoutRef<'span'> {
  size?: SpinnerSize | undefined;
  /** The accessible name. See `DEFAULT_SPINNER_LABEL`. */
  label?: string | undefined;
  /** What the ring is painted in. See `SpinnerTone`. */
  tone?: SpinnerTone | undefined;
}

export const Spinner = React.forwardRef<HTMLSpanElement, SpinnerProps>(
  ({ className, size = 'md', label = DEFAULT_SPINNER_LABEL, tone = 'primary', ...props }, ref) => (
    <span
      ref={ref}
      role="progressbar"
      aria-label={label}
      className={cn('inline-flex', className)}
      {...props}
    >
      {/* The ring itself is decorative: the name lives on the role above, and
          a second labelled node would be announced twice. The all-sides
          border is the track, `border-t-*` the moving arc — see `toneStyles`. */}
      <span
        aria-hidden="true"
        className={cn(
          // A spinner that STOPS under reduced motion reads as "finished, not
          // loading" — worse than the motion it was meant to avoid. So this
          // slows the spin instead of stopping it.
          'animate-spin rounded-pill motion-reduce:[animation-duration:3s]',
          toneStyles[tone],
          sizeStyles[size],
        )}
      />
    </span>
  ),
);
Spinner.displayName = 'Spinner';
