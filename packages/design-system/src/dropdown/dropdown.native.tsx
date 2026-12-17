// NATIVE LEAF — RN primitives over @insolvia-ai/tokens.
//
// The menu is inline and absolutely positioned under the trigger, as Select's
// list is, and it is driven by press rather than by focus: React Native has no
// roving tabindex to rove, and a touch screen has no arrow keys to rove with.
// The web leaf's whole keyboard walk therefore has no counterpart here — which
// is why dropdown.props.ts deliberately keeps the grammar OUT of the shared
// module rather than sharing a machine only one leaf could ever run.
//
// Dismissal is the same limitation Popover's native leaf documents: without a
// Modal there is no press-anywhere to listen for, so the menu closes by
// choosing an item or pressing the trigger again.
//
// SUB-MENUS EXPAND IN PLACE rather than flying out to the right as the web
// leaf's do. A flyout needs room beside the menu, and a phone has none: the
// menu already sits at the edge of a screen a few hundred points wide. So the
// sub trigger is a row that, when pressed, unfolds its rows directly beneath
// it, indented — a disclosure, in the shape a touch user already knows. The
// roles are the web leaf's exactly: a `menuitem` with `aria-haspopup="menu"`
// and `aria-expanded`, and a second `menu` labelled by it.
import * as React from 'react';
import { Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { spacing } from '@insolvia-ai/tokens';

import {
  useNativeBorderWidths,
  useNativeColors,
  useNativeDensity,
  useNativeRadii,
} from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
import {
  DropdownContext,
  DropdownSubContext,
  useDropdownContext,
  useDropdownState,
  useDropdownSubContext,
  useDropdownSubState,
  type DropdownItemOwnProps,
  type DropdownRootOwnProps,
  type DropdownSubOwnProps,
} from './dropdown.props';

export interface DropdownRootProps extends DropdownRootOwnProps {
  children?: React.ReactNode;
}

const DropdownRoot = ({ open, defaultOpen, onOpenChange, children }: DropdownRootProps) => {
  const ctx = useDropdownState(open, defaultOpen, onOpenChange);
  return (
    <DropdownContext.Provider value={ctx}>
      <View style={[styles.root, ctx.open && styles.rootOpen]}>{children}</View>
    </DropdownContext.Provider>
  );
};

export interface DropdownTriggerProps {
  children?: React.ReactNode;
}

const DropdownTrigger = ({ children }: DropdownTriggerProps) => {
  const { open, setOpen, menuId, triggerId } = useDropdownContext('Trigger');
  const c = useNativeColors();
  const body = useNativeBodyFamily();

  const webAria = {
    'aria-haspopup': 'menu',
    ...(open ? { 'aria-controls': menuId } : {}),
  } as object;

  return (
    <Pressable
      nativeID={triggerId}
      accessibilityRole="button"
      // Both spellings — accordion.native.tsx has the reasoning: a device
      // reads the nested state, react-native-web only the flat prop.
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      {...webAria}
      onPress={() => setOpen(!open)}
      style={styles.trigger}
    >
      <Text style={[styles.triggerLabel, { fontFamily: body }, { color: c.ink }]}>{children}</Text>
    </Pressable>
  );
};

export interface DropdownContentProps extends ViewProps {
  children?: React.ReactNode;
}

const DropdownContent = ({ style, children, ...props }: DropdownContentProps) => {
  const { open, menuId, triggerId } = useDropdownContext('Content');
  const c = useNativeColors();
  const r = useNativeRadii();
  const bw = useNativeBorderWidths();
  const compact = useNativeDensity() === 'compact';
  if (!open) return null;

  // RN's `Role` union carries 'menu' and 'menuitem'; `aria-labelledby` on a
  // View does not exist in its types, and react-native-web forwards it to the
  // DOM regardless — the same containment shape as Select's native leaf.
  const webAria = { 'aria-labelledby': triggerId } as object;

  return (
    <View
      nativeID={menuId}
      role="menu"
      {...webAria}
      style={[
        styles.content,
        compact && styles.contentCompact,
        { borderRadius: compact ? r.lg : r.md, borderWidth: bw.hairline },
        { borderColor: c.popoverLine, backgroundColor: c.popover },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
};

export interface DropdownItemProps extends DropdownItemOwnProps {
  children?: React.ReactNode;
}

/**
 * The row surface every item shares: a highlight on hover (a pointer, or
 * react-native-web in a browser) as well as on press, and the compact
 * density's 32dp inset row with its own rounded highlight — the web leaf's
 * `compact:` classes.
 */
function useItemSurface(disabled: boolean) {
  const c = useNativeColors();
  const r = useNativeRadii();
  const compact = useNativeDensity() === 'compact';
  const [hovered, setHovered] = React.useState(false);
  return {
    compact,
    hoverProps: { onHoverIn: () => setHovered(true), onHoverOut: () => setHovered(false) },
    style: ({ pressed }: { pressed: boolean }) => [
      styles.item,
      compact && [styles.itemCompact, { borderRadius: r.md }],
      (pressed || hovered) && !disabled ? { backgroundColor: c.popoverHover } : null,
    ],
  };
}

const DropdownItem = ({ disabled = false, onSelect, shortcut, children }: DropdownItemProps) => {
  const { setOpen } = useDropdownContext('Item');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const surface = useItemSurface(disabled);
  return (
    <Pressable
      role="menuitem"
      // Matches the web leaf: `aria-disabled` rather than removal, so the item
      // stays discoverable, with the press guard making it inert.
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => {
        if (disabled) return;
        onSelect?.();
        setOpen(false);
      }}
      {...surface.hoverProps}
      style={surface.style}
    >
      <Text
        style={[
          styles.itemLabel,
          surface.compact && styles.itemLabelCompact,
          { fontFamily: body },
          { color: disabled ? c.muted : c.ink },
        ]}
      >
        {children}
      </Text>
      {shortcut !== undefined && (
        <Text aria-hidden style={[styles.shortcut, { fontFamily: body }, { color: c.muted }]}>
          {shortcut}
        </Text>
      )}
    </Pressable>
  );
};

/**
 * A section heading. Hidden from assistive tech for the same reason the web
 * leaf hides it: `role="menu"` wants menu items, groups and separators as its
 * children, and a labelled stray would be an `aria-required-children` failure.
 */
const DropdownLabel = ({ children }: { children?: React.ReactNode }) => {
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  return (
    <View accessible={false} style={styles.label}>
      <Text style={[styles.labelText, { fontFamily: body }, { color: c.muted }]}>{children}</Text>
    </View>
  );
};

const DropdownDivider = () => {
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  return (
    <View
      role="separator"
      style={[styles.divider, { height: bw.hairline, backgroundColor: c.popoverLine }]}
    />
  );
};

// ---------------------------------------------------------------------------
// Sub-menus.

export interface DropdownSubProps extends DropdownSubOwnProps {
  children?: React.ReactNode;
}

const DropdownSub = ({ open, defaultOpen, onOpenChange, children }: DropdownSubProps) => {
  const ctx = useDropdownSubState(open, defaultOpen, onOpenChange);
  return (
    <DropdownSubContext.Provider value={ctx}>
      {/* `accessible={false}`, the same hiding Label uses: a `menu` may own
          items, groups, separators and menus, and this wrapper is none. */}
      <View accessible={false}>{children}</View>
    </DropdownSubContext.Provider>
  );
};

export interface DropdownSubTriggerProps {
  children?: React.ReactNode;
}

const DropdownSubTrigger = ({ children }: DropdownSubTriggerProps) => {
  const { open, setOpen, subMenuId, subTriggerId } = useDropdownSubContext('SubTrigger');
  const c = useNativeColors();
  const body = useNativeBodyFamily();
  const surface = useItemSurface(false);

  const webAria = {
    'aria-haspopup': 'menu',
    ...(open ? { 'aria-controls': subMenuId } : {}),
  } as object;

  return (
    <Pressable
      nativeID={subTriggerId}
      role="menuitem"
      // Both spellings, as accordion.native.tsx explains: react-native-web
      // reads the flat prop and ignores the nested state's `expanded`, and
      // a device reads the nested state.
      accessibilityState={{ expanded: open }}
      aria-expanded={open}
      {...webAria}
      onPress={() => setOpen(!open)}
      {...surface.hoverProps}
      style={(state) => [surface.style(state), styles.subTrigger]}
    >
      <Text
        style={[
          styles.itemLabel,
          surface.compact && styles.itemLabelCompact,
          { fontFamily: body },
          { color: c.ink },
        ]}
      >
        {children}
      </Text>
      {/* A glyph in a fixed box — the body family carve-out. Points down when
          the rows are unfolded beneath, which is where they go here; the web
          leaf's points right, to where its flyout goes. */}
      <Text aria-hidden style={[styles.subGlyph, { color: c.muted }]}>
        {open ? '⌄' : '›'}
      </Text>
    </Pressable>
  );
};

export interface DropdownSubContentProps extends ViewProps {
  children?: React.ReactNode;
}

const DropdownSubContent = ({ style, children, ...props }: DropdownSubContentProps) => {
  const { open, subMenuId, subTriggerId } = useDropdownSubContext('SubContent');
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  if (!open) return null;

  const webAria = { 'aria-labelledby': subTriggerId } as object;

  return (
    <View
      nativeID={subMenuId}
      role="menu"
      {...webAria}
      style={[
        styles.subContent,
        { borderLeftWidth: bw.hairline, borderColor: c.popoverLine },
        style,
      ]}
      {...props}
    >
      {children}
    </View>
  );
};

export const Dropdown = {
  Root: DropdownRoot,
  Trigger: DropdownTrigger,
  Content: DropdownContent,
  Item: DropdownItem,
  Label: DropdownLabel,
  Divider: DropdownDivider,
  Sub: DropdownSub,
  SubTrigger: DropdownSubTrigger,
  SubContent: DropdownSubContent,
};

const styles = StyleSheet.create({
  root: { position: 'relative', alignSelf: 'flex-start' },
  rootOpen: { zIndex: 20 },
  trigger: { alignSelf: 'flex-start' },
  triggerLabel: { ...textScale.base, fontWeight: '500' },
  content: {
    position: 'absolute',
    top: '100%',
    left: 0,
    marginTop: spacing.xs,
    zIndex: 20,
    minWidth: 192,
    paddingVertical: spacing.xs,
  },
  contentCompact: { padding: spacing.xs },
  item: {
    // Matches the web leaf's `min-h-[44px]` — the WCAG 2.5.5 target-size floor
    // Select's option rows already hold.
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  // Compact density: 32dp rows, above the 24px WCAG 2.5.8 floor.
  itemCompact: { minHeight: 32, paddingVertical: 0 },
  itemLabel: { ...textScale.sm, flexShrink: 1 },
  itemLabelCompact: { fontSize: 13, lineHeight: 18 },
  shortcut: {
    marginLeft: 'auto',
    paddingLeft: spacing.md,
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '500',
  },
  label: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  labelText: { ...textScale.xs, fontWeight: '600' },
  divider: { marginVertical: spacing.xs },
  subTrigger: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  subGlyph: { ...textScale.sm, marginLeft: spacing.sm },
  // Unfolded beneath the trigger and set in from the left by a rule, so the
  // rows read as belonging to the trigger above rather than to the menu.
  subContent: { marginLeft: spacing.sm },
});
