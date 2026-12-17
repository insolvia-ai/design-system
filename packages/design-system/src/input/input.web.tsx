// WEB LEAF — plain React DOM + Tailwind.
//
// Reads Field's context when there is one, exactly as Select and DatePicker do:
// the id, the `aria-describedby` string and the invalid flag all come from the
// Field rather than being passed twice. It also reads InputGroup's context, and
// goes `bare` inside one so the group draws a single box around the whole row.
import * as React from 'react';

import { FieldContext } from '../field/field.props';
import { useInputGroup } from '../input-group/input-group.props';
import { cn } from '../lib/cn';
import { focusRing } from '../lib/styles';
import { autoCompleteFor, controlBox, useInputState, type InputOwnProps } from './input.props';

export interface InputProps
  extends
    Omit<React.ComponentPropsWithoutRef<'input'>, 'value' | 'defaultValue' | 'onChange' | 'type'>,
    InputOwnProps {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      value,
      defaultValue,
      onValueChange,
      type = 'text',
      disabled = false,
      invalid = false,
      name: nameProp,
      placeholder,
      ...props
    },
    ref,
  ) => {
    const field = React.useContext(FieldContext);
    const group = useInputGroup();
    const [text, setText] = useInputState({ value, defaultValue, onValueChange });

    const isInvalid = invalid || (field?.invalid ?? false);
    // A standalone search field is a 28px pill with a magnifier at its left.
    const search = type === 'search' && !group;

    const input = (
      <input
        ref={ref}
        type={type}
        id={field?.controlId}
        name={nameProp ?? field?.name}
        autoComplete={autoCompleteFor[type]}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        aria-describedby={field?.describedBy}
        aria-invalid={isInvalid ? true : undefined}
        onChange={(event) => setText(event.target.value)}
        // Scrolling the page with the pointer over a focused `type="number"`
        // silently changes its value — the trap that nearly kept `number` out
        // of `InputType` altogether. Blurring on wheel disarms it, and costs
        // nothing on every other type because they never react to wheel.
        onWheel={
          type === 'number'
            ? (event) => {
                (event.target as HTMLInputElement).blur();
                props.onWheel?.(event);
              }
            : props.onWheel
        }
        className={cn(
          'font-body text-ink-strong placeholder:text-muted',
          controlBox,
          group
            ? // Inside a group the Root owns the border, the radius and the
              // focus ring — see input-group.props.ts. `h-auto` releases the
              // height too, so the row's own height governs.
              // `compact:h-auto` too: `controlBox`'s `compact:h-8` survives a
              // bare `h-auto`, and 32px in the 31px row sat the text 1px low
              // of the addons beside it.
              'h-auto min-w-0 flex-1 border-0 bg-transparent outline-none compact:h-auto'
            : cn(
                'rounded-md border-hairline border-field-line bg-field transition-colors duration-fast ease-standard hover:border-field-line-hover focus:border-field-line-hover focus-within:border-field-line-hover',
                focusRing,
                'disabled:cursor-not-allowed disabled:bg-surface-alt disabled:text-muted',
                // Every border state, so hover and focus cannot repaint an invalid edge.
                isInvalid &&
                  'border-danger hover:border-danger focus:border-danger focus-within:border-danger',
              ),
          search &&
            'rounded-pill pl-8 pr-6 font-medium shadow-button compact:h-7 compact:pl-8 compact:pr-6',
          className,
        )}
        {...props}
      />
    );
    if (!search) return input;
    return (
      <span className="relative flex w-full items-center">
        <SearchGlyph />
        {input}
      </span>
    );
  },
);

/** A 14px magnifier in `muted`, decorative: the field's own label names it. */
function SearchGlyph() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="pointer-events-none absolute left-3 size-3.5 fill-none stroke-muted"
      strokeWidth={1.5}
      strokeLinecap="round"
    >
      <circle cx="7" cy="7" r="4.75" />
      <path d="M10.5 10.5 14 14" />
    </svg>
  );
}
Input.displayName = 'Input';
