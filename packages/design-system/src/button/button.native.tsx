// NATIVE LEAF — React Native primitives over @insolvia-ai/tokens. Metro resolves
// this. It imports `react-native`, which is exactly why the web build must never
// pick a .native leaf: this file is the falsification probe for the bundle grep.
import * as React from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { radii, spacing } from '@insolvia-ai/tokens';

import { useNativeFocusRing } from '../lib/native-focus';
import { useNativeHover } from '../lib/native-hover';
import { useNativeBorderWidths, useNativeColors, useNativeDensity } from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
import type { ButtonIntent, ButtonSize } from './button.props';

export interface ButtonProps extends PressableProps {
  intent?: ButtonIntent;
  size?: ButtonSize;
  /**
   * Let a sentence-length label wrap onto more than one line, growing the
   * button downwards. RN's Text already wraps; what stops it here is the fixed
   * `height`, which this trades for the same number as `minHeight` plus the
   * vertical padding the fixed height was standing in for — the web leaf's
   * `wrapSizeStyles` in this leaf's dialect, and the same no-op for a
   * one-line label.
   */
  wrap?: boolean;
  /** A 14px glyph before the label, hidden from assistive tech. A string is
   *  drawn in the label's colour; any other node keeps its own. */
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

const sizeHeight: Record<ButtonSize, number> = { sm: 32, md: 44, lg: 48 };
const sizePadX: Record<ButtonSize, number> = { sm: spacing.md, md: spacing.md, lg: spacing.lg };
// Only when `wrap` is on. The web leaf's `py-1.5`/`py-2`/`py-2.5` are 6/8/10px;
// `spacing.sm` is 8, and the two ends round to the nearest step on the 4pt grid
// rather than inventing three numbers off it.
const sizePadY: Record<ButtonSize, number> = { sm: spacing.xs, md: spacing.sm, lg: spacing.sm };
// Size AND line height, so the label block matches `text-sm`/`text-base` on
// the web leaf rather than react-native-web's `line-height: normal`.
const sizeText = { sm: textScale.sm, md: textScale.sm, lg: textScale.base } satisfies Record<
  ButtonSize,
  { fontSize: number; lineHeight: number }
>;

export function Button({
  intent = 'primary',
  size = 'md',
  wrap = false,
  icon,
  children,
  disabled,
  style,
  // PULLED OUT OF `props` ON PURPOSE. `props` is spread LAST below, so a
  // caller's own handler left in there would replace the ring wiring outright
  // rather than run alongside it — the ring would work until the first caller
  // who wanted a focus callback, and then silently stop.
  onFocus,
  onBlur,
  ...props
}: ButtonProps) {
  // Colors resolve per render so the leaf follows the OS scheme; only the
  // scheme-independent maps and layout live at module level.
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  // The body family, when a `ThemeProvider` names one; `undefined` otherwise,
  // which React Native ignores — so the label stays on the platform sans by
  // default and follows the consumer's face when they set it.
  const body = useNativeBodyFamily();
  // Compact density — sm 28dp/10dp sides/12-16 type, md 32, lg 36 with 13/18
  // type — the web leaf's `compact:` classes.
  const compactDensity = useNativeDensity() === 'compact';
  const compact = compactDensity && size === 'sm';
  const compactHeight = { sm: 28, md: 32, lg: 36 }[size];
  const compactPadX = { sm: 10, md: spacing.md - 4, lg: spacing.md }[size];
  const { hovered, hoverProps } = useNativeHover();
  // Without this a focused Button falls through to the BROWSER's default focus
  // ring under react-native-web — blue, hard against the control — while the
  // web leaf draws this package's own. The migration that introduced
  // lib/native-focus.native.ts reached the text inputs and stopped there,
  // leaving every Pressable in the package showing Chrome's ring.
  const focus = useNativeFocusRing();
  const intentBg: Record<ButtonIntent, string> = {
    primary: c.primary,
    secondary: c.secondary,
    ghost: 'transparent',
    danger: c.danger,
  };
  const intentHover: Record<ButtonIntent, string> = {
    primary: c.primaryHover,
    secondary: c.secondaryHover,
    ghost: c.surfaceAlt,
    danger: c.dangerHover,
  };
  const intentPressed: Record<ButtonIntent, string> = {
    primary: c.primaryActive,
    secondary: c.surfaceAlt,
    ghost: c.line,
    danger: c.dangerHover,
  };
  const intentText: Record<ButtonIntent, string> = {
    primary: c.primaryText,
    secondary: c.ink,
    // Muted at rest, ink under a pointer or a press — see the web leaf.
    ghost: hovered ? c.ink : c.muted,
    // `dangerText`, not `ink` and not a literal white: the fill flips with the
    // scheme, so the foreground on it has to as well. button.props.ts has the
    // measured rows.
    danger: c.dangerText,
  };

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled ?? undefined}
      onFocus={(event) => {
        focus.focus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        focus.blur();
        onBlur?.(event);
      }}
      style={(state) => [
        styles.base,
        {
          // `minHeight` when wrapping, so the box can grow past the row height
          // instead of clipping the second line — the same trade the web leaf
          // makes between `h-*` and `min-h-*`.
          ...(wrap
            ? {
                minHeight: compactDensity ? compactHeight : sizeHeight[size],
                paddingVertical: sizePadY[size],
              }
            : { height: compactDensity ? compactHeight : sizeHeight[size] }),
          paddingHorizontal: compactDensity ? compactPadX : sizePadX[size],
          // The web leaf's `iconPaddingStyles`: 8 before an icon (4 on a ghost).
          ...(icon !== undefined && compactDensity
            ? intent === 'ghost'
              ? { paddingLeft: 4, paddingRight: 8 }
              : { paddingLeft: 8 }
            : null),
          borderWidth: bw.hairline,
          borderColor: 'transparent',
          borderRadius: radii.pill,
          backgroundColor: state.pressed
            ? intentPressed[intent]
            : hovered
              ? intentHover[intent]
              : intentBg[intent],
          opacity: disabled ? 0.5 : 1,
        },
        focus.ringStyle,
        typeof style === 'function' ? style(state) : style,
      ]}
      {...props}
      {...hoverProps}
    >
      {icon !== undefined ? (
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          // react-native-web maps only this one to the DOM.
          aria-hidden
          style={styles.icon}
        >
          {/* A string here is a glyph in a fixed box, not body copy — no body family. */}
          {typeof icon === 'string' ? (
            <Text style={[styles.iconGlyph, { color: intentText[intent] }]}>{icon}</Text>
          ) : (
            icon
          )}
        </View>
      ) : null}
      <Text
        style={[
          styles.label,
          compact ? textScale.xs : compactDensity ? textScale.ui : sizeText[size],
          // Only when wrapping. RN's Text wraps on its own, but as the single
          // child of a `flexDirection: 'row'` box it will not SHRINK to a width
          // that forces a break — it overflows sideways instead, which is the
          // native spelling of the horizontal scrollbar this option exists to
          // stop. Applying it unconditionally would let every existing button's
          // label start wrapping inside a fixed height, and clip.
          wrap ? styles.labelWrapped : null,
          { fontFamily: body },
          { color: intentText[intent] },
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    // Shrink-wrap, as the web leaf's `inline-flex` already does. A React Native
    // parent defaults to `alignItems: 'stretch'`, so without this a Button in an
    // ordinary column View runs the full width while the same markup on web hugs
    // its label — and a size the two leaves disagree about is the one thing this
    // package claims never happens. Badge, Chip and Calendar declare the same
    // thing; IconButton reaches it through a definite width instead.
    alignSelf: 'flex-start',
    // The web leaf's `gap-1.5`; only an `icon` gives the row a second child.
    gap: 6,
  },
  icon: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  iconGlyph: { fontSize: 12, lineHeight: 14 },
  label: {
    fontWeight: '500',
  },
  labelWrapped: {
    flexShrink: 1,
    // The box is centred by `justifyContent`; this centres the RAGGED LINES
    // inside it, which is what the web leaf gets from inheriting `text-center`
    // through the same centring.
    textAlign: 'center',
  },
});
