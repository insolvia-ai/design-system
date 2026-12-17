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
//
// SPACE IS WIRED BY HAND, for the browser. This leaf also renders on web
// through react-native-web, and RNW's press responder (0.21,
// `usePressEvents/PressResponder`) presses on Enter for any role but on Space
// only for `role="button"` or `"menuitem"` — so a checkbox there took Enter
// and ignored Space, the one key the WAI-ARIA checkbox pattern requires. The
// web leaf gets Space free from its real `<button>`. On a real device there is
// no keydown and the handler is inert. Enter keeps working: RNW presses on it
// unconditionally, and removing it would mean fighting the responder.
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

import { Icon } from '../lib/icon/icon.native';
import { useNativeColors, useNativeDensity, useNativeRadii } from '../lib/native-theme';
import { useNativeFocusRing } from '../lib/native-focus';
import { useNativeHover } from '../lib/native-hover';
import {
  INDICATOR_ICON_SIZE,
  INDICATOR_ICON_STROKE,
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
  onFocus,
  onBlur,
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
  const focus = useNativeFocusRing(state.disabled);

  const ctx: CheckboxIndicatorContextValue = {
    checked: state.checked,
    indeterminate: state.indeterminate,
  };

  const active = state.checked || state.indeterminate;

  // `onKeyDown` is web-only and outside RN's PressableProps, so it arrives in
  // `props` untyped and is composed rather than overwritten. Pressable runs
  // its own responder first, then this. `repeat` is skipped so a held Space
  // toggles once, as a native `<input type="checkbox">` does; the default is
  // prevented so Space does not also scroll the page.
  const { onKeyDown: callerKeyDown } = props as {
    onKeyDown?: (event: React.KeyboardEvent) => void;
  };
  const webOnly = {
    onKeyDown: (event: React.KeyboardEvent) => {
      callerKeyDown?.(event);
      if (event.key !== ' ' && event.key !== 'Spacebar') return;
      // A caller that prevented the default has claimed the key — the same
      // rule the web leaf applies to `onClick`.
      if (event.defaultPrevented) return;
      event.preventDefault();
      if (!event.repeat) state.toggle();
    },
  } as Partial<PressableProps>;

  return (
    <CheckboxRootContext.Provider value={ctx}>
      <Pressable
        accessibilityRole="checkbox"
        // A 20dp box (16 compact); 12 (14) a side is the 44dp floor, with no change to layout.
        hitSlop={compact ? 14 : 12}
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
        onFocus={(event) => {
          focus.focus();
          onFocus?.(event);
        }}
        onBlur={(event) => {
          focus.blur();
          onBlur?.(event);
        }}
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
          focus.ringStyle,
          style,
        ]}
        {...hoverProps}
        {...props}
        {...webOnly}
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
  //
  // WITH NO CHILDREN IT DRAWS ITS OWN MARK — a check, or a bar when
  // indeterminate — from the package's icon paths, so both leaves paint the
  // same shape. Before 0.24.4 an empty Indicator painted nothing and a checked
  // box read as a filled square; every caller had to bring its own glyph.
  const isGlyph = typeof children === 'string' || typeof children === 'number';
  return (
    <View style={styles.indicator}>
      {children === undefined || children === null ? (
        <Icon
          name={indeterminate ? 'minus' : 'check'}
          size={INDICATOR_ICON_SIZE}
          strokeWidth={INDICATOR_ICON_STROKE}
          color={c.primaryText}
        />
      ) : isGlyph ? (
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
