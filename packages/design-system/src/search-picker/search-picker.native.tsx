// NATIVE LEAF — RN primitives over the same model (search-picker.props).
//
// The panel is inline and absolutely positioned under the trigger, as
// Dropdown's and Combobox's are, and for Combobox's reason: a Modal owns
// focus, and this pattern needs focus to stay in the search field while the
// highlight moves through the rows. Without a Modal there is no
// press-anywhere to listen for, so the panel closes by Escape, a single-mode
// choice, or pressing the trigger again — the limit Dropdown documents.
//
// THE KEYBOARD IS BOUND TO THE PANEL IN THE CAPTURE PHASE, not to the
// TextInput: react-native-web overwrites a TextInput's `onKeyDown` and stops
// propagation, so a binding there is dead in a browser. combobox.native.tsx's
// header has the full story; this is the same fix.
import * as React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewProps,
} from 'react-native';

import { radii, shadows, spacing } from '@insolvia-ai/tokens';

import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import {
  useNativeBorderWidths,
  useNativeColors,
  useNativeDensity,
  useNativeRadii,
} from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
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

/** The trigger's node, so closing can hand focus back to it. */
const TriggerRefContext = React.createContext<React.RefObject<View | null> | null>(null);

export interface SearchPickerRootProps extends SearchPickerRootOwnProps {
  children?: React.ReactNode;
}

const SearchPickerRoot = ({ children, ...own }: SearchPickerRootProps) => {
  const ctx = useSearchPickerState(own);
  const triggerRef = React.useRef<View | null>(null);
  return (
    <SearchPickerContext.Provider value={ctx}>
      <TriggerRefContext.Provider value={triggerRef}>
        <View style={[styles.root, ctx.open && styles.rootOpen]}>{children}</View>
      </TriggerRefContext.Provider>
    </SearchPickerContext.Provider>
  );
};

export interface SearchPickerTriggerProps {
  children?: React.ReactNode;
  'aria-label'?: string | undefined;
}

const SearchPickerTrigger = ({ children, 'aria-label': ariaLabel }: SearchPickerTriggerProps) => {
  const { open, setOpen, panelId, triggerId } = useSearchPickerContext('Trigger');
  const triggerRef = React.useContext(TriggerRefContext);
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const webAria = {
    'aria-haspopup': 'listbox',
    ...(open ? { 'aria-controls': panelId } : {}),
  } as object;
  const ring = useNativeFocusRing();
  return (
    <Pressable
      ref={triggerRef}
      nativeID={triggerId}
      accessibilityRole="button"
      aria-label={ariaLabel}
      // Both spellings, as accordion.native.tsx explains.
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      {...webAria}
      onPress={() => setOpen(!open)}
      onFocus={ring.focus}
      onBlur={ring.blur}
      style={[styles.trigger, ring.ringStyle ?? suppressPlatformFocusRing]}
    >
      {typeof children === 'string' ? (
        <Text style={[styles.triggerLabel, { fontFamily: body }, { color: c.ink }]}>
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
};

export interface SearchPickerContentProps extends ViewProps, SearchPickerContentOwnProps {
  children?: React.ReactNode;
  /** Names the search field and the list; defaults to `placeholder`. */
  'aria-label'?: string | undefined;
}

const SearchPickerContent = ({
  children,
  placeholder,
  shortcut,
  'aria-label': ariaLabel,
  style,
  ...props
}: SearchPickerContentProps) => {
  const ctx = useSearchPickerContext('Content');
  const { open, setOpen, query, setQuery, listboxId, panelId } = ctx;
  const triggerRef = React.useContext(TriggerRefContext);
  const c = useNativeColors();
  const r = useNativeRadii();
  const bw = useNativeBorderWidths();
  const compact = useNativeDensity() === 'compact';
  const body = useNativeBodyFamily();
  const model = useSearchPickerListModel(ctx, children, PARTS, () => setOpen(false));
  const name = ariaLabel ?? placeholder;

  // Hand focus back to the trigger when the panel goes — on the web, only if
  // nothing else took it first.
  React.useEffect(() => {
    if (!open) return undefined;
    return () => {
      // `document` exists only under react-native-web; this program has no DOM lib.
      const doc = (globalThis as { document?: { activeElement: unknown; body: unknown } }).document;
      if (!doc || doc.activeElement === null || doc.activeElement === doc.body) {
        triggerRef?.current?.focus();
      }
    };
  }, [open, triggerRef]);

  if (!open) return null;

  const { active, optionId } = model.list;
  // react-native-web forwards these; RN's own types carry none of them.
  const inputAria = {
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-expanded': true,
    'aria-controls': listboxId,
    ...(active === null ? {} : { 'aria-activedescendant': optionId(active) }),
  } as TextInputProps;
  const listAria = {
    role: 'listbox',
    'aria-label': name,
    ...(ctx.selectionMode === 'multiple' ? { 'aria-multiselectable': true } : {}),
    // Keeps focus in the search field when a row is pressed — see
    // combobox.native.tsx for the blur-before-press trap this avoids.
    onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault(),
  } as unknown as Partial<ViewProps>;

  return (
    <View
      nativeID={panelId}
      style={[
        styles.panel,
        { borderRadius: r.lg, borderWidth: bw.hairline },
        { borderColor: c.popoverLine, backgroundColor: c.popover, boxShadow: shadows.popover },
        style,
      ]}
      {...props}
      {...({ onKeyDownCapture: model.onKeyDown } as object)}
    >
      <View
        style={[
          styles.searchRow,
          compact && styles.searchRowCompact,
          { borderBottomWidth: bw.hairline, borderBottomColor: c.popoverLine },
        ]}
      >
        <TextInput
          aria-label={name}
          {...inputAria}
          autoFocus
          value={query}
          onChangeText={setQuery}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          autoCapitalize="none"
          autoCorrect={false}
          // The caret is the focus indicator: the field is focused for as long
          // as the panel is open, as on web.
          style={[styles.input, { fontFamily: body }, { color: c.ink }, suppressPlatformFocusRing]}
        />
        {shortcut !== undefined && (
          <View
            accessible={false}
            importantForAccessibility="no-hide-descendants"
            aria-hidden
            style={[
              styles.keycap,
              { borderRadius: r.xs, borderWidth: bw.hairline },
              { borderColor: c.line, backgroundColor: c.control },
            ]}
          >
            <Text style={[styles.keycapText, { fontFamily: body }, { color: c.muted }]}>
              {shortcut}
            </Text>
          </View>
        )}
      </View>
      <View nativeID={listboxId} {...listAria} style={[styles.list, compact && styles.listCompact]}>
        <ScrollView keyboardShouldPersistTaps="always">
          <SearchPickerListContext.Provider value={model.list}>
            {children}
          </SearchPickerListContext.Provider>
        </ScrollView>
      </View>
    </View>
  );
};

export interface SearchPickerGroupProps extends SearchPickerGroupOwnProps {
  children?: React.ReactNode;
}

const SearchPickerGroup = ({ label, children }: SearchPickerGroupProps) => {
  const list = useSearchPickerList('Group');
  const id = React.useId();
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  const entries = collectEntries(children, list.parts);
  if (!entries.some((entry) => list.visibleKeys.has(entry.key))) return null;
  return (
    <View role="group" {...({ 'aria-labelledby': id } as object)}>
      <Text
        nativeID={id}
        style={[
          styles.groupLabel,
          compact && styles.groupLabelCompact,
          { fontFamily: body },
          { color: c.muted },
        ]}
      >
        {label}
      </Text>
      {children}
    </View>
  );
};

/** The Dropdown row: 32dp compact, an inset pill 6dp in, the label 14dp in. */
function Row({
  rowKey,
  selected,
  lead,
  trail,
  children,
}: {
  rowKey: string;
  selected: boolean;
  lead: (highlighted: boolean) => React.ReactNode;
  trail?: React.ReactNode;
  children: React.ReactNode;
}) {
  const list = useSearchPickerList('Item');
  const c = useNativeColors();
  const r = useNativeRadii();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  if (!list.visibleKeys.has(rowKey)) return null;
  const highlighted = list.active === rowKey;
  return (
    <Pressable
      nativeID={list.optionId(rowKey)}
      role="option"
      aria-selected={selected}
      onHoverIn={() => list.setActive(rowKey)}
      onPress={() => list.activate(rowKey)}
      style={({ pressed }) => [
        styles.row,
        compact && [styles.rowCompact, { borderRadius: r.md }],
        highlighted || pressed ? { backgroundColor: c.popoverHover } : null,
      ]}
    >
      {lead(highlighted)}
      <Text
        numberOfLines={1}
        style={[
          styles.rowLabel,
          compact && styles.rowLabelCompact,
          { fontFamily: body },
          { color: c.ink },
        ]}
      >
        {children}
      </Text>
      {trail}
    </Pressable>
  );
}

/** A decorative 16dp leading box. */
function Lead({ children }: { children: React.ReactNode }) {
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={styles.lead}
    >
      {children}
    </View>
  );
}

export interface SearchPickerItemProps extends SearchPickerItemOwnProps {
  children?: React.ReactNode;
}

const SearchPickerItem = ({ value, icon, swatch, children }: SearchPickerItemProps) => {
  const { selected } = useSearchPickerContext('Item');
  const c = useNativeColors();
  const isSelected = selected.includes(value);
  return (
    <Row
      rowKey={value}
      selected={isSelected}
      lead={(highlighted) =>
        swatch !== undefined ? (
          <Lead>
            <View style={[styles.swatch, { backgroundColor: swatch }]} />
          </Lead>
        ) : icon !== undefined && icon !== null ? (
          <Lead>
            {typeof icon === 'string' ? (
              // A glyph in a fixed box — the body family carve-out.
              <Text style={[styles.glyph, { color: highlighted ? c.ink : c.muted }]}>{icon}</Text>
            ) : (
              icon
            )}
          </Lead>
        ) : null
      }
      trail={
        isSelected ? (
          <Lead>
            {/* A glyph in a fixed box — the body family carve-out. */}
            <Text style={[styles.glyph, { color: c.ink }]}>✓</Text>
          </Lead>
        ) : null
      }
    >
      {children}
    </Row>
  );
};

export interface SearchPickerCreateProps extends SearchPickerCreateOwnProps {
  /** The row's label; `Create new…` by default. The search text follows it in quotes. */
  children?: React.ReactNode;
}

const SearchPickerCreate = ({ children = DEFAULT_CREATE_LABEL }: SearchPickerCreateProps) => {
  const { query } = useSearchPickerContext('Create');
  const c = useNativeColors();
  const typed = query.trim();
  return (
    <Row
      rowKey={CREATE_KEY}
      selected={false}
      lead={(highlighted) => (
        <Lead>
          {/* A glyph in a fixed box — the body family carve-out. */}
          <Text style={[styles.glyph, { color: highlighted ? c.ink : c.muted }]}>+</Text>
        </Lead>
      )}
    >
      {children}
      {typed !== '' && ` “${typed}”`}
    </Row>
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

const styles = StyleSheet.create({
  root: { position: 'relative', alignSelf: 'flex-start' },
  rootOpen: { zIndex: 20 },
  trigger: { alignSelf: 'flex-start' },
  // Regular weight: the web trigger is a bare button and sets none.
  triggerLabel: { ...textScale.base },
  panel: {
    position: 'absolute',
    top: '100%',
    left: 0,
    marginTop: spacing.xs,
    zIndex: 20,
    minWidth: 240,
    overflow: 'hidden',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingLeft: 14,
    paddingRight: 12,
    gap: spacing.sm,
  },
  searchRowCompact: { height: 37 },
  input: { flex: 1, minWidth: 0, ...textScale.ui, fontWeight: '400', padding: 0 },
  keycap: {
    height: 17,
    minWidth: 17,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keycapText: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
  list: { maxHeight: 320, paddingVertical: spacing.xs },
  listCompact: { paddingVertical: 7 },
  groupLabel: {
    ...textScale.xs,
    fontWeight: '500',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  groupLabelCompact: { paddingHorizontal: 14 },
  row: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  rowCompact: {
    minHeight: 32,
    paddingVertical: 0,
    marginHorizontal: 6,
    paddingLeft: spacing.sm,
    paddingRight: 12,
  },
  rowLabel: { ...textScale.sm, flex: 1 },
  rowLabelCompact: { ...textScale.ui },
  lead: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 9, height: 9, borderRadius: radii.pill },
  glyph: { fontSize: 15, lineHeight: 16 },
});
