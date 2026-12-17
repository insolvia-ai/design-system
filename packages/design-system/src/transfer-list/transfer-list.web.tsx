// WEB LEAF — plain React DOM + Tailwind. Shares its entire state model with
// the native leaf via transfer-list.props; what lives here is the DOM: two
// `<fieldset>`s (a `<legend>` per Material UI's own "Transfer List" pattern —
// this is a layout the APG has no named widget for, so plain form semantics
// carry it rather than an invented ARIA role) around `<ul role="list">`s of
// real `<input type="checkbox">` rows, and a middle column of plain buttons.
//
// REAL CHECKBOXES, not `Checkbox.Root` — a leaf may not import another
// component's leaf (see the design-system-component skill), and re-deriving
// `role="checkbox"` + `aria-checked` here would be the exact hand-rolled a11y
// surface a native `<input>` gives for free, including Space/click toggling
// with no key handler. The row's hit target is the wrapping `<label>`, so the
// input itself never needs its own padding.
import * as React from 'react';

import { buttonClass } from '../button/button.props';
import { cn } from '../lib/cn';
import { coarseTouchTarget, focusRing } from '../lib/styles';
import {
  resolveLabels,
  useTransferListState,
  type TransferListOption,
  type TransferListOwnProps,
} from './transfer-list.props';
import { Icon } from '../lib/icon/icon.web';
import { INDICATOR_ICON_SIZE, INDICATOR_ICON_STROKE } from '../checkbox/checkbox.props';

export interface TransferListProps
  extends
    Omit<React.ComponentPropsWithoutRef<'div'>, 'defaultValue' | 'onChange'>,
    TransferListOwnProps {}

export const TransferList = React.forwardRef<HTMLDivElement, TransferListProps>(
  (
    {
      className,
      options,
      value,
      defaultValue,
      onValueChange,
      labels: labelsProp,
      showMoveAll = true,
      disabled = false,
      orientation = 'horizontal',
      'aria-label': ariaLabel,
      ...props
    },
    ref,
  ) => {
    const labels = resolveLabels(labelsProp);
    const state = useTransferListState(options, value, defaultValue, onValueChange);
    const vertical = orientation === 'vertical';

    return (
      <div
        ref={ref}
        role="group"
        aria-label={ariaLabel ?? 'Transfer list'}
        // gap-sm: at gap-md a two-column list in a ~450px pane wrapped its headers.
        className={cn('flex gap-sm', vertical ? 'flex-col' : 'flex-row items-start', className)}
        {...props}
      >
        <Column
          label={labels.available}
          options={state.left}
          checked={state.checkedLeft}
          onToggle={state.toggleLeft}
          disabled={disabled}
        />

        <div
          className={cn(
            'flex shrink-0 gap-sm',
            vertical ? 'flex-row justify-center' : 'flex-col justify-center',
          )}
        >
          <button
            type="button"
            aria-label={labels.moveRight}
            disabled={disabled || !state.canMoveSelectedRight}
            onClick={state.moveSelectedRight}
            className={buttonClass({ intent: 'secondary', size: 'sm' })}
          >
            <Icon name="chevron-right" />
          </button>
          <button
            type="button"
            aria-label={labels.moveLeft}
            disabled={disabled || !state.canMoveSelectedLeft}
            onClick={state.moveSelectedLeft}
            className={buttonClass({ intent: 'secondary', size: 'sm' })}
          >
            <Icon name="chevron-left" />
          </button>
          {showMoveAll && (
            <button
              type="button"
              aria-label={labels.moveAllRight}
              disabled={disabled || !state.canMoveAllRight}
              onClick={state.moveAllRight}
              className={buttonClass({ intent: 'secondary', size: 'sm' })}
            >
              <Icon name="chevrons-right" />
            </button>
          )}
          {showMoveAll && (
            <button
              type="button"
              aria-label={labels.moveAllLeft}
              disabled={disabled || !state.canMoveAllLeft}
              onClick={state.moveAllLeft}
              className={buttonClass({ intent: 'secondary', size: 'sm' })}
            >
              <Icon name="chevrons-left" />
            </button>
          )}
        </div>

        <Column
          label={labels.chosen}
          options={state.right}
          checked={state.checkedRight}
          onToggle={state.toggleRight}
          disabled={disabled}
        />
      </div>
    );
  },
);
TransferList.displayName = 'TransferList';

function Column({
  label,
  options,
  checked,
  onToggle,
  disabled,
}: {
  label: string;
  options: readonly TransferListOption[];
  checked: ReadonlySet<string>;
  onToggle: (value: string) => void;
  disabled: boolean;
}) {
  const checkedCount = options.reduce((n, option) => n + (checked.has(option.value) ? 1 : 0), 0);

  return (
    <fieldset className="min-w-0 flex-1 rounded-md" disabled={disabled}>
      <legend className="px-xs pb-xs text-sm font-medium text-ink">
        {label} ({checkedCount} selected / {options.length})
      </legend>
      <ul
        role="list"
        className="max-h-64 overflow-y-auto overscroll-contain rounded-md border-hairline border-line bg-card"
      >
        {options.map((option) => {
          const rowDisabled = disabled || (option.disabled ?? false);
          const isChecked = checked.has(option.value);
          return (
            <li key={option.value} data-state={isChecked ? 'checked' : 'unchecked'}>
              <label
                className={cn(
                  'flex touch-manipulation items-center gap-sm px-sm py-xs text-sm text-ink compact:min-h-9 compact:py-0 compact:text-[13px]/[18px] compact:font-medium',
                  // The row IS the target (a label around a 16px checkbox),
                  // and it is 28–36px tall; the overlay takes it to 44.
                  coarseTouchTarget,
                  rowDisabled
                    ? 'cursor-not-allowed opacity-50'
                    : 'cursor-pointer hover:bg-surface-alt active:bg-line',
                )}
              >
                {/* Drawn as `Checkbox` draws its box, with the package's own tick
                    over it. No disabled dimming here: the row already dims, and
                    twice over left a disabled box nearly invisible. */}
                <span className="relative flex shrink-0">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    disabled={rowDisabled}
                    onChange={() => onToggle(option.value)}
                    className={cn(
                      'm-0 size-5 shrink-0 cursor-[inherit] appearance-none rounded-xs border border-control-line bg-card touch-manipulation compact:size-4',
                      'checked:border-primary checked:bg-primary',
                      focusRing,
                    )}
                  />
                  {isChecked ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex items-center justify-center text-primary-text"
                    >
                      <Icon
                        name="check"
                        size={INDICATOR_ICON_SIZE}
                        strokeWidth={INDICATOR_ICON_STROKE}
                      />
                    </span>
                  ) : null}
                </span>
                <span className="truncate">{option.label}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
