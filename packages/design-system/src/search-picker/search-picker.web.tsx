// WEB LEAF — plain React DOM + Tailwind. A trigger button opens a popover
// whose search field is an APG combobox over a listbox: focus stays in the
// field and `aria-activedescendant` follows the highlighted row. The model —
// filtering, the highlight, the key grammar — is search-picker.props; this
// leaf binds it to the panel and paints it.
import * as React from 'react';

import { cn } from '../lib/cn';
import { disabledStyles, focusRing } from '../lib/styles';
import {
  CREATE_KEY,
  DEFAULT_CREATE_LABEL,
  SearchPickerContext,
  SearchPickerListContext,
  collectEntries,
  useSearchPickerContext,
  useSearchPickerList,
  useSearchPickerListModel,
  useSearchPickerState,
  type SearchPickerContentOwnProps,
  type SearchPickerCreateOwnProps,
  type SearchPickerGroupOwnProps,
  type SearchPickerItemOwnProps,
  type SearchPickerParts,
  type SearchPickerRootOwnProps,
} from './search-picker.props';

export interface SearchPickerRootProps extends SearchPickerRootOwnProps {
  children?: React.ReactNode;
}

const SearchPickerRoot = ({ children, ...own }: SearchPickerRootProps) => {
  const ctx = useSearchPickerState(own);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const { open, setOpen } = ctx;

  React.useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node | null)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, setOpen]);

  return (
    <SearchPickerContext.Provider value={ctx}>
      <div ref={rootRef} className="relative inline-flex">
        {children}
      </div>
    </SearchPickerContext.Provider>
  );
};

export type SearchPickerTriggerProps = React.ComponentPropsWithoutRef<'button'>;

const SearchPickerTrigger = React.forwardRef<HTMLButtonElement, SearchPickerTriggerProps>(
  ({ className, onClick, onKeyDown, ...props }, ref) => {
    const { open, setOpen, panelId, triggerId } = useSearchPickerContext('Trigger');
    return (
      <button
        ref={ref}
        id={triggerId}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setOpen(!open);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented) return;
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={cn('cursor-pointer touch-manipulation', focusRing, disabledStyles, className)}
        {...props}
      />
    );
  },
);
SearchPickerTrigger.displayName = 'SearchPicker.Trigger';

export interface SearchPickerContentProps
  extends Omit<React.ComponentPropsWithoutRef<'div'>, 'children'>, SearchPickerContentOwnProps {
  children?: React.ReactNode;
  /** Names the search field and the list; defaults to `placeholder`. */
  'aria-label'?: string | undefined;
}

const SearchPickerContent = React.forwardRef<HTMLDivElement, SearchPickerContentProps>(
  (
    { className, children, placeholder, shortcut, 'aria-label': ariaLabel, onKeyDown, ...props },
    ref,
  ) => {
    const ctx = useSearchPickerContext('Content');
    const { open, setOpen, query, setQuery, panelId, listboxId, triggerId } = ctx;
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const model = useSearchPickerListModel(ctx, children, PARTS, () => setOpen(false));
    const name = ariaLabel ?? placeholder;

    // Mounted only while open: focus the field on the way in, and hand focus
    // back to the trigger on the way out — unless it already moved somewhere
    // (Tab, a click elsewhere), which must not be stolen back.
    React.useEffect(() => {
      if (!open) return undefined;
      inputRef.current?.focus();
      return () => {
        const active = document.activeElement;
        if (active === null || active === document.body) {
          document.getElementById(triggerId)?.focus();
        }
      };
    }, [open, triggerId]);

    if (!open) return null;

    const { active, optionId } = model.list;
    return (
      <div
        ref={ref}
        id={panelId}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!event.defaultPrevented) model.onKeyDown(event);
        }}
        className={cn(
          'absolute left-0 top-full z-20 mt-xs flex w-max min-w-[240px] flex-col rounded-lg border-hairline border-popover-line bg-popover font-body text-ink shadow-popover',
          className,
        )}
        {...props}
      >
        <div className="flex h-11 items-center gap-sm border-b-hairline border-popover-line pl-[14px] pr-[12px] compact:h-[37px]">
          <input
            ref={inputRef}
            role="combobox"
            aria-label={name}
            aria-expanded
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={active === null ? undefined : optionId(active)}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            // The caret is the focus indicator here: the field is focused for
            // as long as the panel is open, so a ring would never go away.
            className="min-w-0 flex-1 border-0 bg-transparent text-[13px]/[18px] font-normal text-ink outline-none placeholder:text-muted"
          />
          {shortcut !== undefined && (
            <span
              aria-hidden="true"
              className="inline-flex h-[17px] min-w-[17px] shrink-0 items-center justify-center rounded-xs border-hairline border-line bg-control px-[4px] text-[11px] font-medium text-muted"
            >
              {shortcut}
            </span>
          )}
        </div>
        <div
          id={listboxId}
          role="listbox"
          aria-label={name}
          aria-multiselectable={ctx.selectionMode === 'multiple' ? true : undefined}
          // Keeps focus in the search field when a row is clicked.
          onMouseDown={(event) => event.preventDefault()}
          className="max-h-[320px] overflow-y-auto py-xs compact:py-[7px]"
        >
          <SearchPickerListContext.Provider value={model.list}>
            {children}
          </SearchPickerListContext.Provider>
        </div>
      </div>
    );
  },
);
SearchPickerContent.displayName = 'SearchPicker.Content';

export interface SearchPickerGroupProps extends SearchPickerGroupOwnProps {
  children?: React.ReactNode;
}

/** A labelled run of rows; hidden while none of its rows match the search. */
const SearchPickerGroup = ({ label, children }: SearchPickerGroupProps) => {
  const list = useSearchPickerList('Group');
  const id = React.useId();
  const entries = collectEntries(children, list.parts);
  if (!entries.some((entry) => list.visibleKeys.has(entry.key))) return null;
  return (
    <div role="group" aria-labelledby={id}>
      <div id={id} className="px-sm py-sm text-xs font-medium text-muted compact:px-[14px]">
        {label}
      </div>
      {children}
    </div>
  );
};

// The Dropdown row, exactly: 32px compact, an inset pill 6px in from the panel
// sides rounded at `md`, the label 14px in and 18px from the trailing edge.
const rowSurface =
  'group flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center gap-sm px-sm py-xs text-left text-sm text-ink active:bg-popover-hover data-[highlighted]:bg-popover-hover compact:mx-[6px] compact:w-[calc(100%-12px)] compact:min-h-8 compact:rounded-md compact:py-0 compact:pl-sm compact:pr-[12px] compact:text-[13px]';

const leadSlot =
  'flex size-4 shrink-0 items-center justify-center text-muted group-data-[highlighted]:text-ink';

function useRow(key: string) {
  const list = useSearchPickerList('Item');
  const highlighted = list.active === key;
  return {
    visible: list.visibleKeys.has(key),
    rowProps: {
      id: list.optionId(key),
      role: 'option' as const,
      'data-highlighted': highlighted ? '' : undefined,
      onPointerMove: () => {
        if (!highlighted) list.setActive(key);
      },
      onClick: () => list.activate(key),
    },
  };
}

export interface SearchPickerItemProps
  extends Omit<React.ComponentPropsWithoutRef<'div'>, 'children'>, SearchPickerItemOwnProps {
  children?: React.ReactNode;
}

const SearchPickerItem = ({
  value,
  textValue: _textValue,
  icon,
  swatch,
  className,
  children,
  ...props
}: SearchPickerItemProps) => {
  const { selected } = useSearchPickerContext('Item');
  const row = useRow(value);
  if (!row.visible) return null;
  const isSelected = selected.includes(value);
  return (
    <div
      {...props}
      {...row.rowProps}
      aria-selected={isSelected}
      className={cn(rowSurface, className)}
    >
      {swatch !== undefined ? (
        <span aria-hidden="true" className={leadSlot}>
          <span className="size-[9px] rounded-pill" style={{ backgroundColor: swatch }} />
        </span>
      ) : icon !== undefined && icon !== null ? (
        <span aria-hidden="true" className={leadSlot}>
          {icon}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {isSelected && (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4 shrink-0 text-ink"
        >
          <path d="M3.5 8.5l3 3 6-7" />
        </svg>
      )}
    </div>
  );
};

export interface SearchPickerCreateProps
  extends Omit<React.ComponentPropsWithoutRef<'div'>, 'children'>, SearchPickerCreateOwnProps {
  /** The row's label; `Create new…` by default. The search text follows it in quotes. */
  children?: React.ReactNode;
}

const SearchPickerCreate = ({
  onCreate: _onCreate,
  showWhen: _showWhen,
  className,
  children = DEFAULT_CREATE_LABEL,
  ...props
}: SearchPickerCreateProps) => {
  const { query } = useSearchPickerContext('Create');
  const row = useRow(CREATE_KEY);
  if (!row.visible) return null;
  const typed = query.trim();
  return (
    <div {...props} {...row.rowProps} aria-selected={false} className={cn(rowSurface, className)}>
      <span aria-hidden="true" className={leadSlot}>
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinecap="round"
          className="size-4"
        >
          <path d="M8 3.5v9M3.5 8h9" />
        </svg>
      </span>
      <span className="min-w-0 flex-1 truncate">
        {children}
        {typed !== '' && ` “${typed}”`}
      </span>
    </div>
  );
};

const PARTS: SearchPickerParts = {
  Item: SearchPickerItem,
  Group: SearchPickerGroup,
  Create: SearchPickerCreate,
};

export const SearchPicker = {
  Root: SearchPickerRoot,
  Trigger: SearchPickerTrigger,
  Content: SearchPickerContent,
  Group: SearchPickerGroup,
  Item: SearchPickerItem,
  Create: SearchPickerCreate,
};
