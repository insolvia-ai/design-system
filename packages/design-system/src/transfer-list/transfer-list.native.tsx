// NATIVE LEAF — React Native primitives over the shared state
// (transfer-list.props). RN has no `<fieldset>`/`<legend>`/real checkbox
// input, so the a11y surface is rebuilt from primitives: a `Text
// accessibilityRole="header"` per column (the web leaf's `<legend>`), and each
// row a `Pressable accessibilityRole="checkbox"` drawing the same 20px
// box-plus-glyph Checkbox already draws — see checkbox.native.tsx, whose
// comment explains why `aria-checked` has to be set directly rather than left
// to `accessibilityState`: this version of react-native-web does not derive
// one from the other.
//
// Split into `Column`/`Row`/`MoveButton` subcomponents, not inlined in a
// `.map`, because each needs its OWN `useNativeFocusRing()` — one ring per
// Pressable, not one shared across every row — and a hook can only be called
// from a component, never from inside a callback passed to `.map`.
import { Pressable, ScrollView, StyleSheet, Text, View, type ViewProps } from 'react-native';

import { radii, spacing } from '@insolvia-ai/tokens';

import { useNativeFocusRing } from '../lib/native-focus';
import { useNativeHover } from '../lib/native-hover';
import {
  useNativeBorderWidths,
  useNativeColors,
  useNativeDensity,
  useNativeRadii,
} from '../lib/native-theme';
import { textScale, useNativeBodyFamily } from '../lib/native-typography';
import {
  resolveLabels,
  useTransferListState,
  type TransferListOption,
  type TransferListOwnProps,
} from './transfer-list.props';
import { Icon } from '../lib/icon/icon.native';
import type { IconName } from '../lib/icon/icon-paths';
import { INDICATOR_ICON_SIZE, INDICATOR_ICON_STROKE } from '../checkbox/checkbox.props';

export interface TransferListProps extends Omit<ViewProps, 'children'>, TransferListOwnProps {
  /** Names the whole widget for a screen reader. Defaults to "Transfer list". */
  'aria-label'?: string;
}

export const TransferList = ({
  options,
  value,
  defaultValue,
  onValueChange,
  labels: labelsProp,
  showMoveAll = true,
  disabled = false,
  orientation = 'horizontal',
  style,
  'aria-label': ariaLabel,
  ...props
}: TransferListProps) => {
  const labels = resolveLabels(labelsProp);
  const state = useTransferListState(options, value, defaultValue, onValueChange);
  const vertical = orientation === 'vertical';

  return (
    <View
      role="group"
      aria-label={ariaLabel ?? 'Transfer list'}
      style={[
        styles.root,
        {
          flexDirection: vertical ? 'column' : 'row',
          alignItems: vertical ? 'stretch' : 'flex-start',
        },
        style,
      ]}
      {...props}
    >
      <Column
        label={labels.available}
        options={state.left}
        checked={state.checkedLeft}
        onToggle={state.toggleLeft}
        disabled={disabled}
      />

      <View style={[styles.buttons, { flexDirection: vertical ? 'row' : 'column' }]}>
        <MoveButton
          label={labels.moveRight}
          icon="chevron-right"
          disabled={disabled || !state.canMoveSelectedRight}
          onPress={state.moveSelectedRight}
        />
        <MoveButton
          label={labels.moveLeft}
          icon="chevron-left"
          disabled={disabled || !state.canMoveSelectedLeft}
          onPress={state.moveSelectedLeft}
        />
        {showMoveAll && (
          <MoveButton
            label={labels.moveAllRight}
            icon="chevrons-right"
            disabled={disabled || !state.canMoveAllRight}
            onPress={state.moveAllRight}
          />
        )}
        {showMoveAll && (
          <MoveButton
            label={labels.moveAllLeft}
            icon="chevrons-left"
            disabled={disabled || !state.canMoveAllLeft}
            onPress={state.moveAllLeft}
          />
        )}
      </View>

      <Column
        label={labels.chosen}
        options={state.right}
        checked={state.checkedRight}
        onToggle={state.toggleRight}
        disabled={disabled}
      />
    </View>
  );
};

function Column({
  label,
  options,
  checked,
  onToggle,
  disabled,
}: {
  label: string;
  options: readonly TransferListOption[];
  checked: ReadonlySet<string>;
  onToggle: (value: string) => void;
  disabled: boolean;
}) {
  const c = useNativeColors();
  const r = useNativeRadii();
  const bw = useNativeBorderWidths();
  // The column heading is a legend, not a display heading — body family,
  // the same call Table's header cells make.
  const body = useNativeBodyFamily();
  const checkedCount = options.reduce((n, option) => n + (checked.has(option.value) ? 1 : 0), 0);

  const heading = `${label} (${checkedCount} selected / ${options.length})`;

  return (
    // `role="group"` + `aria-label` is this leaf's `<fieldset>`/`<legend>`:
    // the same pairing the web leaf gets from real form semantics, rebuilt
    // from primitives because RN has neither. The heading Text stays
    // visible AND carries `accessibilityRole="header"` for its own landmark
    // value — the two together are what a sighted AND a screen-reader user
    // each need, at the cost of the name being announced once for the group
    // and once more as its first line of content.
    <View role="group" aria-label={heading} style={styles.column}>
      <Text
        accessibilityRole="header"
        style={[styles.header, textScale.sm, { fontFamily: body, color: c.ink }]}
      >
        {heading}
      </Text>
      <ScrollView
        style={[
          styles.scroll,
          {
            borderRadius: r.md,
            borderWidth: bw.hairline,
            borderColor: c.line,
            backgroundColor: c.card,
          },
        ]}
      >
        {options.map((option) => (
          <Row
            key={option.value}
            option={option}
            checked={checked.has(option.value)}
            disabled={disabled}
            onToggle={onToggle}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function Row({
  option,
  checked,
  disabled,
  onToggle,
}: {
  option: TransferListOption;
  checked: boolean;
  disabled: boolean;
  onToggle: (value: string) => void;
}) {
  const c = useNativeColors();
  const r = useNativeRadii();
  const focus = useNativeFocusRing();
  const body = useNativeBodyFamily();
  const compact = useNativeDensity() === 'compact';
  const { hovered, hoverProps } = useNativeHover();
  const rowDisabled = disabled || (option.disabled ?? false);

  return (
    <Pressable
      accessibilityRole="checkbox"
      // The row is ~28dp tall (4 + 20 + 4); 8 above and below makes 44.
      hitSlop={{ top: 8, bottom: 8 }}
      // Explicit, not left to "name from content": unlike `button` or
      // `option`, ARIA's `checkbox` role does not derive its name from
      // descendant text, so a Pressable with only a nested Text label — no
      // `<label for>` exists here to do it either — would announce as
      // unnamed on a real screen reader even though this package's tests
      // might still find it by content.
      accessibilityLabel={option.label}
      accessibilityState={{ checked, disabled: rowDisabled }}
      aria-checked={checked}
      disabled={rowDisabled}
      onPress={() => onToggle(option.value)}
      onFocus={() => focus.focus()}
      onBlur={() => focus.blur()}
      {...hoverProps}
      style={({ pressed }) => [
        styles.row,
        compact ? styles.rowCompact : null,
        { opacity: rowDisabled ? 0.5 : 1 },
        hovered ? { backgroundColor: c.surfaceAlt } : null,
        pressed ? { backgroundColor: c.line } : null,
        focus.ringStyle,
      ]}
    >
      <View
        // Named so a test can assert the glyph box's own colour — the
        // Pressable it sits inside stays transparent, unlike Checkbox's root,
        // which IS the coloured box. See transfer-list.native.test.tsx's
        // dark-mode check.
        testID={`transfer-list-box-${option.value}`}
        accessible={false}
        style={[
          // Checkbox's own box: 20dp (16 compact), `xs` corner, 1dp controlLine outline.
          styles.box,
          compact ? styles.boxCompact : null,
          { borderRadius: r.xs, borderWidth: 1 },
          {
            borderColor: checked ? c.primary : c.controlLine,
            backgroundColor: checked ? c.primary : c.card,
          },
        ]}
      >
        {/* See checkbox.native.tsx's Indicator comment: colour does not
            inherit through a View, so the tick is handed it directly. */}
        {checked ? (
          <Icon
            name="check"
            size={INDICATOR_ICON_SIZE}
            strokeWidth={INDICATOR_ICON_STROKE}
            color={c.primaryText}
          />
        ) : null}
      </View>
      <Text
        accessible={false}
        numberOfLines={1}
        style={[
          styles.label,
          compact ? textScale.ui : textScale.sm,
          compact ? { fontWeight: '500' } : null,
          { fontFamily: body },
          // Ink, as on web: the row's 0.5 opacity is the disabled cue, and muted on top read twice as faint.
          { color: c.ink },
        ]}
      >
        {option.label}
      </Text>
    </Pressable>
  );
}

function MoveButton({
  label,
  icon,
  disabled,
  onPress,
}: {
  label: string;
  icon: IconName;
  disabled: boolean;
  onPress: () => void;
}) {
  const c = useNativeColors();
  const bw = useNativeBorderWidths();
  const compact = useNativeDensity() === 'compact';
  const focus = useNativeFocusRing(disabled);
  const { hovered, hoverProps } = useNativeHover();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      // 32dp tall, and at least as wide; 6 a side makes 44.
      hitSlop={6}
      disabled={disabled}
      onPress={onPress}
      onFocus={() => focus.focus()}
      onBlur={() => focus.blur()}
      {...hoverProps}
      // The web leaf's `buttonClass({ intent: 'secondary', size: 'sm' })`: a
      // 32 (28 compact) pill on `secondary`, hairline transparent border.
      style={({ pressed }) => [
        styles.moveButton,
        compact ? styles.moveButtonCompact : null,
        {
          borderWidth: bw.hairline,
          backgroundColor:
            pressed && !disabled
              ? c.surfaceAlt
              : hovered && !disabled
                ? c.secondaryHover
                : c.secondary,
          opacity: disabled ? 0.5 : 1,
        },
        focus.ringStyle,
      ]}
    >
      {/* Decorative — the Pressable above already carries the accessible name. */}
      <Icon name={icon} color={c.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  column: { flex: 1, minWidth: 0 },
  header: { paddingHorizontal: spacing.xs, paddingBottom: spacing.xs, fontWeight: '500' },
  scroll: { maxHeight: 256 },
  // Centred along the row when vertical, as the web leaf's `justify-center`.
  buttons: { gap: spacing.sm, justifyContent: 'center' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  rowCompact: { minHeight: 36, paddingVertical: 0 },
  box: { height: 20, width: 20, alignItems: 'center', justifyContent: 'center' },
  boxCompact: { height: 16, width: 16 },
  label: { flexShrink: 1 },
  moveButton: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moveButtonCompact: { height: 28, paddingHorizontal: 10 },
});
