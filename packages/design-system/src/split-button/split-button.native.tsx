// NATIVE LEAF — the web leaf's pill in RN primitives. The menu is the native
// `Dropdown`; the chevron segment is a Pressable wired to its context (the
// stock `Dropdown.Trigger` draws a text label, which a glyph segment is not).
import * as React from 'react';
import { Pressable, StyleSheet, Text, View, type PressableProps } from 'react-native';

import { radii, shadows, spacing } from '@insolvia-ai/tokens';

import { Dropdown, type DropdownRootProps } from '../dropdown/dropdown.native';
import { useDropdownContext } from '../dropdown/dropdown.props';
import { suppressPlatformFocusRing, useNativeFocusRing } from '../lib/native-focus';
import { useNativeHover } from '../lib/native-hover';
import { useNativeBorderWidths, useNativeColors, useNativeDensity } from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
import {
  DEFAULT_MENU_LABEL,
  SplitButtonContext,
  type SplitButtonActionOwnProps,
  type SplitButtonIntent,
  type SplitButtonMenuOwnProps,
  type SplitButtonRootOwnProps,
} from './split-button.props';
import { hugContent } from '../lib/native-hug.native';

export interface SplitButtonRootProps
  extends SplitButtonRootOwnProps, Omit<DropdownRootProps, 'children'> {
  children?: React.ReactNode;
}

const SplitButtonRoot = ({ intent = 'secondary', children, ...menu }: SplitButtonRootProps) => (
  <SplitButtonContext.Provider value={intent}>
    <Dropdown.Root {...menu}>
      <View
        accessible={false}
        role="group"
        // One `shadow-button` lift for the whole pill, as the web leaf draws it.
        style={[styles.group, intent === 'primary' ? styles.lift : null]}
      >
        {children}
      </View>
    </Dropdown.Root>
  </SplitButtonContext.Provider>
);

/** Fill, label colour and height for one segment, resolved at render. */
function useSegment(intent: SplitButtonIntent) {
  const c = useNativeColors();
  const compact = useNativeDensity() === 'compact';
  const { hovered, hoverProps } = useNativeHover();
  const focus = useNativeFocusRing();
  const fill = intent === 'primary' ? c.primary : c.secondary;
  const hover = intent === 'primary' ? c.primaryHover : c.secondaryHover;
  const pressed = intent === 'primary' ? c.primaryActive : c.surfaceAlt;
  return {
    c,
    compact,
    hoverProps,
    focus,
    color: intent === 'primary' ? c.primaryText : c.ink,
    style: (state: { pressed: boolean }) => [
      styles.segment,
      { height: compact ? 28 : 44 },
      { backgroundColor: state.pressed ? pressed : hovered ? hover : fill },
      // The web segments are `outline-none` outside `focus-visible`.
      focus.ringStyle ?? suppressPlatformFocusRing,
    ],
  };
}

export interface SplitButtonActionProps
  extends Omit<PressableProps, 'children'>, SplitButtonActionOwnProps {
  children?: React.ReactNode;
}

const SplitButtonAction = ({
  icon,
  children,
  onFocus,
  onBlur,
  style: _style,
  ...props
}: SplitButtonActionProps) => {
  const intent = React.useContext(SplitButtonContext);
  const seg = useSegment(intent);
  const body = useNativeBodyFamily();
  return (
    <Pressable
      accessibilityRole="button"
      onFocus={(event) => {
        seg.focus.focus();
        onFocus?.(event);
      }}
      onBlur={(event) => {
        seg.focus.blur();
        onBlur?.(event);
      }}
      style={(state) => [
        seg.style(state),
        styles.action,
        {
          paddingLeft: seg.compact ? (icon === undefined ? 12 : 8) : spacing.md,
          paddingRight: seg.compact ? 10 : spacing.md,
        },
      ]}
      {...props}
      {...seg.hoverProps}
    >
      {icon !== undefined && (
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          aria-hidden
          style={styles.icon}
        >
          {typeof icon === 'string' ? (
            <Text style={[styles.iconGlyph, { color: seg.color }]}>{icon}</Text>
          ) : (
            icon
          )}
        </View>
      )}
      <Text
        style={[
          styles.label,
          seg.compact ? textScale.xs : textScale.sm,
          { fontFamily: body },
          { color: seg.color },
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
};

export interface SplitButtonMenuProps extends SplitButtonMenuOwnProps {
  children?: React.ReactNode;
}

const MenuTrigger = ({ label }: { label: string }) => {
  const intent = React.useContext(SplitButtonContext);
  const { open, setOpen, menuId, triggerId } = useDropdownContext('Trigger');
  const seg = useSegment(intent);
  const bw = useNativeBorderWidths();
  const webAria = {
    'aria-haspopup': 'menu',
    ...(open ? { 'aria-controls': menuId } : {}),
  } as object;
  return (
    <Pressable
      nativeID={triggerId}
      accessibilityRole="button"
      accessibilityLabel={label}
      // Both spellings, as Dropdown.Trigger documents.
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      {...webAria}
      onFocus={seg.focus.focus}
      onBlur={seg.focus.blur}
      onPress={() => setOpen(!open)}
      style={(state) => [
        seg.style(state),
        styles.chevron,
        { width: seg.compact ? 28 : 44, borderLeftWidth: bw.hairline, borderLeftColor: seg.c.line },
      ]}
      {...seg.hoverProps}
    >
      {/* A glyph in a fixed box — the body family carve-out. */}
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        aria-hidden
        style={styles.icon}
      >
        {/* Drawn, not a text glyph: "⌄" sits on the baseline, below centre. */}
        <View style={[styles.chevronGlyph, { borderColor: seg.color }]} />
      </View>
    </Pressable>
  );
};

const SplitButtonMenu = ({ label = DEFAULT_MENU_LABEL, children }: SplitButtonMenuProps) => (
  <>
    <MenuTrigger label={label} />
    <Dropdown.Content>{children}</Dropdown.Content>
  </>
);

export const SplitButton = {
  Root: SplitButtonRoot,
  Action: SplitButtonAction,
  Menu: SplitButtonMenu,
};

// Hug the pill, as the web leaf's `inline-flex` does, without `alignSelf` under
// react-native-web — that also overrode a row parent's `alignItems`. A device
// has no `fit-content` (hence the cast) and keeps `alignSelf`. See
// button.native.tsx.
const styles = StyleSheet.create({
  group: { flexDirection: 'row', ...hugContent },
  lift: { borderRadius: radii.pill, boxShadow: shadows.button },
  segment: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  action: {
    gap: 6,
    borderTopLeftRadius: radii.pill,
    borderBottomLeftRadius: radii.pill,
  },
  chevron: { borderTopRightRadius: radii.pill, borderBottomRightRadius: radii.pill },
  icon: { width: 14, height: 14, alignItems: 'center', justifyContent: 'center' },
  iconGlyph: { fontSize: 12, lineHeight: 14 },
  chevronGlyph: {
    width: 6,
    height: 6,
    marginTop: -3,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    transform: [{ rotate: '45deg' }],
  },
  label: { fontWeight: '500' },
});
