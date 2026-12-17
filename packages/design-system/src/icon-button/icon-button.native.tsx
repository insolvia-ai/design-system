// NATIVE LEAF — React Native primitives over @insolvia-ai/tokens. Metro resolves
// this. Mirrors button.native.tsx's shape; what it adds is the accessible name
// (always) and the toggle state (only when asked for).
import { StyleSheet, Text, View, type PressableProps } from 'react-native';

import { shadows } from '@insolvia-ai/tokens';

import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import { AnimatedPressable, usePressScale } from '../lib/native-motion';
import { useNativeColors, useNativeDensity, useNativeRadii } from '../lib/native-theme';
import { Spinner } from '../spinner/spinner.native';
import type { IconButtonIntent, IconButtonOwnProps, IconButtonSize } from './icon-button.props';

// `children` is Omit-ed because PressableProps types it as a render function
// as well as a node, and this component puts its child inside a <Text> — a
// function child would be handed the press state and never rendered. The
// name props are Omit-ed for the same reason the web leaf omits `aria-label`:
// `label` owns the accessible name outright.
export interface IconButtonProps
  extends
    Omit<PressableProps, 'children' | 'accessibilityLabel' | 'aria-label'>,
    IconButtonOwnProps {}

const sizeBox: Record<IconButtonSize, number> = { sm: 32, md: 44 };
// Compact density: the web leaf's `compact:size-6` / `compact:size-7`.
const compactBox: Record<IconButtonSize, number> = { sm: 24, md: 28 };

/**
 * The 44dp hit area, in this platform's dialect.
 *
 * The web leaf grows a centred `::after` under `@media (pointer: coarse)`;
 * RN has `hitSlop`, which does the same job directly — it extends the touch
 * area without touching layout or paint. 6dp on each side takes `sm`'s 32 to
 * 44. There is no pointer query because there is no pointer to query: a
 * React Native surface is a touchscreen.
 *
 * `md` is 44 already, so it gets none — the same reason the web leaf applies
 * its overlay to `sm` alone.
 */
const sizeHitSlop: Record<IconButtonSize, number> = { sm: 6, md: 0 };

// Font size WITHOUT a line height, unlike button.native.tsx's label. This is a
// glyph pinned inside a fixed square, which is the case native-typography.ts
// carves out by name (the Checkbox tick, the Select chevron, the Avatar
// fallback): a taller line box would fight the box rather than the text around
// it, because there is no text around it.
const iconText: Record<IconButtonSize, number> = { sm: 14, md: 16 };

export function IconButton({
  label,
  intent = 'ghost',
  size = 'md',
  pressed,
  loading = false,
  children,
  disabled,
  style,
  // Pulled out for the busy guard, as button.native.tsx does.
  onPress,
  onLongPress,
  // PULLED OUT OF `props` ON PURPOSE. `props` is spread LAST below, so a
  // caller's own handler left in there would replace the ring wiring outright
  // rather than run alongside it.
  onFocus,
  onBlur,
  // Pulled out for the same reason: the press-scale wiring runs on these.
  onPressIn,
  onPressOut,
  onHoverIn,
  onHoverOut,
  ...props
}: IconButtonProps) {
  // Colors resolve per render so the leaf follows the OS scheme; only the
  // scheme-independent maps and layout live at module level.
  const c = useNativeColors();
  const r = useNativeRadii();
  // This package's ring rather than the browser's default blue one, which is
  // what react-native-web paints on an unringed Pressable — see
  // lib/native-focus.native.ts. An icon button is the control most likely to be
  // reached by keyboard alone, and it was showing Chrome's ring.
  const focus = useNativeFocusRing(disabled ?? false);
  // Pressed feedback: the opacity dip it always had, plus a slight shrink
  // (lib/native-motion.native.ts). `AnimatedPressable` takes no function
  // `style`, so the state a caller's style function reads — pressed, hovered
  // and focused — comes from this hook's own tracking.
  const press = usePressScale();
  const compact = useNativeDensity() === 'compact';
  const intentBg: Record<IconButtonIntent, string> = {
    primary: c.primary,
    // Button's `secondary` fill, which the web leaf takes from `intentStyles`.
    secondary: c.secondary,
    ghost: 'transparent',
    danger: c.danger,
    // Nothing at rest — the glyph and the media, and no box between them.
    overlay: 'transparent',
  };
  // A ghost glyph is muted at rest and ink once hovered, pressed or toggled on —
  // Button's ghost row (`intentStyles`), which the web leaf reads verbatim.
  const ghostActive = pressed === true || press.pressed || press.state.hovered;
  const intentFg: Record<IconButtonIntent, string> = {
    primary: c.primaryText,
    secondary: c.ink,
    ghost: ghostActive ? c.ink : c.muted,
    // `dangerText` rather than `primaryText`. The two hold identical values, so
    // no pixel moves; what changes is that a brand overriding its primary
    // foreground no longer silently moves the glyph on its danger fill.
    danger: c.dangerText,
    overlay: c.overlayInk,
  };
  const hoverBg: Record<IconButtonIntent, string> = {
    primary: c.primaryHover,
    secondary: c.secondaryHover,
    ghost: c.surfaceAlt,
    danger: c.dangerHover,
    overlay: c.overlayHover,
  };
  const pressedBg: Record<IconButtonIntent, string> = {
    primary: c.primaryActive,
    secondary: c.line,
    ghost: c.line,
    danger: c.dangerHover,
    overlay: c.overlayActive,
  };

  // Pressed is reported BOTH ways, the split toggle.native.tsx measured against
  // this repo's pinned react-native-web: `accessibilityState` for the real
  // native platforms, and `aria-pressed` — which has no react-native type at
  // all, hence the contained cast — for react-native-web, whose DOM prop
  // translation does not flatten `accessibilityState` into any `aria-*`
  // attribute. Spread only when `pressed` was given, so a one-shot button
  // announces no toggle it does not have.
  const toggleProps = (
    pressed === undefined
      ? {}
      : { accessibilityState: { selected: pressed }, 'aria-pressed': pressed }
  ) as PressableProps;
  // The busy pair Button sets, merged over any toggle state so a busy toggle
  // still reports whether it is pressed.
  const busyProps = (
    loading
      ? {
          accessibilityState: { ...toggleProps.accessibilityState, busy: true, disabled: true },
          // No `aria-disabled` — react-native-web's Pressable owns it.
          'aria-busy': true,
        }
      : {}
  ) as PressableProps;

  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={sizeHitSlop[size]}
      {...toggleProps}
      {...busyProps}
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
        { borderRadius: r.md },
        {
          width: (compact ? compactBox : sizeBox)[size],
          height: (compact ? compactBox : sizeBox)[size],
          // Hover and press read `press`'s own tracking — `AnimatedPressable`
          // has no function style to hand them over.
          backgroundColor:
            pressed === true || press.pressed
              ? pressedBg[intent]
              : press.state.hovered
                ? hoverBg[intent]
                : intentBg[intent],
          // The dip stays as the press cue under reduce motion, where there is no shrink.
          opacity: disabled ? 0.5 : press.pressed && !loading ? 0.9 : 1,
          // A busy button does not give under the finger — see button.native.tsx.
          transform: [{ scale: loading ? 1 : press.scale }],
        },
        // The web leaf's `shadow-button`, which Button's filled rows carry.
        intent === 'primary' || intent === 'danger' ? styles.lift : null,
        // The web leaf is `outline-none` outside `focus-visible`; without this a
        // pointer-focused control showed Chrome's own ring.
        focus.ringStyle ?? suppressPlatformFocusRing,
        typeof style === 'function' ? style(press.state) : style,
      ]}
      {...props}
    >
      {/* The icon rides inside a <Text> for the same reason Button's label
          does: it is the only RN primitive that passes a colour down. An icon
          FONT glyph inherits `color` from here; a react-native-svg icon names
          its own colour and is unaffected, which is the caller's call to make
          — this package exports no icons.

          No body family either: this is a glyph in a fixed box, not body copy,
          so it keeps the platform face when a ThemeProvider names one. */}
      <Text
        style={[
          styles.icon,
          { fontSize: iconText[size], color: intentFg[intent] },
          loading ? styles.iconBusy : null,
        ]}
      >
        {children}
      </Text>
      {loading ? (
        <View
          style={styles.busy}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          aria-hidden
        >
          <Spinner size="sm" color={intentFg[intent]} style={styles.busySpinner} />
        </View>
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  lift: { boxShadow: shadows.button },
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    textAlign: 'center',
  },
  // Transparent rather than removed, so the box keeps its content.
  iconBusy: { opacity: 0 },
  busy: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Spinner's own `alignSelf: 'flex-start'` would beat `alignItems` above.
  busySpinner: { alignSelf: 'center' },
});
