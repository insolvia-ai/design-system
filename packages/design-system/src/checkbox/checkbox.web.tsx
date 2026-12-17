// WEB LEAF — plain React DOM + Tailwind. Shares its entire state model with
// the native leaf via checkbox.props; what lives here is the DOM: a
// `<button role="checkbox">` (Space/Enter toggle for free via native button
// semantics — no keydown handler needed), `aria-checked` incl. `"mixed"`, and
// the Indicator's checked/indeterminate-gated children.
//
// No hidden `<input type="checkbox">`: real `<form>` submission integration
// (a `name`/`value` pair posting with the form) needs more than a trivial
// `display:none` input — synced `checked`/`indeterminate` on every state
// change, `form`/`required` plumbing, and a native-input change listener kept
// in lockstep with `toggle()`. That is real, untested surface for a control
// this app doesn't currently submit through a native form, so it is left out
// rather than shipped half-built; see the PR description for this note.
import * as React from 'react';

import { cn } from '../lib/cn';
import { Icon } from '../lib/icon/icon.web';
import { coarseTouchTarget, disabledStyles, focusRing } from '../lib/styles';
import {
  INDICATOR_ICON_SIZE,
  INDICATOR_ICON_STROKE,
  CheckboxRootContext,
  useCheckboxRootContext,
  useCheckboxState,
  type CheckboxIndicatorContextValue,
  type CheckboxRootOwnProps,
} from './checkbox.props';

// `value` is Omit-ed from the button props because React's own
// `ButtonHTMLAttributes` already declares it (as a form-submission value,
// `string | number | readonly string[]`), and the checkbox's group-membership
// string meaning must win.
export interface CheckboxRootProps
  extends
    Omit<
      React.ComponentPropsWithoutRef<'button'>,
      'checked' | 'defaultChecked' | 'onChange' | 'value'
    >,
    CheckboxRootOwnProps {}

const CheckboxRoot = React.forwardRef<HTMLButtonElement, CheckboxRootProps>(
  (
    {
      className,
      checked,
      defaultChecked,
      onCheckedChange,
      indeterminate = false,
      disabled = false,
      value,
      onClick,
      children,
      ...props
    },
    ref,
  ) => {
    const state = useCheckboxState(
      checked,
      defaultChecked,
      onCheckedChange,
      indeterminate,
      disabled,
      value,
    );

    const ctx: CheckboxIndicatorContextValue = {
      checked: state.checked,
      indeterminate: state.indeterminate,
    };

    return (
      <CheckboxRootContext.Provider value={ctx}>
        <button
          ref={ref}
          type="button"
          role="checkbox"
          aria-checked={state.indeterminate ? 'mixed' : state.checked}
          disabled={state.disabled}
          onClick={(event) => {
            onClick?.(event);
            if (!event.defaultPrevented) state.toggle();
          }}
          className={cn(
            // Compact draws a 16px box; the ::after grows the hit area back to the 24px target floor.
            // Fine pointers only: on touch `coarseTouchTarget` below owns the same ::after (44px).
            // 1px in controlLine: the unchecked outline is the only boundary, so it must meet 3:1 (WCAG 1.4.11).
            'relative flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border border-control-line bg-card',
            'compact:size-4 compact:pointer-fine:after:absolute compact:pointer-fine:after:-inset-1 compact:pointer-fine:after:content-[""]',
            'enabled:aria-[checked=false]:hover:bg-surface-alt enabled:aria-[checked=false]:active:bg-line',
            'enabled:aria-checked:hover:bg-primary-hover enabled:aria-[checked=mixed]:hover:bg-primary-hover',
            'aria-checked:border-primary aria-checked:bg-primary',
            'aria-[checked=mixed]:border-primary aria-[checked=mixed]:bg-primary',
            focusRing,
            'touch-manipulation',
            // A 20px box: the target grows to 44, the box does not.
            coarseTouchTarget,
            disabledStyles,
            className,
          )}
          {...props}
        >
          {children}
        </button>
      </CheckboxRootContext.Provider>
    );
  },
);
CheckboxRoot.displayName = 'Checkbox.Root';

const CheckboxIndicator = React.forwardRef<HTMLSpanElement, React.ComponentPropsWithoutRef<'span'>>(
  ({ className, children, ...props }, ref) => {
    const { checked, indeterminate } = useCheckboxRootContext('Indicator');
    if (!checked && !indeterminate) return null;
    return (
      <span
        ref={ref}
        className={cn(
          'pointer-events-none flex items-center justify-center text-primary-text',
          className,
        )}
        {...props}
      >
        {/* No children: draw the package's own mark (see the native leaf). */}
        {children === undefined || children === null ? (
          <Icon
            name={indeterminate ? 'minus' : 'check'}
            size={INDICATOR_ICON_SIZE}
            strokeWidth={INDICATOR_ICON_STROKE}
          />
        ) : (
          children
        )}
      </span>
    );
  },
);
CheckboxIndicator.displayName = 'Checkbox.Indicator';

export const Checkbox = {
  Root: CheckboxRoot,
  Indicator: CheckboxIndicator,
};
