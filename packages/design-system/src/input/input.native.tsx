// NATIVE LEAF — React Native's TextInput over @insolvia-ai/tokens.
//
// Mirrors Textarea's and Select's native leaves, which is deliberate: the
// controls sitting next to each other in one form should not look like
// different species. Colors resolve at render time; StyleSheet.create keeps
// only the scheme-independent box.
import * as React from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { radii, shadows, spacing } from '@insolvia-ai/tokens';

import { FieldContext } from '../field/field.props';
import { useInputGroup } from '../input-group/input-group.props';
import { useNativeFocusRing } from '../lib/native-focus';
import {
  useNativeColors,
  useNativeDensity,
  useNativeRadii,
  useNativeBorderWidths,
} from '../lib/native-theme';
import { nativeInputFontSize, textScale, useNativeBodyFamily } from '../lib/native-typography';
import {
  controlHeightPx,
  isSecureType,
  keyboardTypeFor,
  useInputState,
  type InputOwnProps,
} from './input.props';

export interface InputProps
  extends
    Omit<
      TextInputProps,
      'value' | 'defaultValue' | 'onChangeText' | 'editable' | 'secureTextEntry'
    >,
    InputOwnProps {
  /** Names the control when it is not inside a `<Field.Root>`. */
  'aria-label'?: string | undefined;
}

export const Input = ({
  value,
  defaultValue,
  onValueChange,
  type = 'text',
  disabled = false,
  invalid = false,
  name: _name,
  placeholder,
  style,
  // PULLED OUT OF `props` ON PURPOSE. `props` is spread LAST below, so a
  // caller's own handler left in there would replace the ring wiring outright
  // rather than run alongside it.
  onFocus,
  onBlur,
  ...props
}: InputProps) => {
  const field = React.useContext(FieldContext);
  const group = useInputGroup();
  const c = useNativeColors();
  const r = useNativeRadii();
  const bw = useNativeBorderWidths();
  const focus = useNativeFocusRing();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  // 16px on a touch browser (iOS zoom); otherwise the density's own size stands.
  const touchFontSize = nativeInputFontSize();
  const [text, setText] = useInputState({ value, defaultValue, onValueChange });

  const isInvalid = invalid || (field?.invalid ?? false);
  // A standalone search field is a 28px pill with a magnifier — see the web leaf.
  const search = type === 'search' && !group;

  // `aria-describedby` and `aria-invalid` are web-only and outside RN's own
  // types; react-native-web forwards them to the DOM regardless. OMITTED
  // rather than set to undefined, so the control never points at an element
  // that does not exist — the same shape Field's and DatePicker's native leaves
  // use.
  const webAria = {
    ...(field?.describedBy === undefined ? {} : { 'aria-describedby': field.describedBy }),
    ...(isInvalid ? { 'aria-invalid': true } : {}),
  } as TextInputProps;

  const control = (
    <TextInput
      nativeID={field?.controlId}
      aria-labelledby={field?.labelId}
      aria-label={props['aria-label']}
      {...webAria}
      accessibilityState={{ disabled }}
      editable={!disabled}
      value={text}
      onChangeText={setText}
      placeholder={placeholder}
      placeholderTextColor={c.muted}
      keyboardType={keyboardTypeFor[type]}
      secureTextEntry={isSecureType(type)}
      // `none` for email/url/password: RN capitalizes sentences by default,
      // which turns a typed address into a rejected one on the first character.
      autoCapitalize={type === 'text' || type === 'search' ? 'sentences' : 'none'}
      autoCorrect={type === 'text'}
      onFocus={(event) => {
        focus.focus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        focus.blur();
        onBlur?.(event);
      }}
      style={[
        styles.base,
        { height: controlHeightPx(compact), color: disabled ? c.muted : c.inkStrong },
        compact && styles.compactText,
        compact && styles.compactPad,
        group
          ? // Inside a group the Root draws the box; the control keeps only
            // its text and its share of the row. `flex: 1` is what lets the
            // addons keep their intrinsic width.
            styles.bare
          : [
              { borderRadius: r.md, borderWidth: bw.hairline },
              {
                borderColor: isInvalid ? c.danger : c.fieldLine,
                backgroundColor: disabled ? c.surfaceAlt : c.field,
              },
            ],
        search && [
          styles.search,
          // The web leaf's `shadow-button` lift on the pill.
          { borderRadius: radii.pill, boxShadow: shadows.button },
          compact ? { height: 28 } : null,
        ],
        { fontFamily: body },
        touchFontSize > textScale.sm.fontSize && { fontSize: touchFontSize },
        focus.ringStyle,
        style,
      ]}
      {...props}
    />
  );
  if (!search) return control;
  return (
    <View style={styles.searchWrap}>
      {control}
      {/* A magnifier drawn from two Views — a glyph in a fixed box, decorative. */}
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        // react-native-web maps only this one to the DOM.
        aria-hidden
        pointerEvents="none"
        style={styles.searchGlyph}
      >
        <View style={[styles.searchLens, { borderColor: c.muted }]} />
        <View style={[styles.searchHandle, { backgroundColor: c.muted }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  compactPad: { paddingHorizontal: 12 },
  search: { paddingLeft: 32, paddingRight: 24, fontWeight: '500' },
  searchWrap: { width: '100%', justifyContent: 'center' },
  searchGlyph: { position: 'absolute', left: 12, width: 14, height: 14 },
  searchLens: {
    position: 'absolute',
    left: 1,
    top: 1,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  searchHandle: {
    position: 'absolute',
    left: 9,
    top: 10,
    width: 5,
    height: 1.5,
    borderRadius: 1,
    transform: [{ rotate: '45deg' }],
  },
  base: {
    width: '100%',
    paddingHorizontal: spacing.sm,
    fontSize: textScale.sm.fontSize,
  },
  compactText: textScale.ui,
  bare: {
    flex: 1,
    minWidth: 0,
    width: 'auto',
    backgroundColor: 'transparent',
  },
});
