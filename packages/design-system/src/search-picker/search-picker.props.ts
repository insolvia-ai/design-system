// SHARED — `react` and `../lib/controllable` only.
//
// A SearchPicker is a popover with a search field over a listbox: the APG
// combobox-with-listbox pattern, where focus stays in the text box and a
// virtual highlight (`aria-activedescendant`) moves through the options.
//
// THE OPTION LIST IS READ FROM THE CHILDREN, not registered. Filtering and the
// arrow keys both need the whole ordered list on the first render (the first
// visible row is highlighted the moment the panel opens), and a registry fed
// by effects is always one commit behind that. So `collectEntries` walks the
// element tree the caller wrote — Content's children, one level into a Group
// or a Fragment — and each leaf hands it its own part components to recognise.
// shortcut: an Item wrapped in the caller's own component is invisible to the
// walk; upgrade to effect-based registration if a caller ever needs that.
import * as React from 'react';

import { useControllableState } from '../lib/controllable';

export type SearchPickerSelectionMode = 'single' | 'multiple';
export type SearchPickerCreateShowWhen = 'no-match' | 'always';

export interface SearchPickerRootOwnProps {
  /** `single` closes on select; `multiple` toggles and stays open. Default `single`. */
  selectionMode?: SearchPickerSelectionMode | undefined;
  /** A string in `single` mode, a string array in `multiple` mode. */
  value?: string | null | readonly string[] | undefined;
  defaultValue?: string | null | readonly string[] | undefined;
  /** Called with a string in `single` mode and a string array in `multiple` mode. */
  onValueChange?: ((next: string) => void) | ((next: string[]) => void) | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
}

export interface SearchPickerContentOwnProps {
  /** The search field's placeholder, and its accessible name unless `aria-label` is given. */
  placeholder?: string | undefined;
  /**
   * A key-cap hint at the search row's trailing edge (`L`). Display only —
   * hidden from assistive tech; binding the key is the caller's job.
   */
  shortcut?: string | undefined;
}

export interface SearchPickerGroupOwnProps {
  label: string;
}

export interface SearchPickerItemOwnProps {
  value: string;
  /** The text filtered on, when the children are not plain text. */
  textValue?: string | undefined;
  /** A 16px leading icon, `muted` at rest and `ink` while highlighted. Decorative. */
  icon?: React.ReactNode;
  /** A CSS colour for a 9px leading dot — a label's colour, say. Decorative. */
  swatch?: string | undefined;
}

export interface SearchPickerCreateOwnProps {
  /** Called with the current search text. */
  onCreate: (query: string) => void;
  /** `always` (default), or only while no item matches the search. */
  showWhen?: SearchPickerCreateShowWhen | undefined;
}

/** The Create row's key in the highlight; only one Create row per picker. */
export const CREATE_KEY = '\u0000create';

export const DEFAULT_CREATE_LABEL = 'Create new…';

export type SearchPickerEntry =
  | { kind: 'item'; key: string; text: string }
  | {
      kind: 'create';
      key: string;
      onCreate: (query: string) => void;
      showWhen: SearchPickerCreateShowWhen;
    };

export interface SearchPickerParts {
  Item: React.ElementType;
  Group: React.ElementType;
  Create: React.ElementType;
}

/** Plain text of a node: strings and numbers, depth-first. */
export function textOf(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node))
    return textOf(node.props.children);
  return '';
}

export function collectEntries(
  children: React.ReactNode,
  parts: SearchPickerParts,
): SearchPickerEntry[] {
  const out: SearchPickerEntry[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement<Record<string, unknown>>(child)) return;
    const props = child.props;
    if (child.type === parts.Item) {
      const item = props as unknown as SearchPickerItemOwnProps & { children?: React.ReactNode };
      out.push({ kind: 'item', key: item.value, text: item.textValue ?? textOf(item.children) });
    } else if (child.type === parts.Create) {
      const create = props as unknown as SearchPickerCreateOwnProps;
      out.push({
        kind: 'create',
        key: CREATE_KEY,
        onCreate: create.onCreate,
        showWhen: create.showWhen ?? 'always',
      });
    } else if (child.type === parts.Group || child.type === React.Fragment) {
      out.push(...collectEntries(props['children'] as React.ReactNode, parts));
    }
  });
  return out;
}

/** Case-insensitive substring match — a search, not a typeahead (see combobox.props). */
export function matches(text: string, query: string): boolean {
  const needle = query.trim().toLowerCase();
  return needle === '' || text.toLowerCase().includes(needle);
}

/** The entries on screen for `query`, in order. */
export function visibleEntries(
  entries: readonly SearchPickerEntry[],
  query: string,
): SearchPickerEntry[] {
  const items = entries.filter((e) => e.kind === 'item' && matches(e.text, query));
  return entries.filter((e) =>
    e.kind === 'item' ? items.includes(e) : e.showWhen === 'always' || items.length === 0,
  );
}

/** One step through `keys`, wrapping at both ends. */
export function stepKey(
  keys: readonly string[],
  active: string | null,
  delta: 1 | -1,
): string | null {
  if (keys.length === 0) return null;
  const at = active === null ? -1 : keys.indexOf(active);
  if (at === -1) return delta === 1 ? keys[0]! : keys[keys.length - 1]!;
  return keys[(at + delta + keys.length) % keys.length]!;
}

function toArray(
  value: string | null | readonly string[] | undefined,
): readonly string[] | undefined {
  if (value === undefined) return undefined;
  if (value === null) return [];
  return typeof value === 'string' ? [value] : value;
}

export interface SearchPickerContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  selectionMode: SearchPickerSelectionMode;
  selected: readonly string[];
  /** Select (single) or toggle (multiple) `value`, closing in single mode. */
  choose: (value: string) => void;
  query: string;
  setQuery: (query: string) => void;
  rootId: string;
  triggerId: string;
  panelId: string;
  listboxId: string;
}

export const SearchPickerContext = React.createContext<SearchPickerContextValue | null>(null);

export function useSearchPickerContext(part: string): SearchPickerContextValue {
  const ctx = React.useContext(SearchPickerContext);
  if (!ctx) throw new Error(`SearchPicker.${part} must be rendered inside <SearchPicker.Root>`);
  return ctx;
}

export function useSearchPickerState({
  selectionMode = 'single',
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
}: SearchPickerRootOwnProps): SearchPickerContextValue {
  const [isOpen, setOpenState] = useControllableState<boolean>(
    open,
    defaultOpen ?? false,
    onOpenChange,
  );
  const [selected, setSelected] = useControllableState<readonly string[]>(
    toArray(value),
    toArray(defaultValue) ?? [],
    (next) => {
      const emit = onValueChange as ((next: unknown) => void) | undefined;
      emit?.(selectionMode === 'multiple' ? [...next] : next[0]);
    },
  );
  const [query, setQuery] = React.useState('');
  const id = React.useId();

  // Every open starts from an empty search: a stale filter from last time
  // would hide rows the user has no reason to think are missing.
  const setOpen = React.useCallback(
    (next: boolean) => {
      if (next) setQuery('');
      setOpenState(next);
    },
    [setOpenState],
  );

  const choose = React.useCallback(
    (next: string) => {
      if (selectionMode === 'multiple') {
        setSelected(
          selected.includes(next) ? selected.filter((v) => v !== next) : [...selected, next],
        );
      } else {
        setSelected([next]);
        setOpen(false);
      }
    },
    [selectionMode, selected, setSelected, setOpen],
  );

  return React.useMemo(
    () => ({
      open: isOpen,
      setOpen,
      selectionMode,
      selected,
      choose,
      query,
      setQuery,
      rootId: id,
      triggerId: `${id}-trigger`,
      panelId: `${id}-panel`,
      listboxId: `${id}-listbox`,
    }),
    [isOpen, setOpen, selectionMode, selected, choose, query, id],
  );
}

/** What the listbox's parts read: which rows show, which is highlighted, and their ids. */
export interface SearchPickerListContextValue {
  visibleKeys: ReadonlySet<string>;
  active: string | null;
  setActive: (key: string) => void;
  optionId: (key: string) => string;
  /** Activate a row: choose an item, or run a Create row's `onCreate`. */
  activate: (key: string) => void;
  parts: SearchPickerParts;
}

export const SearchPickerListContext = React.createContext<SearchPickerListContextValue | null>(
  null,
);

export function useSearchPickerList(part: string): SearchPickerListContextValue {
  const ctx = React.useContext(SearchPickerListContext);
  if (!ctx) throw new Error(`SearchPicker.${part} must be rendered inside <SearchPicker.Content>`);
  return ctx;
}

/**
 * The listbox model both leaves run: the entries, what is visible, the
 * highlight (reset to the first visible row whenever the search changes), and
 * the key grammar. Returns the keydown handler; the leaf decides where to bind
 * it, which is the one thing the platforms disagree on (see the native leaf).
 */
export function useSearchPickerListModel(
  ctx: SearchPickerContextValue,
  children: React.ReactNode,
  parts: SearchPickerParts,
  onEscape: () => void,
) {
  const { open, query, choose, setQuery, setOpen, selectionMode, rootId } = ctx;
  const entries = collectEntries(children, parts);
  const visible = visibleEntries(entries, query);
  const keys = visible.map((e) => e.key);
  const keysSig = keys.join('\u0001');
  const [active, setActiveState] = React.useState<string | null>(keys[0] ?? null);

  // Opening, a new search, or a new list highlights the first row.
  React.useEffect(() => {
    if (open) setActiveState(keysSig === '' ? null : keysSig.split('\u0001')[0]!);
  }, [open, keysSig]);

  const activate = (key: string) => {
    const entry = entries.find((e) => e.key === key);
    if (!entry) return;
    if (entry.kind === 'item') {
      choose(key);
      return;
    }
    entry.onCreate(query);
    if (selectionMode === 'single') setOpen(false);
    else setQuery('');
  };

  const indexOf = new Map(entries.map((e, i) => [e.key, i]));
  const list: SearchPickerListContextValue = {
    visibleKeys: new Set(keys),
    active: active !== null && keys.includes(active) ? active : null,
    setActive: setActiveState,
    // From the entry's position, not its value: a value is caller text and
    // may hold spaces, which an IDREF cannot.
    optionId: (key) => `${rootId}-option-${indexOf.get(key) ?? -1}`,
    activate,
    parts,
  };

  const onKeyDown = (event: { key: string; preventDefault?: () => void }) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault?.();
        setActiveState(stepKey(keys, list.active, event.key === 'ArrowDown' ? 1 : -1));
        break;
      case 'Home':
      case 'End':
        // The caret's Home/End are worth less here than the list's: the search
        // text is a few characters, the list can be long.
        if (keys.length === 0) return;
        event.preventDefault?.();
        setActiveState(event.key === 'Home' ? keys[0]! : keys[keys.length - 1]!);
        break;
      case 'Enter':
        event.preventDefault?.();
        if (list.active !== null) activate(list.active);
        break;
      case 'Escape':
        event.preventDefault?.();
        onEscape();
        break;
      case 'Tab':
        // Not prevented — focus moves on, and the panel closes behind it.
        setOpen(false);
        break;
    }
  };

  return { list, onKeyDown };
}
