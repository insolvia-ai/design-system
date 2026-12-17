// NATIVE LEAF — RN primitives over @insolvia-ai/tokens. Colors resolve at
// render time; StyleSheet.create keeps scheme-independent layout only.
import * as React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { spacing } from '@insolvia-ai/tokens';

import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import { useNativeColors, useNativeRadii, useNativeBorderWidths } from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
import {
  AlertContext,
  alertRole,
  DEFAULT_DISMISS_LABEL,
  alertAccent,
  useAlertContext,
  type AlertIntent,
} from './alert.props';
import { Icon } from '../lib/icon/icon.native';

export interface AlertRootProps extends ViewProps {
  intent?: AlertIntent | undefined;
  onDismiss?: (() => void) | undefined;
  dismissLabel?: string | undefined;
  children?: React.ReactNode;
}

// Knocked-out glyph per intent; the drawn circle is a View, the mark is text.
const GLYPH: Record<AlertIntent, string> = {
  info: 'i',
  success: '\u2713',
  warning: '!',
  danger: '!',
};

const AlertRoot = ({
  intent = 'info',
  onDismiss,
  dismissLabel = DEFAULT_DISMISS_LABEL,
  style,
  children,
  ...props
}: AlertRootProps) => {
  const c = useNativeColors();
  const r = useNativeRadii();
  const bw = useNativeBorderWidths();
  const ctx = React.useMemo(
    () => ({ intent, onDismiss, dismissLabel }),
    [intent, onDismiss, dismissLabel],
  );
  const accent = c[alertAccent[intent]];
  const body = useNativeBodyFamily();
  // The theme's keyboard ring instead of the browser's blue default.
  const dismissRing = useNativeFocusRing();
  // Close is a block-level button; everything else is ONE inline Text block.
  const kids = React.Children.toArray(children);
  const isClose = (k: React.ReactNode) => React.isValidElement(k) && k.type === AlertClose;
  const text = kids.filter((k) => !isClose(k));
  const close = kids.filter(isClose);

  return (
    <AlertContext.Provider value={ctx}>
      <View
        // RN's own `role` prop, which react-native-web forwards to the DOM
        // unchanged — so both leaves put the SAME live-region role on the
        // same box. See `alertRole` for why it is not always 'alert'.
        role={alertRole(intent)}
        style={[styles.root, style]}
        {...props}
      >
        {/* No colour-mix on native: the tint and the hairline are layers. */}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: r.md, backgroundColor: accent, opacity: 0.02 },
          ]}
        />
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: r.md,
              borderWidth: bw.hairline,
              borderColor: accent,
              opacity: 0.2,
            },
          ]}
        />
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          // react-native-web maps only this one to the DOM.
          aria-hidden
          style={[styles.icon, { backgroundColor: accent }]}
        >
          <Text style={[styles.iconGlyph, { color: c.bg }]}>{GLYPH[intent]}</Text>
        </View>
        <View style={styles.body}>
          <Text style={[styles.text, { fontFamily: body, color: c.ink }]}>{text}</Text>
          {close}
        </View>
        {onDismiss ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={dismissLabel}
            // A 22×24 box: 15 a side takes it past a 44dp target.
            hitSlop={15}
            onPress={onDismiss}
            onFocus={dismissRing.focus}
            onBlur={dismissRing.blur}
            // `rounded-sm` on the web leaf, so the ring follows a corner.
            style={[
              styles.dismiss,
              { borderRadius: r.sm },
              suppressPlatformFocusRing,
              dismissRing.ringStyle,
            ]}
          >
            <Icon name="close" size={14} color={c.muted} />
          </Pressable>
        ) : null}
      </View>
    </AlertContext.Provider>
  );
};

// Nested Text inside Root's single Text block, so title and description flow inline.
const AlertTitle = ({ children }: { children?: React.ReactNode }) => {
  const c = useNativeColors();
  return <Text style={[styles.title, { color: c.ink }]}>{children} </Text>;
};

const AlertDescription = ({ children }: { children?: React.ReactNode }) => {
  const c = useNativeColors();
  return <Text style={{ color: c.ink }}>{children}</Text>;
};

const AlertClose = ({ children }: { children?: React.ReactNode }) => {
  const { onDismiss } = useAlertContext('Close');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const ring = useNativeFocusRing();
  if (!onDismiss) return null;
  return (
    <Pressable
      accessibilityRole="button"
      // 28dp tall (4 + 20 + 4): 8 above and below makes 44.
      hitSlop={{ top: 8, bottom: 8 }}
      onPress={onDismiss}
      onFocus={ring.focus}
      onBlur={ring.blur}
      style={[styles.close, suppressPlatformFocusRing, ring.ringStyle]}
    >
      <Text style={[styles.closeLabel, { fontFamily: body }, { color: c.ink }]}>{children}</Text>
    </Pressable>
  );
};

export const Alert = {
  Root: AlertRoot,
  Title: AlertTitle,
  Description: AlertDescription,
  Close: AlertClose,
};

const styles = StyleSheet.create({
  root: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingTop: 10,
    paddingBottom: 10,
    paddingRight: 16,
    paddingLeft: 38,
  },
  // Centred on the first 24px line: 10 + 12 - 8 = 14.
  icon: {
    position: 'absolute',
    left: 15,
    top: 14,
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlyph: { fontSize: 11, lineHeight: 16, fontWeight: '700', textAlign: 'center' },
  body: { flex: 1, flexShrink: 1 },
  text: { fontSize: 15, lineHeight: 24, fontWeight: '400' },
  title: { fontWeight: '500' },
  dismiss: { height: 24, justifyContent: 'center', paddingHorizontal: spacing.xs },
  close: { alignSelf: 'flex-start', paddingVertical: spacing.xs, marginTop: spacing.xs },
  closeLabel: { ...textScale.ui, fontWeight: '500' },
});
