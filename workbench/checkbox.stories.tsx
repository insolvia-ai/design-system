import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';
import { Text, View } from 'react-native';

import { Checkbox as CheckboxWeb } from '@design-system/checkbox/checkbox.web.tsx';
import { Checkbox as CheckboxNative } from '@design-system/checkbox/checkbox.native.tsx';
import { RadioGroup as RadioGroupWeb } from '@design-system/radio-group/radio-group.web.tsx';
import { RadioGroup as RadioGroupNative } from '@design-system/radio-group/radio-group.native.tsx';
import { Switch as SwitchWeb } from '@design-system/switch/switch.web.tsx';
import { Switch as SwitchNative } from '@design-system/switch/switch.native.tsx';

import { LeafPair, pair } from './leaf-pair.tsx';
import { typeScale } from '@tokens/tokens.ts';

import { InkText, MutedText } from './ink-text.tsx';

/**
 * `Checkbox` is a parts object (`Root`/`Indicator`), not a single component —
 * so unlike Button/Toggle there is no meta `component` for the docs-page
 * props table, and react-docgen has nothing useful to say about a namespace
 * object. Args cover the standalone checked/indeterminate/disabled surface
 * plus the `label` this story renders beside it (see the accessible-name
 * note on `States` below for why every checkbox here carries one).
 * `defaultChecked` gets no control — it seeds UNCONTROLLED state, so
 * twiddling it after mount would change nothing and a control that does
 * nothing teaches the wrong lesson about the prop (the same gap
 * select.stories.tsx's `defaultValue` note documents).
 */
type CheckboxArgs = {
  label: string;
  defaultChecked: boolean;
  indeterminate: boolean;
  disabled: boolean;
  onCheckedChange: (checked: boolean) => void;
};

const meta = {
  title: 'Forms/Checkbox',
  parameters: { layout: 'fullscreen' },
  args: {
    label: 'Flown in combat before',
    defaultChecked: false,
    indeterminate: false,
    disabled: false,
    onCheckedChange: fn(),
  },
  argTypes: {
    defaultChecked: { control: false },
  },
  render: (args) => (
    <LeafPair
      web={
        <LabelledWeb
          label={args.label}
          defaultChecked={args.defaultChecked}
          indeterminate={args.indeterminate}
          disabled={args.disabled}
          onCheckedChange={args.onCheckedChange}
        />
      }
      native={
        <LabelledNative
          label={args.label}
          defaultChecked={args.defaultChecked}
          indeterminate={args.indeterminate}
          disabled={args.disabled}
          onCheckedChange={args.onCheckedChange}
        />
      }
    />
  ),
} satisfies Meta<CheckboxArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The default pairing, live in both panes. The play starts checked (so the
 * sequence ends there too — a checked box is the more interesting state for
 * the axe pass that follows), unchecks on the first click, and re-checks on
 * the second, asserting `aria-checked` and the shared `onCheckedChange` arg
 * at every step.
 */
export const Basic: Story = {
  args: { defaultChecked: true },
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);

    await step('web leaf: click unchecks, click again re-checks', async () => {
      const box = web.getByRole('checkbox', { name: args.label });
      await expect(box).toHaveAttribute('aria-checked', 'true');
      await userEvent.click(box);
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'false'));
      await expect(args.onCheckedChange).toHaveBeenCalledTimes(1);
      await expect(args.onCheckedChange).toHaveBeenLastCalledWith(false);
      await userEvent.click(box);
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'true'));
      await expect(args.onCheckedChange).toHaveBeenCalledTimes(2);
      await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true);
    });

    await step('native leaf: same checked contract, same handler', async () => {
      const box = native.getByRole('checkbox', { name: args.label });
      await expect(box).toHaveAttribute('aria-checked', 'true');
      await userEvent.click(box);
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'false'));
      await expect(args.onCheckedChange).toHaveBeenCalledTimes(3);
      await expect(args.onCheckedChange).toHaveBeenLastCalledWith(false);
      await userEvent.click(box);
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'true'));
      await expect(args.onCheckedChange).toHaveBeenCalledTimes(4);
      await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true);
    });
  },
};

/**
 * Permanent regression story for 0.24.4: **Space toggles the native leaf in a
 * browser.** react-native-web presses a `Pressable` on Space only for
 * `role="button"`/`"menuitem"`, so before the fix this pane's checkbox took
 * Enter and ignored Space — the one key the WAI-ARIA checkbox pattern
 * requires. The web leaf is a real `<button>` and always had it. Each box is
 * focused first (a click does not focus an RNW `Pressable`), pressed twice,
 * and left checked for the axe pass.
 */
export const KeyboardSpace: Story = {
  args: { label: 'Renew automatically' },
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);

    await step('web leaf: Space toggles', async () => {
      const box = web.getByRole('checkbox', { name: args.label });
      box.focus();
      await userEvent.keyboard(' ');
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'true'));
      await userEvent.keyboard(' ');
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'false'));
      await userEvent.keyboard(' ');
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'true'));
      await expect(args.onCheckedChange).toHaveBeenCalledTimes(3);
    });

    await step('native leaf: Space toggles too, once per press', async () => {
      const box = native.getByRole('checkbox', { name: args.label });
      box.focus();
      await userEvent.keyboard(' ');
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'true'));
      await userEvent.keyboard(' ');
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'false'));
      await userEvent.keyboard(' ');
      await waitFor(() => expect(box).toHaveAttribute('aria-checked', 'true'));
      await expect(args.onCheckedChange).toHaveBeenCalledTimes(6);
    });
  },
};

/**
 * `Checkbox.Root` renders only a glyph — no text of its own — so it fails
 * `aria-toggle-field-name` (serious, WCAG 1.1.1) without a name, and
 * `Checkbox` does not read `FieldContext`, so wrapping it in a `Field` would
 * not fix that here. The honest label, matching `checkbox.test.tsx`:
 * `aria-label` (web) / `accessibilityLabel` (native) on the Root, with the
 * SAME string rendered as visible text beside it, so the accessible name and
 * the visible label agree (WCAG 2.5.3). Every checkbox story below follows
 * this idiom.
 */
export const States: Story = {
  render: () => (
    <LeafPair
      web={
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          <LabelledWeb label="Flown in combat before" />
          <LabelledWeb label="Has a co-pilot" defaultChecked />
          <LabelledWeb label="Select all listed systems" indeterminate />
        </div>
      }
      native={
        <View style={{ flexDirection: 'row', gap: 24, flexWrap: 'wrap' }}>
          <LabelledNative label="Flown in combat before" />
          <LabelledNative label="Has a co-pilot" defaultChecked />
          <LabelledNative label="Select all listed systems" indeterminate />
        </View>
      }
    />
  ),
};

/**
 * Disabled is asserted, not clicked: the web Root is a real disabled
 * `<button>` (jest-dom's `toBeDisabled`), the native Root can only speak
 * ARIA through react-native-web (`aria-disabled`).
 */
export const Disabled: Story = {
  render: () => (
    <LeafPair
      web={<LabelledWeb label="Docking fee waived" disabled defaultChecked />}
      native={<LabelledNative label="Docking fee waived" disabled defaultChecked />}
    />
  ),
  play: async ({ canvasElement }) => {
    const { web, native } = pair(canvasElement);
    await expect(web.getByRole('checkbox', { name: 'Docking fee waived' })).toBeDisabled();
    await expect(native.getByRole('checkbox', { name: 'Docking fee waived' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};

function LabelledWeb({
  label,
  ...props
}: { label: string } & Partial<React.ComponentProps<typeof CheckboxWeb.Root>>) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <CheckboxWeb.Root aria-label={label} {...props}>
        {/* Empty: since 0.24.4 the Indicator draws its own check / bar. */}
        <CheckboxWeb.Indicator />
      </CheckboxWeb.Root>
      {/* text-sm, the compact body size, on both panes; dimmed with the control. */}
      <span className={props.disabled ? 'text-sm text-muted' : 'text-sm'}>{label}</span>
    </div>
  );
}

function LabelledNative({
  label,
  ...props
}: { label: string } & Partial<React.ComponentProps<typeof CheckboxNative.Root>>) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <CheckboxNative.Root accessibilityLabel={label} {...props}>
        <CheckboxNative.Indicator />
      </CheckboxNative.Root>
      {props.disabled ? (
        <MutedText style={typeScale.sm}>{label}</MutedText>
      ) : (
        <InkText style={typeScale.sm}>{label}</InkText>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Unchecked controls on the two surfaces they sit on most.
//
// An unchecked Checkbox or Radio is drawn by its outline alone, and an off
// Switch by its track, so that edge is the only thing that says "a control is
// here" — WCAG 1.4.11 wants it at 3:1 against what surrounds it. axe does not
// score non-text contrast, so the play measures it: the outline (or track)
// colour against its panel, per leaf, per surface, in whichever scheme this
// run renders (the a11y gate runs both).
// ---------------------------------------------------------------------------

const SURFACES = [
  { id: 'bg', label: 'Page', color: 'var(--color-bg)' },
  { id: 'raised', label: 'Panel', color: 'var(--color-raised)' },
] as const;
const CHOICES = ['Low', 'Medium', 'High'];

function UncheckedWeb() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {SURFACES.map((surface) => (
        <div
          key={surface.id}
          data-testid={`surface-${surface.id}`}
          style={{ background: surface.color, padding: 16, borderRadius: 8 }}
          className="flex flex-col gap-3 text-sm text-ink"
        >
          <div className="flex items-center gap-2">
            <CheckboxWeb.Root aria-label={`Notify me (${surface.label})`}>
              <CheckboxWeb.Indicator />
            </CheckboxWeb.Root>
            <span>Notify me ({surface.label})</span>
          </div>
          <RadioGroupWeb.Root
            aria-label={`Priority (${surface.label})`}
            className="flex flex-row gap-4"
          >
            {CHOICES.map((choice) => (
              <div key={choice} className="flex items-center gap-2">
                <RadioGroupWeb.Item aria-label={choice} value={choice}>
                  <RadioGroupWeb.Indicator />
                </RadioGroupWeb.Item>
                <span>{choice}</span>
              </div>
            ))}
          </RadioGroupWeb.Root>
          <div className="flex items-center gap-2">
            <SwitchWeb.Root aria-label={`Auto-assign (${surface.label})`}>
              <SwitchWeb.Thumb />
            </SwitchWeb.Root>
            <span>Auto-assign ({surface.label})</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function UncheckedNative() {
  return (
    <View style={{ gap: 12 }}>
      {SURFACES.map((surface) => (
        <View
          key={surface.id}
          testID={`surface-${surface.id}`}
          style={{ backgroundColor: surface.color, padding: 16, borderRadius: 8, gap: 12 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <CheckboxNative.Root accessibilityLabel={`Notify me (${surface.label})`}>
              <CheckboxNative.Indicator />
            </CheckboxNative.Root>
            <InkText>Notify me ({surface.label})</InkText>
          </View>
          <RadioGroupNative.Root
            accessibilityLabel={`Priority (${surface.label})`}
            style={{ flexDirection: 'row', gap: 16 }}
          >
            {CHOICES.map((choice) => (
              <View key={choice} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <RadioGroupNative.Item accessibilityLabel={choice} value={choice}>
                  <RadioGroupNative.Indicator />
                </RadioGroupNative.Item>
                <InkText>{choice}</InkText>
              </View>
            ))}
          </RadioGroupNative.Root>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <SwitchNative.Root accessibilityLabel={`Auto-assign (${surface.label})`}>
              <SwitchNative.Thumb />
            </SwitchNative.Root>
            <InkText>Auto-assign ({surface.label})</InkText>
          </View>
        </View>
      ))}
    </View>
  );
}

/** WCAG relative-luminance contrast of two computed `rgb()` colours. */
function contrast(a: string, b: string) {
  const lum = (css: string) => {
    const [r = 0, g = 0, bl = 0] = (css.match(/[\d.]+/g) ?? []).map(Number);
    const lin = (v: number) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(bl);
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export const UncheckedOnSurfaces: Story = {
  render: () => (
    <LeafPair
      note="Unchecked controls on the page and on a raised panel: the outline or track alone must read, at 3:1."
      web={<UncheckedWeb />}
      native={<UncheckedNative />}
    />
  ),
  play: async ({ canvasElement, step }) => {
    const leaves = pair(canvasElement);
    for (const [leaf, scope] of Object.entries(leaves)) {
      for (const surface of SURFACES) {
        await step(`${leaf} leaf on ${surface.id}: every edge is at least 3:1`, async () => {
          const panel = scope.getByTestId(`surface-${surface.id}`);
          const ground = getComputedStyle(panel).backgroundColor;
          const panelScope = within(panel);
          const edges = [panelScope.getByRole('checkbox'), ...panelScope.getAllByRole('radio')].map(
            (el) => getComputedStyle(el).borderTopColor,
          );
          edges.push(getComputedStyle(panelScope.getByRole('switch')).backgroundColor);
          for (const edge of edges) {
            await expect(contrast(edge, ground)).toBeGreaterThanOrEqual(3);
          }
        });
      }
    }
  },
};
