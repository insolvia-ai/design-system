// NATIVE LEAF — simpler layout port. Colors come from useNativeColors() at
// render time (scheme-aware); only scheme-independent layout is static.
import * as React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { spacing } from '@insolvia-ai/tokens';

import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import { useNativeHover } from '../lib/native-hover';
import { useNativeBorderWidths, useNativeColors, useNativeRadii } from '../lib/native-theme';
import { textScale, useNativeBodyFamily, useNativeHeadingFamily } from '../lib/native-typography';
import type { FooterGroupOwnProps } from './footer.props';

const FooterRoot = ({ style, ...props }: ViewProps) => {
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  return (
    <View
      style={[
        styles.root,
        { borderTopWidth: bw.hairline, borderTopColor: c.line, backgroundColor: c.surfaceAlt },
        style,
      ]}
      {...props}
    />
  );
};

interface GroupProps extends FooterGroupOwnProps {
  children?: React.ReactNode;
}

const FooterGroup = ({ title, children }: GroupProps) => {
  const c = useNativeColors();
  const heading = useNativeHeadingFamily();
  return (
    <View accessibilityRole="summary" accessibilityLabel={title} style={styles.group}>
      <Text style={[styles.groupTitle, { fontFamily: heading }, { color: c.ink }]}>{title}</Text>
      <View style={styles.groupLinks}>{children}</View>
    </View>
  );
};

const FooterLink = ({
  children,
  onPress,
}: {
  children?: React.ReactNode;
  onPress?: () => void;
}) => {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const { hovered, hoverProps } = useNativeHover();
  const ring = useNativeFocusRing();
  const r = useNativeRadii();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      onFocus={ring.focus}
      onBlur={ring.blur}
      {...hoverProps}
      // Hugs its label, as the web leaf's inline `<a>` does, so the ring does too.
      style={[styles.linkBox, { borderRadius: r.sm }, ring.ringStyle ?? suppressPlatformFocusRing]}
    >
      {({ pressed }) => (
        <Text
          style={[
            styles.link,
            { fontFamily: body },
            { color: hovered || pressed ? c.ink : c.muted },
          ]}
        >
          {children}
        </Text>
      )}
    </Pressable>
  );
};

const FooterNote = ({ children }: { children?: React.ReactNode }) => {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const bw = useNativeBorderWidths();
  return (
    <Text
      style={[
        styles.note,
        { fontFamily: body },
        // `popoverLine`, not `line`: on `surfaceAlt`, dark `line` is invisible.
        { borderTopWidth: bw.hairline, borderTopColor: c.popoverLine, color: c.muted },
      ]}
    >
      {children}
    </Text>
  );
};

export const Footer = {
  Root: FooterRoot,
  Group: FooterGroup,
  Link: FooterLink,
  Note: FooterNote,
};

const styles = StyleSheet.create({
  root: {
    flexDirection: 'column',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  group: { flexDirection: 'column', gap: spacing.sm },
  groupTitle: { ...textScale.sm, fontWeight: '600' },
  groupLinks: { flexDirection: 'column', gap: spacing.xs },
  linkBox: { alignSelf: 'flex-start' },
  link: { ...textScale.sm },
  note: {
    paddingTop: spacing.md,
    ...textScale.sm,
  },
});
