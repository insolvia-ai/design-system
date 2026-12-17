// NATIVE LEAF — a React Native TextInput trigger over the same shared filter
// and keyboard grammar (combobox.props).
//
// The list renders INLINE and absolutely positioned rather than in a Modal,
// exactly as Select's native leaf does and for the same reason: a Modal owns
// focus, and this pattern requires focus to stay in the text box while the
// options move underneath it.
//
// The ROOT carries the elevation while open, and the enclosing Field is told
// about it — that pair is the 0.7.1 fix, and field.props.ts's `controlOpen`
// owns the full reasoning. Getting it wrong here would reproduce the exact bug
// a real browser found and every test in this package missed.
//
// THE KEYBOARD IS BOUND TO THE ROOT, IN THE CAPTURE PHASE. Not to the
// TextInput, which is where it sat from the day this leaf was written and
// where it did nothing at all: react-native-web's TextInput OVERWRITES
// whatever `onKeyDown` a caller passes with its own handler
// (`supportedProps.onKeyDown = handleKeyDown`), and that handler opens with
// `stopPropagation` (their #612), so the keystroke reaches neither the binding
// nor any ancestor. Every arrow,
// Enter and Escape this leaf claims to handle was dead in a browser — which is
// the environment a React Native consumer's users actually meet it in. Capture
// runs top-down, before both the overwrite and the stopPropagation, so it is
// the one phase that still hears the field. DateInput's Escape hit the same
// trap and takes the same fix. Only a TextInput is affected: a `View` or a
// `Pressable` forwards `onKeyDown` untouched, so Select, Wheel and Calendar
// were never wrong.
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

import { shadows, spacing } from '@insolvia-ai/tokens';

import { FieldContext } from '../field/field.props';
import { useNativeFocusRing } from '../lib/native-focus';
import {
  useNativeBorderWidths,
  useNativeColors,
  useNativeDensity,
  useNativeRadii,
} from '../lib/native-theme';
import { nativeInputFontSize, textScale, useNativeBodyFamily } from '../lib/native-typography';
import { getListboxId, getOptionId } from '../select/select.props';
import {
  comboboxKeyIntent,
  DEFAULT_EMPTY_MESSAGE,
  useComboboxState,
  type ComboboxOwnProps,
} from './combobox.props';

export interface ComboboxProps extends ViewProps, ComboboxOwnProps {
  /** Names the control when it is not inside a `<Field.Root>`. */
  'aria-label'?: string | undefined;
}

export const Combobox = ({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  disabled = false,
  invalid = false,
  name: _name,
  emptyMessage = DEFAULT_EMPTY_MESSAGE,
  'aria-label': ariaLabel,
  style,
  ...props
}: ComboboxProps) => {
  const field = React.useContext(FieldContext);
  const c = useNativeColors();
  const r = useNativeRadii();
  const bw = useNativeBorderWidths();
  const compact = useNativeDensity() === 'compact';
  const focus = useNativeFocusRing();
  const body = useNativeBodyFamily();
  const inputFontSize = nativeInputFontSize();
  const state = useComboboxState({ options, value, defaultValue, onValueChange });
  const { query, setQuery, visible, open, setOpen, active, setActive, commit, revert, rootId } =
    state;

  const isInvalid = invalid || (field?.invalid ?? false);
  const listboxId = getListboxId(rootId);
  const listOpen = open && visible.length > 0;
  const showEmpty = open && visible.length === 0;

  // Tell the enclosing Field the list is up so it can elevate itself; this
  // component's own zIndex only orders it against ITS siblings. Cleanup resets
  // the flag, so unmounting mid-open cannot strand the Field elevated.
  const setFieldControlOpen = field?.setControlOpen;
  React.useEffect(() => {
    if (!setFieldControlOpen) return undefined;
    setFieldControlOpen(open);
    return () => setFieldControlOpen(false);
  }, [open, setFieldControlOpen]);

  // Bound to the ROOT in the CAPTURE phase, not to the TextInput — see the
  // header for why the obvious binding is dead. Capture is safe for the whole
  // grammar: `comboboxKeyIntent` answers `none` for Home, End, Space and every
  // printable character, so ordinary typing is untouched, and Tab is the one
  // handled key it deliberately does NOT `preventDefault` on, so focus keeps
  // going. Nothing inside the root competes for the rest: the options are
  // `Pressable`s with no `tabIndex`, and the list's `onMouseDown` guard keeps
  // focus in the text box, so no key event ever originates below it.
  const handleKeyDown = (event: { key: string; altKey?: boolean; preventDefault?: () => void }) => {
    const intent = comboboxKeyIntent(event.key, event.altKey ?? false, { open, visible, active });
    if (intent.kind === 'none') return;
    if (event.key !== 'Tab') event.preventDefault?.();

    switch (intent.kind) {
      case 'open':
        setOpen(true);
        setActive(intent.active);
        break;
      case 'revert':
        revert();
        break;
      case 'active':
        setActive(intent.active);
        break;
      case 'commit':
        commit(intent.value);
        break;
    }
  };

  // react-native-web forwards these to the DOM but RN's own types carry none
  // of them: the aria-* below sit outside RN's AccessibilityProps. Contained
  // here and documented — the same shape Select's and Dialog's native leaves
  // use. `onKeyDown` is NOT among them, deliberately; it lives on the root.
  const webOnly = {
    role: 'combobox',
    'aria-autocomplete': 'list',
    'aria-expanded': listOpen,
    'aria-controls': listboxId,
    ...(listOpen && active !== null
      ? { 'aria-activedescendant': getOptionId(rootId, active) }
      : {}),
    ...(field?.describedBy === undefined ? {} : { 'aria-describedby': field.describedBy }),
    ...(isInvalid ? { 'aria-invalid': true } : {}),
  } as TextInputProps;

  return (
    <View
      style={[styles.root, open && styles.rootOpen, style]}
      {...props}
      // `onKeyDownCapture` is web-only and outside RN's own View types;
      // react-native-web forwards it. See `handleKeyDown` for why the capture
      // phase and why this node.
      {...({ onKeyDownCapture: handleKeyDown } as object)}
    >
      <TextInput
        nativeID={field?.controlId}
        aria-labelledby={field?.labelId}
        aria-label={ariaLabel}
        {...webOnly}
        accessibilityState={{ disabled }}
        editable={!disabled}
        value={query}
        onChangeText={setQuery}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        autoCapitalize="none"
        autoCorrect={false}
        onFocus={() => focus.focus()}
        // Focus leaving discards uncommitted text, the same rule Escape and
        // Tab follow on both leaves.
        onBlur={() => {
          focus.blur();
          revert();
        }}
        style={[
          styles.control,
          compact && styles.controlCompact,
          { borderRadius: r.md, borderWidth: bw.hairline },
          {
            borderColor: isInvalid ? c.danger : c.fieldLine,
            backgroundColor: disabled ? c.surfaceAlt : c.field,
            color: disabled ? c.muted : c.inkStrong,
          },
          // 16px on a touch browser wins over compact's 13px (iOS zoom);
          // otherwise compact keeps its `ui` size.
          {
            fontFamily: body,
            fontSize:
              compact && inputFontSize === textScale.sm.fontSize
                ? textScale.ui.fontSize
                : inputFontSize,
          },
          focus.ringStyle,
        ]}
      />

      {listOpen && (
        <View
          nativeID={listboxId}
          // React Native's `Role` union has `combobox` and `option` but not
          // `listbox` — an omission in RN's types, not in the platform:
          // react-native-web passes the string straight to the DOM, and the
          // control's `aria-controls` above is pointing at this element.
          //
          // `onMouseDown` is the load-bearing part, not the role. Under
          // react-native-web the input's blur fires BEFORE an option's
          // onPressIn, so `revert()` would unmount the list between pointerdown
          // and pointerup and the press would never complete — the same trap
          // select.native.tsx documents from measuring it. Cancelling the
          // default on mousedown stops focus leaving the input at all, which is
          // the same fix both web leaves use.
          aria-label={ariaLabel}
          {...({
            role: 'listbox',
            onMouseDown: (event: { preventDefault: () => void }) => event.preventDefault(),
          } as unknown as Partial<ViewProps>)}
          style={[
            styles.list,
            compact && styles.listCompact,
            compact && { top: COMPACT_H + spacing.xs },
            { borderRadius: compact ? r.lg : r.md, borderWidth: bw.hairline },
            { borderColor: c.popoverLine, backgroundColor: c.popover },
            // The web leaf's `shadow-popover`.
            { boxShadow: shadows.popover },
          ]}
        >
          <ScrollView keyboardShouldPersistTaps="always">
            {visible.map((option) => {
              const isSelected = option.value === state.value;
              return (
                <Pressable
                  key={option.value}
                  nativeID={getOptionId(rootId, option.value)}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled ?? false}
                  disabled={option.disabled ?? false}
                  onPress={() => {
                    if (!option.disabled) commit(option.value);
                  }}
                  style={[
                    styles.option,
                    compact && [styles.optionCompact, { borderRadius: r.md }],
                    option.value === active ? { backgroundColor: c.popoverHover } : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionLabel,
                      compact && styles.optionLabelCompact,
                      { fontFamily: body },
                      { color: option.disabled ? c.muted : c.ink },
                      isSelected ? styles.optionSelected : null,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {showEmpty && (
        // A polite live region rather than an empty listbox — see the web
        // leaf for why an option-less listbox is not the right shape.
        <View
          role="status"
          style={[
            styles.empty,
            compact && { top: COMPACT_H + spacing.xs },
            { borderRadius: compact ? r.lg : r.md, borderWidth: bw.hairline },
            { borderColor: c.popoverLine, backgroundColor: c.popover },
            // The web leaf's `shadow-popover`.
            { boxShadow: shadows.popover },
          ]}
        >
          <Text style={[styles.emptyLabel, { fontFamily: body }, { color: c.muted }]}>
            {emptyMessage}
          </Text>
        </View>
      )}
    </View>
  );
};

// The compact control's height — the web leaf's `compact:h-8`.
const COMPACT_H = 32;

const styles = StyleSheet.create({
  root: { position: 'relative', width: '100%' },
  // Only while open, so a closed combobox creates no stacking context and
  // cannot shadow anything of its own accord.
  rootOpen: { zIndex: 30 },
  control: {
    // 44dp, the WCAG 2.5.5 target-size floor the web leaf's `h-11` matches.
    height: 44,
    width: '100%',
    paddingHorizontal: spacing.sm,
    fontSize: textScale.sm.fontSize,
  },
  // 12dp sides, the web leaf's `compact:px-3`.
  controlCompact: { height: COMPACT_H, paddingHorizontal: 12, ...textScale.ui },
  list: {
    position: 'absolute',
    top: 44 + spacing.xs,
    left: 0,
    right: 0,
    zIndex: 10,
    maxHeight: 240,
    paddingVertical: spacing.xs,
    overflow: 'hidden',
  },
  // Compact: 7dp above the first row, rows inset as pills (see optionCompact).
  listCompact: { paddingVertical: 7, paddingHorizontal: 0 },
  option: {
    // Matches the web leaf's `min-h-[44px]` + centring exactly.
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  // Compact density: 32dp rows, above the 24px WCAG 2.5.8 floor.
  optionCompact: {
    minHeight: 32,
    paddingVertical: 0,
    // The highlight is a pill 6dp in from each panel edge; the label sits 14dp in.
    marginHorizontal: 6,
    paddingLeft: spacing.sm,
    paddingRight: 12,
  },
  optionLabel: { ...textScale.sm },
  optionLabelCompact: { fontSize: 13, lineHeight: 18 },
  optionSelected: { fontWeight: '500' },
  empty: {
    position: 'absolute',
    top: 44 + spacing.xs,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  emptyLabel: { ...textScale.sm },
});
