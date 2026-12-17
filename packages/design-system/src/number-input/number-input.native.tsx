// NATIVE LEAF — React Native's TextInput over @insolvia-ai/tokens.
//
// React Native 0.86's `role` prop (typed `Role`) includes `spinbutton`, and
// react-native-web renders it verbatim — the exact role the web leaf uses
// (`number-input.web.tsx`'s `role="spinbutton"`), so the two leaves agree
// under react-native-web instead of the field reporting as a slider. The
// increment/decrement gesture VoiceOver/TalkBack actually drive on a device
// is independent of that role: `accessibilityActions`/`onAccessibilityAction`
// carries it, the same pair `slider.native.tsx` uses for its drag. Applied to
// the `TextInput` itself rather than the row: the row is layout, the field is
// the one thing that is actually adjustable, and a screen-reader user still
// double-taps it to type digits the normal way.
//
// The `aria-value*` trio rides alongside `accessibilityValue` for the same
// reason `slider.native.tsx` carries both: react-native-web ignores the
// nested `accessibilityValue` object entirely, so without the trio the WEB
// build of a React Native consumer announces a spinner with no position.
import * as React from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { spacing } from '@insolvia-ai/tokens';

import { FieldContext } from '../field/field.props';
import { controlHeightPx, keyboardTypeFor } from '../input/input.props';
import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import {
  useNativeColors,
  useNativeDensity,
  useNativeRadii,
  useNativeBorderWidths,
} from '../lib/native-theme';
import { nativeInputFontSize, textScale, useNativeBodyFamily } from '../lib/native-typography';
import {
  DEFAULT_DECREMENT_LABEL,
  DEFAULT_INCREMENT_LABEL,
  DEFAULT_STEP,
  useNumberInputState,
  type NumberInputOwnProps,
} from './number-input.props';
import { Icon } from '../lib/icon/icon.native';
import type { IconName } from '../lib/icon/icon-paths';

export interface NumberInputProps
  extends
    Omit<
      TextInputProps,
      'value' | 'defaultValue' | 'onChangeText' | 'editable' | 'keyboardType' | 'style'
    >,
    NumberInputOwnProps {
  /** Names the control when it is not inside a `<Field.Root>`. */
  'aria-label'?: string | undefined;
  /**
   * Styles the OUTER box — the row holding the field and its steppers — and
   * so is a `ViewStyle`, not the `TextStyle` a `TextInput`'s own `style` is.
   * Inheriting `TextInputProps['style']` and handing it to a `View` typechecks
   * here only because this package's programs see `TextStyle` as a superset
   * of `ViewStyle`; a consumer whose program augments `TextStyle` (react-native-web's
   * typings widen `cursor`, for one) gets a hard error in its own build from
   * source this package published. Stating the truth keeps both compiling.
   */
  style?: StyleProp<ViewStyle> | undefined;
}

export const NumberInput = ({
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step = DEFAULT_STEP,
  disabled = false,
  readOnly = false,
  invalid = false,
  name: _name,
  placeholder,
  incrementLabel = DEFAULT_INCREMENT_LABEL,
  decrementLabel = DEFAULT_DECREMENT_LABEL,
  style,
  // PULLED OUT OF `props` ON PURPOSE — same reasoning as input.native.tsx: a
  // caller's own handler left in `props` (spread LAST) would replace the ring
  // and commit wiring outright rather than run alongside it.
  onFocus,
  onBlur,
  ...props
}: NumberInputProps) => {
  const field = React.useContext(FieldContext);
  const c = useNativeColors();
  const r = useNativeRadii();
  const bw = useNativeBorderWidths();
  const focus = useNativeFocusRing();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  // 16px on a touch browser (iOS zoom); otherwise the density's own size stands.
  const touchFontSize = nativeInputFontSize();
  const state = useNumberInputState({ value, defaultValue, onValueChange, min, max, step });

  const isInvalid = invalid || (field?.invalid ?? false);
  const atMin = state.value !== null && min !== undefined && state.value <= min;
  const atMax = state.value !== null && max !== undefined && state.value >= max;
  const decDisabled = disabled || readOnly || atMin;
  const incDisabled = disabled || readOnly || atMax;

  // Same shape as input.native.tsx's `webAria`: web-only ARIA that has no RN
  // type, OMITTED rather than set to undefined so react-native-web never
  // points at an absent id or announces a value that is not there.
  const webAria = {
    ...(field?.describedBy === undefined ? {} : { 'aria-describedby': field.describedBy }),
    ...(isInvalid ? { 'aria-invalid': true } : {}),
    // Explicit, same as slider.native.tsx: `accessibilityState={{ disabled
    // }}` alone never reaches the DOM here — react-native-web's TextInput has
    // no `accessibilityState` handling at all (unlike Pressable, which reads
    // its OWN `disabled` prop), so without this the field's `aria-disabled`
    // stayed unset under react-native-web no matter what `disabled` was.
    ...(disabled ? { 'aria-disabled': true } : {}),
    'aria-valuemin': min,
    'aria-valuemax': max,
    ...(state.value === null ? {} : { 'aria-valuenow': state.value }),
  } as TextInputProps;

  return (
    <View
      style={[
        styles.row,
        { height: controlHeightPx(compact), borderRadius: r.md, borderWidth: bw.hairline },
        {
          borderColor: isInvalid ? c.danger : c.fieldLine,
          // No fade — Input's disabled look, which the web leaf shares.
          backgroundColor: disabled ? c.surfaceAlt : c.field,
        },
        focus.ringStyle,
        style,
      ]}
    >
      <TextInput
        nativeID={field?.controlId}
        aria-labelledby={field?.labelId}
        aria-label={props['aria-label']}
        {...webAria}
        role="spinbutton"
        accessibilityState={{ disabled }}
        accessibilityValue={{
          min,
          max,
          now: state.value ?? undefined,
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => {
          if (disabled || readOnly) return;
          if (event.nativeEvent.actionName === 'increment') state.stepBy('increment');
          else if (event.nativeEvent.actionName === 'decrement') state.stepBy('decrement');
        }}
        editable={!disabled && !readOnly}
        value={state.text}
        onChangeText={state.setText}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        keyboardType={keyboardTypeFor.number}
        onFocus={(event) => {
          focus.focus();
          state.focus();
          onFocus?.(event);
        }}
        onBlur={(event) => {
          focus.blur();
          state.commit();
          onBlur?.(event);
        }}
        // The ROW above carries the owned ring; this control cancels the
        // platform's own so only one paints. See suppressPlatformFocusRing.
        style={[
          styles.input,
          compact && styles.inputCompact,
          suppressPlatformFocusRing,
          { fontFamily: body },
          touchFontSize > textScale.sm.fontSize && { fontSize: touchFontSize },
          { color: disabled ? c.muted : c.inkStrong },
        ]}
        {...props}
      />
      <NumberInputStepper
        label={decrementLabel}
        icon="minus"
        disabled={decDisabled}
        onPress={() => state.stepBy('decrement')}
      />
      <NumberInputStepper
        label={incrementLabel}
        icon="plus"
        disabled={incDisabled}
        onPress={() => state.stepBy('increment')}
      />
    </View>
  );
};

/**
 * One stepper button. A private helper, not a public compound part — the two
 * presses are the whole surface, and neither is something a caller composes
 * around.
 *
 * OUT OF THE TAB ORDER, as the web leaf's `tabIndex={-1}` steppers are: the
 * field's own arrow keys and accessibility actions already step it, and a
 * focusable stepper drew its ring inside the row's `overflow: hidden`, clipped
 * to one vertical line. `suppressPlatformFocusRing` keeps a pointer press from
 * leaving the browser's ring behind under react-native-web.
 */
function NumberInputStepper({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  icon: IconName;
  disabled: boolean;
  onPress: () => void;
}) {
  const c = useNativeColors();
  const bw = useNativeBorderWidths();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      // The web leaf's `tabIndex={-1}`. react-native-web's Pressable writes its
      // own tabIndex, so `focusable` alone is overridden; RN's types lack the prop.
      {...({ tabIndex: -1 } as object)}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stepper,
        {
          borderLeftWidth: bw.hairline,
          // The box's own edge colour, as the web leaf: `line` vanished on the disabled fill in dark.
          borderLeftColor: c.fieldLine,
          backgroundColor: pressed && !disabled ? c.surfaceAlt : 'transparent',
        },
        suppressPlatformFocusRing,
      ]}
    >
      {/* Only the glyph dims, so the divider stays drawn. */}
      <View style={disabled ? styles.stepperDisabled : null}>
        <Icon name={icon} size={14} color={disabled ? c.muted : c.ink} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.sm,
    fontSize: textScale.sm.fontSize,
  },
  // 12dp sides, the web leaf's `compact:px-3`.
  inputCompact: { ...textScale.ui, paddingHorizontal: 12 },
  stepper: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperDisabled: {
    opacity: 0.4,
  },
});
