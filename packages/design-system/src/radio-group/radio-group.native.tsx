// NATIVE LEAF — React Native primitives, faithful radio group. Shares the
// exact selection state with the web leaf (radio-group.props); what is
// reimplemented here is the a11y surface: RN has no <button role="radio">, so
// each item is a Pressable with accessibilityRole="radio". Checked/disabled
// are reported BOTH ways: `accessibilityState` for real native platforms, and
// the `aria-checked`/`aria-disabled` props (real, typed RN props — no cast
// needed, see AccessibilityProps) for react-native-web, which is what
// actually ships (web is the only target that ships today). This split matters:
// react-native-web's DOM prop translation in the installed version reads
// `aria-checked`/`aria-disabled` (or their `accessibility*` aliases) but does
// NOT flatten the `accessibilityState` object into DOM attributes, so relying
// on `accessibilityState` alone would leave the shipped web app with no
// `aria-checked`/`aria-disabled` at all — the exact class of regression
// field.native.tsx's own aria cast comment warns about. There is no roving
// tabIndex/arrow-key nav here — that is a keyboard/focus concept the web leaf
// owns; touch selection is tap-to-select, same as every other RN control in
// this package.
import * as React from 'react';
import { Pressable, StyleSheet, View, type PressableProps, type ViewProps } from 'react-native';

import { radii, spacing } from '@insolvia-ai/tokens';

import { useNativeFocusRing } from '../lib/native-focus';
import { useNativeHover } from '../lib/native-hover';
import { useNativeColors, useNativeDensity } from '../lib/native-theme';
import {
  RadioGroupItemContext,
  RadioGroupRootContext,
  useRadioGroupItemContext,
  useRadioGroupItemState,
  useRadioGroupRootContext,
  useRadioGroupState,
  type RadioGroupRootOwnProps,
} from './radio-group.props';

export interface RadioGroupRootProps extends ViewProps, RadioGroupRootOwnProps {}

const RadioGroupRoot = ({
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  children,
  style,
  ...props
}: RadioGroupRootProps) => {
  const ctx = useRadioGroupState(value, defaultValue, onValueChange, disabled);
  return (
    <RadioGroupRootContext.Provider value={ctx}>
      <View
        accessibilityRole="radiogroup"
        aria-disabled={disabled ? true : undefined}
        style={[styles.root, style]}
        {...props}
      >
        {children}
      </View>
    </RadioGroupRootContext.Provider>
  );
};

export interface RadioGroupItemProps extends Omit<PressableProps, 'style'> {
  /** This item's identity — the value the group takes on when it is picked. */
  value: string;
  style?: PressableProps['style'];
}

const RadioGroupItem = ({
  value,
  disabled: itemDisabled = false,
  style,
  onFocus,
  onBlur,
  children,
  ...props
}: RadioGroupItemProps) => {
  const root = useRadioGroupRootContext('Item');
  const itemState = useRadioGroupItemState(value, root.value, root.disabled, itemDisabled ?? false);
  const c = useNativeColors();
  const compact = useNativeDensity() === 'compact';
  const { hovered, hoverProps } = useNativeHover();
  const focus = useNativeFocusRing(itemState.disabled);

  return (
    <RadioGroupItemContext.Provider value={itemState}>
      <Pressable
        accessibilityRole="radio"
        // A 20dp circle (16 compact); 12 (14) a side is the 44dp floor, with no change to layout.
        hitSlop={compact ? 14 : 12}
        accessibilityState={{ checked: itemState.checked, disabled: itemState.disabled }}
        aria-checked={itemState.checked}
        disabled={itemState.disabled}
        onPress={() => {
          if (!itemState.disabled) root.setValue(value);
        }}
        onFocus={(event) => {
          focus.focus();
          onFocus?.(event);
        }}
        onBlur={(event) => {
          focus.blur();
          onBlur?.(event);
        }}
        style={(state) => [
          styles.item,
          compact && styles.itemCompact,
          {
            // 1 in controlLine: the unchecked outline is the only boundary, so it must meet 3:1 (WCAG 1.4.11).
            borderWidth: 1,
            borderColor: itemState.checked ? c.primary : c.controlLine,
            backgroundColor:
              !itemState.disabled && state.pressed
                ? c.line
                : !itemState.disabled && hovered
                  ? c.surfaceAlt
                  : c.card,
            opacity: itemState.disabled ? 0.5 : 1,
          },
          focus.ringStyle,
          typeof style === 'function' ? style(state) : style,
        ]}
        {...hoverProps}
        {...props}
      >
        {children}
      </Pressable>
    </RadioGroupItemContext.Provider>
  );
};

const RadioGroupIndicator = ({ children }: { children?: React.ReactNode }) => {
  const { checked } = useRadioGroupItemContext('Indicator');
  const c = useNativeColors();
  const compact = useNativeDensity() === 'compact';
  if (!checked) return null;
  return (
    <View
      style={[styles.indicator, compact && styles.indicatorCompact, { backgroundColor: c.primary }]}
    >
      {children}
    </View>
  );
};

export const RadioGroup = {
  Root: RadioGroupRoot,
  Item: RadioGroupItem,
  Indicator: RadioGroupIndicator,
};

const styles = StyleSheet.create({
  root: { flexDirection: 'column', gap: spacing.sm },
  item: {
    height: 20,
    width: 20,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCompact: { height: 16, width: 16 },
  indicatorCompact: { height: 8, width: 8 },
  indicator: { height: 10, width: 10, borderRadius: radii.pill },
});
