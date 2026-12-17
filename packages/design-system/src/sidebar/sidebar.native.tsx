// NATIVE LEAF — RN primitives over @insolvia-ai/tokens.
//
// One landmark, on `Sidebar.Nav`, exactly as the web leaf: RN's `Role` union
// does carry `navigation`, and nesting a second landmark would give a screen
// reader the same links twice.
//
// Navigation is `onPress`, not `href` — an RN consumer routes through their own
// navigator, the same split Breadcrumbs and NavBar already make.
import * as React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { spacing } from '@insolvia-ai/tokens';

import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import { useNativeHover } from '../lib/native-hover';
import {
  useNativeColors,
  useNativeRadii,
  useNativeBorderWidths,
  useNativeDensity,
} from '../lib/native-theme';
import { textScale, useNativeBodyFamily, useNativeHeadingFamily } from '../lib/native-typography';
import {
  DEFAULT_NAV_LABEL,
  SidebarContext,
  sidebarWidth,
  toggleLabel,
  useSidebarContext,
  useSidebarState,
  type SidebarItemOwnProps,
  type SidebarRootOwnProps,
} from './sidebar.props';
import { Icon } from '../lib/icon/icon.native';

export interface SidebarRootProps extends ViewProps, SidebarRootOwnProps {
  children?: React.ReactNode;
}

const SidebarRoot = ({
  collapsed,
  defaultCollapsed,
  onCollapsedChange,
  style,
  children,
  ...props
}: SidebarRootProps) => {
  const ctx = useSidebarState(collapsed, defaultCollapsed, onCollapsedChange);
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  return (
    <SidebarContext.Provider value={ctx}>
      <View
        style={[
          styles.root,
          {
            width: ctx.collapsed ? sidebarWidth.collapsed : sidebarWidth.expanded,
            borderRightWidth: bw.hairline,
            borderRightColor: c.line,
            backgroundColor: c.canvas,
          },
          style,
        ]}
        {...props}
      >
        {children}
      </View>
    </SidebarContext.Provider>
  );
};

const SidebarHead = ({ style, children, ...props }: ViewProps & { children?: React.ReactNode }) => {
  const { collapsed } = useSidebarContext('Head');
  // Logo + gap + Toggle is 72dp of a 64dp rail: stacked, the Toggle stays inside it.
  return (
    <View style={[styles.head, collapsed && styles.headCollapsed, style]} {...props}>
      {children}
    </View>
  );
};

const SidebarLogo = ({ children }: { children?: React.ReactNode }) => {
  const c = useNativeColors();
  const heading = useNativeHeadingFamily();
  return (
    <View accessible={false} style={styles.logo}>
      {typeof children === 'string' ? (
        <Text style={[styles.logoText, { fontFamily: heading }, { color: c.brand }]}>
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
};

const SidebarTitle = ({ children }: { children?: React.ReactNode }) => {
  const { collapsed } = useSidebarContext('Title');
  const c = useNativeColors();
  const heading = useNativeHeadingFamily();
  // Removed rather than hidden while collapsed, matching the web leaf.
  if (collapsed) return null;
  return (
    <Text numberOfLines={1} style={[styles.title, { fontFamily: heading }, { color: c.ink }]}>
      {children}
    </Text>
  );
};

const SidebarToggle = ({ children }: { children?: React.ReactNode }) => {
  const { collapsed, toggle, navId } = useSidebarContext('Toggle');
  const c = useNativeColors();
  const r = useNativeRadii();
  const ring = useNativeFocusRing();

  const webAria = { 'aria-controls': navId } as object;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={toggleLabel(collapsed)}
      // 32dp box; 6 a side makes 44.
      hitSlop={6}
      accessibilityState={{ expanded: !collapsed }}
      {...webAria}
      onPress={toggle}
      onFocus={ring.focus}
      onBlur={ring.blur}
      style={[
        styles.toggle,
        collapsed && styles.toggleCollapsed,
        { borderRadius: r.md },
        ring.ringStyle ?? suppressPlatformFocusRing,
      ]}
    >
      {children === undefined ? (
        <Icon name={collapsed ? 'chevrons-right' : 'chevrons-left'} color={c.muted} />
      ) : (
        // A caller's glyph in a fixed box, not body copy — it keeps the
        // platform face on purpose.
        <Text style={[styles.toggleGlyph, { color: c.muted }]}>{children}</Text>
      )}
    </Pressable>
  );
};

export interface SidebarNavProps extends ViewProps {
  label?: string | undefined;
  children?: React.ReactNode;
}

const SidebarNav = ({ label = DEFAULT_NAV_LABEL, style, children, ...props }: SidebarNavProps) => {
  const { navId } = useSidebarContext('Nav');
  return (
    <View
      nativeID={navId}
      role="navigation"
      accessibilityLabel={label}
      style={[styles.nav, style]}
      {...props}
    >
      <ScrollView>{children}</ScrollView>
    </View>
  );
};

export interface SidebarSectionProps extends ViewProps {
  title?: string | undefined;
  children?: React.ReactNode;
}

const SidebarSection = ({ title, style, children, ...props }: SidebarSectionProps) => {
  const { collapsed } = useSidebarContext('Section');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  return (
    <View
      // A labelled group, not a second landmark — same as the web leaf. RN's
      // Role union has no `group`; react-native-web forwards it regardless.
      {...({ role: 'group' } as unknown as Partial<ViewProps>)}
      accessibilityLabel={title}
      style={[styles.section, style]}
      {...props}
    >
      {title !== undefined && !collapsed ? (
        <Text style={[styles.sectionTitle, { fontFamily: body }, { color: c.muted }]}>
          {title.toUpperCase()}
        </Text>
      ) : null}
      {children}
    </View>
  );
};

export interface SidebarItemProps extends SidebarItemOwnProps {
  icon?: React.ReactNode;
  onPress?: (() => void) | undefined;
}

const SidebarItem = ({ label, active = false, icon, onPress }: SidebarItemProps) => {
  const { collapsed } = useSidebarContext('Item');
  const c = useNativeColors();
  const r = useNativeRadii();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  const { hovered, hoverProps } = useNativeHover();

  // `aria-current` is web-only and outside RN's types; omitted rather than set
  // to undefined when this is not the current page.
  const webAria = (active ? { 'aria-current': 'page' } : {}) as object;

  return (
    <Pressable
      accessibilityRole="link"
      // The label survives the collapse as the accessible name; without it a
      // collapsed rail is a column of unnamed links.
      accessibilityLabel={label}
      {...webAria}
      onPress={onPress}
      {...hoverProps}
      style={({ pressed }) => [
        styles.item,
        compact && styles.itemCompact,
        { borderRadius: r.md },
        collapsed && styles.itemCollapsed,
        active || hovered || pressed ? { backgroundColor: c.surfaceAlt } : null,
      ]}
    >
      {icon === undefined ? null : (
        <View accessible={false} style={styles.itemIcon}>
          {typeof icon === 'string' ? (
            // A glyph in a fixed box, not body copy — it keeps the platform face on purpose.
            <Text style={{ color: active ? c.ink : c.muted }}>{icon}</Text>
          ) : (
            icon
          )}
        </View>
      )}
      {collapsed ? null : (
        <Text
          numberOfLines={1}
          style={[
            styles.itemLabel,
            { fontFamily: body },
            { color: active ? c.ink : c.muted },
            compact && styles.itemLabelCompact,
            active && styles.itemActive,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
};

const SidebarSeparator = () => {
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  return (
    <View
      role="separator"
      style={[styles.separator, { height: bw.hairline, backgroundColor: c.line }]}
    />
  );
};

const SidebarFooter = ({
  style,
  children,
  ...props
}: ViewProps & { children?: React.ReactNode }) => (
  <View style={[styles.footer, style]} {...props}>
    {children}
  </View>
);

export const Sidebar = {
  Root: SidebarRoot,
  Head: SidebarHead,
  Logo: SidebarLogo,
  Title: SidebarTitle,
  Toggle: SidebarToggle,
  Nav: SidebarNav,
  Section: SidebarSection,
  Item: SidebarItem,
  Separator: SidebarSeparator,
  Footer: SidebarFooter,
};

const styles = StyleSheet.create({
  root: {
    height: '100%',
    flexDirection: 'column',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  headCollapsed: { flexDirection: 'column', paddingHorizontal: 0 },
  logo: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  // The web mark sets no size or weight of its own; it inherits base, regular.
  logoText: { ...textScale.base },
  title: { ...textScale.base, fontWeight: '600', flexShrink: 1 },
  toggle: {
    marginLeft: 'auto',
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleCollapsed: { marginLeft: 0 },
  toggleGlyph: { ...textScale.sm },
  nav: { flex: 1 },
  section: { paddingVertical: spacing.xs },
  sectionTitle: {
    ...textScale.xs,
    fontWeight: '600',
    letterSpacing: 0.5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  item: {
    // 44dp, the WCAG 2.5.5 target-size floor, matching the web leaf.
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  itemCompact: { minHeight: 28 },
  itemLabelCompact: { ...textScale.ui, fontWeight: '500' },
  itemCollapsed: { justifyContent: 'center' },
  itemIcon: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  itemLabel: { ...textScale.sm, flexShrink: 1 },
  itemActive: { fontWeight: '500' },
  separator: { marginHorizontal: spacing.md, marginVertical: spacing.xs },
  footer: {
    marginTop: 'auto',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
});
