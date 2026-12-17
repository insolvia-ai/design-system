// NATIVE LEAF — simpler layout port. Anchors become Pressables the host wires
// to its navigator; this leaf only carries the visual shell + a11y roles.
// Colors come from useNativeColors() at render time (scheme-aware); only
// scheme-independent layout is static.
import * as React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { spacing } from '@insolvia-ai/tokens';

import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import { useNativeHover } from '../lib/native-hover';
import {
  useNativeColors,
  useNativeBorderWidths,
  useNativeDensity,
  useNativeRadii,
} from '../lib/native-theme';
import { textScale, useNativeBodyFamily, useNativeHeadingFamily } from '../lib/native-typography';
import type { NavBarLinkOwnProps } from './nav-bar.props';

const NavBarRoot = ({ style, ...props }: ViewProps) => {
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  return (
    <View
      accessibilityRole="header"
      style={[
        styles.root,
        { borderBottomWidth: bw.hairline, borderBottomColor: c.line, backgroundColor: c.bg },
        style,
      ]}
      {...props}
    />
  );
};

const NavBarBrand = ({ children }: { children?: React.ReactNode }) => {
  const c = useNativeColors();
  const heading = useNativeHeadingFamily();
  return (
    <Text style={[styles.brand, { fontFamily: heading }, { color: c.brand }]}>{children}</Text>
  );
};

const NavBarLinks = ({ style, ...props }: ViewProps) => (
  <View style={[styles.links, style]} {...props} />
);

interface NativeLinkProps extends NavBarLinkOwnProps {
  children?: React.ReactNode;
  onPress?: () => void;
}

const NavBarLink = ({ active = false, children, onPress }: NativeLinkProps) => {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const r = useNativeRadii();
  const compact = useNativeDensity() === 'compact';
  const { hovered, hoverProps } = useNativeHover();
  const ring = useNativeFocusRing();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      onFocus={ring.focus}
      onBlur={ring.blur}
      {...hoverProps}
      style={({ pressed }) => [
        { borderRadius: r.md },
        compact && styles.linkBoxCompact,
        active || hovered || pressed ? { backgroundColor: c.surfaceAlt } : null,
        ring.ringStyle ?? suppressPlatformFocusRing,
      ]}
    >
      <Text
        style={[
          styles.link,
          compact && styles.linkCompact,
          { fontFamily: body },
          { color: active ? c.ink : c.muted },
          active ? styles.linkActive : null,
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
};

const NavBarActions = ({ style, ...props }: ViewProps) => (
  <View style={[styles.actions, style]} {...props} />
);

export const NavBar = {
  Root: NavBarRoot,
  Brand: NavBarBrand,
  Links: NavBarLinks,
  Link: NavBarLink,
  Actions: NavBarActions,
};

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  brand: { ...textScale.lg, fontWeight: '600' },
  links: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  link: { ...textScale.sm },
  linkBoxCompact: { height: 28, justifyContent: 'center', paddingHorizontal: spacing.sm },
  linkCompact: { ...textScale.ui, fontWeight: '500' },
  linkActive: { fontWeight: '500' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
