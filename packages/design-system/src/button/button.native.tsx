// NATIVE LEAF — React Native primitives over @insolvia-ai/tokens. Metro resolves
// this. It imports `react-native`, which is exactly why the web build must never
// pick a .native leaf: this file is the falsification probe for the bundle grep.
import * as React from 'react';
import { StyleSheet, Text, View, type PressableProps } from 'react-native';

import { radii, shadows, spacing } from '@insolvia-ai/tokens';

import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import { AnimatedPressable, usePressScale } from '../lib/native-motion';
import { useNativeBorderWidths, useNativeColors, useNativeDensity } from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
import { Spinner } from '../spinner/spinner.native';
import { loadingSpinnerSize, type ButtonIntent, type ButtonSize } from './button.props';
import { hugContent } from '../lib/native-hug.native';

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
  /**
   * Busy: a Spinner over the (kept, transparent) label,
   * `accessibilityState.busy`, and presses ignored — while the button stays
   * focusable and keeps its fill. See `loadingSpinnerSize` in button.props.
   */
  loading?: boolean;
  /** A 14px glyph before the label, hidden from assistive tech. A string is
   *  drawn in the label's colour; any other node keeps its own. */
  icon?: React.ReactNode;
  children?: React.ReactNode;
}

const sizeHeight: Record<ButtonSize, number> = { sm: 32, md: 44, lg: 48 };
const sizePadX: Record<ButtonSize, number> = { sm: spacing.md, md: spacing.md, lg: spacing.lg };
// Only when `wrap` is on: the web leaf's `py-1.5`/`py-2`/`py-2.5`, and
// `compact:py-1.5` at every size. Off by even 2px a side, a wrapped button
// stood taller than its web twin.
const sizePadY: Record<ButtonSize, number> = { sm: 6, md: 8, lg: 10 };
const COMPACT_PAD_Y = 6;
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
  loading = false,
  icon,
  children,
  disabled,
  style,
  // Pulled out for the busy guard: left in `props`, the spread below would
  // hand them straight to Pressable and a busy button would still act.
  onPress,
  onLongPress,
  accessibilityState,
  // PULLED OUT OF `props` ON PURPOSE. `props` is spread LAST below, so a
  // caller's own handler left in there would replace the ring wiring outright
  // rather than run alongside it — the ring would work until the first caller
  // who wanted a focus callback, and then silently stop.
  onFocus,
  onBlur,
  // Pulled out for the same reason: the press-scale wiring runs on these.
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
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
  // Without this a focused Button falls through to the BROWSER's default focus
  // ring under react-native-web — blue, hard against the control — while the
  // web leaf draws this package's own. The migration that introduced
  // lib/native-focus.native.ts reached the text inputs and stopped there,
  // leaving every Pressable in the package showing Chrome's ring.
  const focus = useNativeFocusRing(disabled ?? false);
  // Pressed feedback: the opacity dip it always had, plus a slight shrink
  // (lib/native-motion.native.ts). `AnimatedPressable` takes no function
  // `style`, so the state a caller's style function reads — pressed, hovered
  // and focused — comes from this hook's own tracking.
  const press = usePressScale();
  const { hovered } = press.state;
  const height = compactDensity ? compactHeight : sizeHeight[size];
  // Anything under 44 tall (`sm`, and every size when compact) is padded above
  // and below so the TOUCH target reaches 44 without moving the box — the web
  // leaf's `coarseTouchTarget` in this dialect. Width is left alone: a label
  // is almost always wider than 44 already.
  const slop = Math.max(0, (44 - height) / 2);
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
    <AnimatedPressable
      accessibilityRole="button"
      hitSlop={{ top: slop, bottom: slop }}
      // `busy` and `disabled` both, the pair the web leaf announces as
      // `aria-busy` + `aria-disabled`. NOT the `disabled` prop: that would
      // drop focus mid-request and fade the fill — see button.props.
      accessibilityState={
        loading ? { ...accessibilityState, busy: true, disabled: true } : accessibilityState
      }
      // react-native-web does not flatten `accessibilityState` into `aria-*`
      // (toggle.native.tsx measured it), so the busy state is spoken in ARIA
      // as well for a consumer rendering this leaf in a browser. Not
      // `aria-disabled`: react-native-web's Pressable writes that from its
      // own `disabled` prop, after the caller's, so it cannot be set here.
      aria-busy={loading || undefined}
      disabled={disabled ?? undefined}
      onPress={loading ? undefined : onPress}
      onLongPress={loading ? undefined : onLongPress}
      onFocus={(event) => {
        focus.focus();
        press.focusIn();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        focus.blur();
        press.focusOut();
        onBlur?.(event);
      }}
      onPressIn={(event) => {
        if (!loading) press.pressIn();
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        press.pressOut();
        onPressOut?.(event);
      }}
      onHoverIn={(event) => {
        press.hoverIn();
        onHoverIn?.(event);
      }}
      onHoverOut={(event) => {
        press.hoverOut();
        onHoverOut?.(event);
      }}
      style={[
        styles.base,
        {
          // `minHeight` when wrapping, so the box can grow past the row height
          // instead of clipping the second line — the same trade the web leaf
          // makes between `h-*` and `min-h-*`.
          ...(wrap
            ? {
                minHeight: height,
                paddingVertical: compactDensity ? COMPACT_PAD_Y : sizePadY[size],
              }
            : { height }),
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
          backgroundColor:
            press.pressed && !loading
              ? intentPressed[intent]
              : hovered
                ? intentHover[intent]
                : intentBg[intent],
          opacity: disabled ? 0.5 : press.pressed && !loading ? 0.9 : 1,
          // A busy button does not give under the finger: its press does
          // nothing, so it must not look as though it did.
          transform: [{ scale: loading ? 1 : press.scale }],
        },
        // The web leaf's `shadow-button` lift, on the two filled intents only.
        intent === 'primary' || intent === 'danger' ? styles.lift : null,
        // `?? suppress…`: the web leaf is `outline-none` until `focus-visible`,
        // so a pointer-focused button must not fall back to Chrome's own ring.
        focus.ringStyle ?? suppressPlatformFocusRing,
        typeof style === 'function' ? style(press.state) : style,
      ]}
      {...props}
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
          // Not wrapping, the label is ONE line however narrow the parent, as
          // the web leaf's `whitespace-nowrap`: without this a long label in a
          // narrow column wrapped and spilled out of the fixed height.
          wrap ? styles.labelWrapped : styles.labelNowrap,
          { fontFamily: body },
          { color: intentText[intent] },
          // Transparent rather than removed: the label keeps the width and
          // stays the accessible name. See button.props.
          loading ? styles.labelBusy : null,
        ]}
      >
        {children}
      </Text>
      {loading ? (
        <View
          style={styles.busy}
          // Decorative — the busy state is on the button itself, and a named
          // progressbar inside it would be read into its label.
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          <Spinner
            size={loadingSpinnerSize[size]}
            color={intentText[intent]}
            // Spinner shrink-wraps with `alignSelf: 'flex-start'` on a device, which would
            // beat this View's `alignItems` and pin it to the left edge.
            style={styles.busySpinner}
          />
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  lift: { boxShadow: shadows.button },
  base: {
    ...hugContent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    // The web leaf's `gap-1.5`; only an `icon` gives the row a second child.
    gap: 6,
  },
  icon: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  iconGlyph: { fontSize: 12, lineHeight: 14 },
  label: {
    fontWeight: '500',
  },
  labelBusy: { opacity: 0 },
  labelNowrap: { flexShrink: 0 },
  busy: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  busySpinner: { alignSelf: 'center' },
  labelWrapped: {
    flexShrink: 1,
    // The box is centred by `justifyContent`; this centres the RAGGED LINES
    // inside it, which is what the web leaf gets from inheriting `text-center`
    // through the same centring.
    textAlign: 'center',
  },
});
