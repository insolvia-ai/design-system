// WEB LEAF — two buttons in one pill. The menu is a real `Dropdown`: Root owns
// its state, the chevron is its `Trigger`, and `Menu`'s children are the
// `Dropdown.Content` the caller composes. The pill's corners are split by hand
// (left segment rounds left, right rounds right) so each segment's hover fill
// and focus ring follow the curve.
import * as React from 'react';

import { cn } from '../lib/cn';
import { Dropdown, type DropdownRootProps } from '../dropdown/dropdown.web';
import { intentStyles } from '../button/button.props';
import { focusRing } from '../lib/styles';
import {
  DEFAULT_MENU_LABEL,
  SplitButtonContext,
  type SplitButtonActionOwnProps,
  type SplitButtonIntent,
  type SplitButtonMenuOwnProps,
  type SplitButtonRootOwnProps,
} from './split-button.props';

const segment =
  'inline-flex h-11 cursor-pointer touch-manipulation items-center justify-center whitespace-nowrap font-body text-sm font-medium transition-colors duration-fast ease-standard compact:h-7 compact:text-xs disabled:pointer-events-none disabled:opacity-50';

// Button's fill row minus its `shadow-button`: the pill's lift is drawn once, on
// the group, because a shadow per segment overlapped at the seam and drew a
// dark outline down the divider. Removed rather than overridden — `cn()`'s
// twMerge does not know the custom `shadow-button` and would keep both.
const segmentFill = (intent: SplitButtonIntent) =>
  intentStyles[intent].replace(/\s*\bshadow-button\b/, '');

export interface SplitButtonRootProps
  extends SplitButtonRootOwnProps, Omit<DropdownRootProps, 'children'> {
  children?: React.ReactNode;
}

const SplitButtonRoot = ({ intent = 'secondary', children, ...menu }: SplitButtonRootProps) => (
  <SplitButtonContext.Provider value={intent}>
    <Dropdown.Root {...menu}>
      {/* The menu's panel is absolutely positioned against the Dropdown root,
          so it opens beneath the whole pill, left-aligned. */}
      {/* The pill's `shadow-button` lift, drawn once — see `segmentFill`. */}
      <div
        role="group"
        className={cn('inline-flex', intent === 'primary' && 'rounded-pill shadow-button')}
      >
        {children}
      </div>
    </Dropdown.Root>
  </SplitButtonContext.Provider>
);

export interface SplitButtonActionProps
  extends React.ComponentPropsWithoutRef<'button'>, SplitButtonActionOwnProps {}

const SplitButtonAction = React.forwardRef<HTMLButtonElement, SplitButtonActionProps>(
  ({ className, icon, children, type = 'button', ...props }, ref) => {
    const intent = React.useContext(SplitButtonContext);
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          segment,
          'gap-1.5 rounded-l-pill px-4 compact:pr-2.5',
          icon === undefined ? 'compact:pl-3' : 'compact:pl-2',
          focusRing,
          segmentFill(intent),
          className,
        )}
        {...props}
      >
        {icon !== undefined && (
          <span aria-hidden="true" className="flex size-3.5 shrink-0 items-center justify-center">
            {icon}
          </span>
        )}
        {children}
      </button>
    );
  },
);
SplitButtonAction.displayName = 'SplitButton.Action';

export interface SplitButtonMenuProps extends SplitButtonMenuOwnProps {
  /** `Dropdown.Label`, `Dropdown.Item`, `Dropdown.Divider`… */
  children?: React.ReactNode;
}

const SplitButtonMenu = ({ label = DEFAULT_MENU_LABEL, children }: SplitButtonMenuProps) => {
  const intent = React.useContext(SplitButtonContext);
  return (
    <>
      <Dropdown.Trigger
        aria-label={label}
        className={cn(
          segment,
          'w-11 rounded-r-pill border-l-hairline border-line compact:w-7',
          segmentFill(intent),
        )}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-3.5"
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </Dropdown.Trigger>
      <Dropdown.Content>{children}</Dropdown.Content>
    </>
  );
};

export const SplitButton = {
  Root: SplitButtonRoot,
  Action: SplitButtonAction,
  Menu: SplitButtonMenu,
};
