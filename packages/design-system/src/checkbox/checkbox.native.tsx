// NATIVE LEAF — React Native primitives, faithful checkbox. Shares the exact
// state model with the web leaf (checkbox.props); what is reimplemented here
// is the a11y surface: RN has no `<button role="checkbox">`, so behavior maps
// onto Pressable + accessibilityRole="checkbox" + accessibilityState (the real
// signal iOS/Android accessibility services read) — PLUS a directly-set
// `aria-checked` prop, which IS in react-native's own AccessibilityProps
// (unlike aria-describedby/aria-invalid on Field.Control) and is what
// react-native-web actually writes to the DOM: this version of
// react-native-web does not derive `aria-checked` from `accessibilityState`,
// so setting only the latter would leave the web build's DOM (and this leaf's own
// tests) with no observable checked state.
import * as React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useNativeColors, useNativeDensity, useNativeRadii } from '../lib/native-theme';
import { useNativeHover } from '../lib/native-hover';
import {
  CheckboxRootContext,
  useCheckboxRootContext,
  useCheckboxState,
  type CheckboxIndicatorContextValue,
  type CheckboxRootOwnProps,
} from './checkbox.props';

export interface CheckboxRootProps
  extends Omit<PressableProps, 'disabled' | 'children' | 'style'>, CheckboxRootOwnProps {
  children?: React.ReactNode;
  /** Plain style only (no function-of-press-state form) — see Field/Accordion. */
  style?: StyleProp<ViewStyle>;
}

const CheckboxRoot = ({
  checked,
  defaultChecked,
  onCheckedChange,
  indeterminate = false,
  disabled = false,
  value,
  style,
  onPress,
  children,
  ...props
}: CheckboxRootProps) => {
  const state = useCheckboxState(
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    disabled,
    value,
  );
  const c = useNativeColors();
  const r = useNativeRadii();
  const compact = useNativeDensity() === 'compact';
  const { hovered, hoverProps } = useNativeHover();

  const ctx: CheckboxIndicatorContextValue = {
    checked: state.checked,
    indeterminate: state.indeterminate,
  };

  const active = state.checked || state.indeterminate;

  return (
    <CheckboxRootContext.Provider value={ctx}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{
          checked: state.indeterminate ? 'mixed' : state.checked,
          disabled: state.disabled,
        }}
        aria-checked={state.indeterminate ? 'mixed' : state.checked}
        disabled={state.disabled}
        onPress={(event) => {
          onPress?.(event);
          state.toggle();
        }}
        // Compact draws a 16dp box; the slop restores the 24dp target floor.
        hitSlop={compact ? 4 : undefined}
        style={(pressState) => [
          styles.base,
          compact && styles.baseCompact,
          // 1 in controlLine: the unchecked outline is the only boundary, so it must meet 3:1 (WCAG 1.4.11).
          { borderRadius: r.xs, borderWidth: 1 },
          {
            borderColor: active ? c.primary : c.controlLine,
            backgroundColor: active
              ? c.primary
              : (hovered || pressState.pressed) && !state.disabled
                ? c.surfaceAlt
                : c.card,
            opacity: state.disabled ? 0.5 : 1,
          },
          style,
        ]}
        {...hoverProps}
        {...props}
      >
        {children}
      </Pressable>
    </CheckboxRootContext.Provider>
  );
};

const CheckboxIndicator = ({ children }: { children?: React.ReactNode }) => {
  const { checked, indeterminate } = useCheckboxRootContext('Indicator');
  const c = useNativeColors();
  const compact = useNativeDensity() === 'compact';
  if (!checked && !indeterminate) return null;

  // THE INDICATOR OWNS THE GLYPH'S COLOUR, because on this platform nothing
  // else can. The web leaf puts `text-primary-text` on its span and CSS
  // inheritance carries it to whatever is inside; colour does not inherit
  // through a React Native View, and react-native-web's Text defaults to
  // BLACK. So a call site passing a bare <Text>✓</Text> — which is what the
  // workbench did — painted a black tick on the primary-filled box: measured
  // at rgb(0,0,0) against the web leaf's rgb(255,255,255), roughly 1.6:1
  // against #0b2a4a. axe never flagged it; the box is not text to a contrast
  // rule, and the jsdom suite computes no colour at all.
  //
  // Only string/number children are wrapped. An icon element passed here keeps
  // owning its own colour, exactly as it would on the web leaf, where the
  // inherited `color` is likewise irrelevant to an <svg fill="...">.
  //
  // No body family here either: the tick is a glyph in a fixed box, not body
  // copy, so it keeps the platform face when a ThemeProvider names one.
  const isGlyph = typeof children === 'string' || typeof children === 'number';
  return (
    <View style={styles.indicator}>
      {isGlyph ? (
        <Text
          style={[styles.indicatorGlyph, compact && { fontSize: 12 }, { color: c.primaryText }]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
};

export const Checkbox = {
  Root: CheckboxRoot,
  Indicator: CheckboxIndicator,
};

const styles = StyleSheet.create({
  base: {
    height: 20,
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  baseCompact: { height: 16, width: 16 },
  indicator: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 16, matching what the web leaf's span inherits from the page. Left at
  // react-native-web's 14px default the tick was visibly smaller than the web
  // one inside an identically sized box.
  indicatorGlyph: { fontSize: 16 },
});
