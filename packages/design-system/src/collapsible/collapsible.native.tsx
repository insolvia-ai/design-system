// NATIVE LEAF — React Native primitives, faithful single-item disclosure.
// Shares the exact state model with the web leaf (collapsible.props); what is
// reimplemented here is every rendered element and the a11y surface: RN has
// no <button>/region, so the trigger maps onto Pressable +
// accessibilityState/accessibilityRole, and the collapsed panel is unmounted
// rather than height-animated (no CSS grid trick in RN) — the same idiom
// accordion.native.tsx uses for its panel, which the panel below also matches
// in taking arbitrary children rather than prose alone. The change is
// animated the same way Accordion's is: `LayoutAnimation`, configured on the
// press (`useAnimateNextLayout`).
import * as React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { spacing } from '@insolvia-ai/tokens';

import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import { useAnimateNextLayout } from '../lib/native-motion';
import { useNativeHover } from '../lib/native-hover';
import { useNativeColors, useNativeDensity, useNativeRadii } from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
import {
  CollapsibleRootContext,
  useCollapsibleRootContext,
  useCollapsibleState,
  type CollapsibleRootOwnProps,
} from './collapsible.props';

export interface CollapsibleRootProps extends ViewProps, CollapsibleRootOwnProps {}

const CollapsibleRoot = ({
  open,
  defaultOpen = false,
  onOpenChange,
  disabled = false,
  children,
  style,
  ...props
}: CollapsibleRootProps) => {
  const ctx = useCollapsibleState(open, defaultOpen, onOpenChange, disabled);
  return (
    <CollapsibleRootContext.Provider value={ctx}>
      <View style={[styles.root, style]} {...props}>
        {children}
      </View>
    </CollapsibleRootContext.Provider>
  );
};

const CollapsibleTrigger = ({ children }: { children?: React.ReactNode }) => {
  const { toggle, open, disabled } = useCollapsibleRootContext('Trigger');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const animateNextLayout = useAnimateNextLayout();
  const r = useNativeRadii();
  const compact = useNativeDensity() === 'compact';
  const { hovered, hoverProps } = useNativeHover();
  // The theme's keyboard ring instead of the browser's blue default.
  const ring = useNativeFocusRing(disabled);
  return (
    <Pressable
      accessibilityRole="button"
      // 36dp tall (8 + 20 + 8): 4 above and below makes 44.
      hitSlop={{ top: 4, bottom: 4 }}
      // See accordion.native.tsx: react-native-web ignores the nested
      // `accessibilityState`, so the `aria-*` props are what actually reach the
      // DOM on the web build. `disabled` is the exception it does map, but it
      // is spelled out here too rather than relying on that asymmetry.
      accessibilityState={{ expanded: open, disabled }}
      aria-expanded={open}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => {
        animateNextLayout();
        toggle();
      }}
      {...hoverProps}
      onFocus={ring.focus}
      onBlur={ring.blur}
      style={({ pressed }) => [
        styles.trigger,
        compact && styles.triggerCompact,
        { borderRadius: r.md },
        !disabled && (hovered || pressed) ? { backgroundColor: c.surfaceAlt } : null,
        // The web leaf's `disabledStyles`: the whole trigger at half opacity.
        disabled ? styles.disabled : null,
        // The web leaf's `outline-none`: no browser ring when the theme ring is off.
        suppressPlatformFocusRing,
        ring.ringStyle,
      ]}
    >
      <Text
        style={[
          styles.triggerLabel,
          compact && textScale.ui,
          { fontFamily: body },
          { color: c.ink },
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
};

const CollapsiblePanel = ({ children }: { children?: React.ReactNode }) => {
  const { open } = useCollapsibleRootContext('Panel');
  if (!open) return null; // unmounted; the Trigger animates the change (LayoutAnimation)
  // A plain View that passes children through — see accordion.native.tsx's
  // panel, which carries the full reasoning including the one asymmetry with
  // the web leaf. A disclosure hides a section of a page, and a section is not
  // always prose.
  return <View style={styles.panel}>{children}</View>;
};

export const Collapsible = {
  Root: CollapsibleRoot,
  Trigger: CollapsibleTrigger,
  Panel: CollapsiblePanel,
};

const styles = StyleSheet.create({
  root: { flexDirection: 'column' },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  triggerCompact: { height: 36, paddingVertical: 0, paddingHorizontal: spacing.sm },
  triggerLabel: { ...textScale.sm, fontWeight: '500' },
  disabled: { opacity: 0.5 },
  // Spacing only — the panel no longer styles its content's text.
  panel: { paddingBottom: spacing.sm },
});
