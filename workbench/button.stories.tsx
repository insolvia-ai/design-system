import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn, userEvent } from 'storybook/test';
import { View } from 'react-native';

import { Button as ButtonWeb } from '@design-system/button/button.web.tsx';
import { Button as ButtonNative } from '@design-system/button/button.native.tsx';
import type { ButtonIntent, ButtonSize } from '@design-system/button/button.props.ts';

import { ThemeProvider } from '@design-system/lib/theme';
import { LeafPair, pair } from './leaf-pair.tsx';

// The four intents that EXIST — `danger` joined them once tokens 0.5.0 shipped
// a measured `danger-text`; button.props.ts has the rows.
//
// This list said `danger` ONCE BEFORE, in 0.8.3, when the intent did not exist:
// `intentStyles['danger']` was `undefined`, `cn()` dropped it, and the button
// rendered with no intent classes at all while the workbench labelled it
// "danger". Nothing was going to catch that — stories sat outside every
// tsconfig program back then. `satisfies` ties the list to `ButtonIntent` now,
// so this line being right is a compile-time fact rather than a hopeful one.
const INTENTS = [
  'primary',
  'secondary',
  'ghost',
  'danger',
] as const satisfies readonly ButtonIntent[];
const SIZES = ['sm', 'md', 'lg'] as const satisfies readonly ButtonSize[];

/**
 * Args are typed against the SHARED props surface (`button.props.ts`), not
 * against either leaf: the leaves disagree on handler names (`onClick` on web,
 * `onPress` on native), so the story owns one bridging arg — `onPress` — and
 * the meta `render` wires it to each leaf's own prop. Threading is explicit,
 * prop by prop, never `{...args}`: that is what lets `typecheck:workbench`
 * check every prop NAME against both leaves, which is the exact class of bug
 * the 0.8.3 note above records.
 */
type ButtonArgs = {
  intent: ButtonIntent;
  size: ButtonSize;
  disabled: boolean;
  wrap: boolean;
  loading: boolean;
  children: string;
  onPress: () => void;
};

const meta = {
  title: 'Forms/Button',
  // The web leaf, for the docs-page props table only (best-effort react-docgen
  // — see the addon-docs note in .storybook/main.ts). Controls never rely on
  // it: they are declared by hand in `argTypes` below.
  component: ButtonWeb,
  parameters: { layout: 'fullscreen' },
  args: {
    intent: 'primary',
    size: 'md',
    disabled: false,
    wrap: false,
    loading: false,
    children: 'Continue',
    onPress: fn(),
  },
  argTypes: {
    intent: { control: 'inline-radio', options: [...INTENTS] },
    size: { control: 'inline-radio', options: [...SIZES] },
  },
  render: (args) => (
    <LeafPair
      web={
        <ButtonWeb
          intent={args.intent}
          size={args.size}
          disabled={args.disabled}
          wrap={args.wrap}
          loading={args.loading}
          onClick={args.onPress}
        >
          {args.children}
        </ButtonWeb>
      }
      native={
        <ButtonNative
          intent={args.intent}
          size={args.size}
          disabled={args.disabled}
          wrap={args.wrap}
          loading={args.loading}
          onPress={args.onPress}
        >
          {args.children}
        </ButtonNative>
      }
    />
  ),
} satisfies Meta<ButtonArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The default pairing, live in both panes. The play proves the wiring, not the
 * styling: one click per leaf, and the shared `onPress` arg must fire for both
 * — a leaf that renders but swallows its handler looks identical until
 * something counts.
 */
export const Basic: Story = {
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);
    await step('web leaf fires the handler', async () => {
      await userEvent.click(web.getByRole('button', { name: args.children }));
      await expect(args.onPress).toHaveBeenCalledTimes(1);
    });
    await step('native leaf fires the same handler', async () => {
      await userEvent.click(native.getByRole('button', { name: args.children }));
      await expect(args.onPress).toHaveBeenCalledTimes(2);
    });
  },
};

export const Intents: Story = {
  render: () => (
    <LeafPair
      web={
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {INTENTS.map((intent) => (
            <ButtonWeb key={intent} intent={intent}>
              {intent}
            </ButtonWeb>
          ))}
        </div>
      }
      native={
        <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap' }}>
          {INTENTS.map((intent) => (
            <ButtonNative key={intent} intent={intent}>
              {intent}
            </ButtonNative>
          ))}
        </View>
      }
    />
  ),
};

/**
 * Sizes matter here for a reason that is not aesthetic.
 *
 * WCAG 2.5.5 puts the minimum touch target at 44dp. `md` and `lg` are over it
 * (44 and 48); `sm` is drawn at 32 for dense chrome, and its TARGET is grown to
 * 44 on touch without growing the box. Seeing the three together at real
 * scale is the cheapest way to keep that in view — the a11y panel will not
 * flag it, because axe cannot know what a target is for.
 *
 * This note read "`md` is 40dp — below the floor" until `md` moved to 44.
 */
export const Sizes: Story = {
  render: () => (
    <LeafPair
      note="At the default compact density `sm` is DRAWN at 28dp, `md` 32dp and `lg` 36dp — below the 44dp WCAG 2.5.5 floor, a deliberate trade for dense chrome. The touch target is grown to 44 without moving the box: `sm`'s on web (`coarseTouchTarget`), every size under 44 on native (`hitSlop`). Comfortable density draws 32, 44 and 48."
      web={
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {SIZES.map((size) => (
            <ButtonWeb key={size} size={size}>
              {size}
            </ButtonWeb>
          ))}
        </div>
      }
      native={
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          {SIZES.map((size) => (
            <ButtonNative key={size} size={size}>
              {size}
            </ButtonNative>
          ))}
        </View>
      }
    />
  ),
};

/**
 * The roomier opt-out: `data-density="comfortable"` on web,
 * `ThemeProvider density: 'comfortable'` on native, takes `sm` back to 32dp
 * with a 14px label. The default (compact) `sm` is 28dp — see `Sizes`.
 */
export const Comfortable: Story = {
  render: () => (
    <LeafPair
      note="Comfortable density: `sm` is 32dp, `md` 44dp, `lg` 48dp."
      web={
        <div
          data-density="comfortable"
          style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}
        >
          {SIZES.map((size) => (
            <ButtonWeb key={size} size={size} intent="secondary">
              {size}
            </ButtonWeb>
          ))}
        </div>
      }
      native={
        <ThemeProvider theme={{ density: 'comfortable' }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            {SIZES.map((size) => (
              <ButtonNative key={size} size={size} intent="secondary">
                {size}
              </ButtonNative>
            ))}
          </View>
        </ThemeProvider>
      }
    />
  ),
};

/**
 * Disabled is asserted, not clicked: the web leaf disables the real `<button>`
 * (jest-dom's `toBeDisabled`), the native leaf can only speak ARIA through
 * react-native-web (`aria-disabled`). Clicking a disabled control in a play
 * proves nothing — the interesting claim is what the accessibility tree says.
 */
export const Disabled: Story = {
  args: { disabled: true, children: 'Can’t continue' },
  play: async ({ canvasElement, args }) => {
    const { web, native } = pair(canvasElement);
    await expect(web.getByRole('button', { name: args.children })).toBeDisabled();
    await expect(native.getByRole('button', { name: args.children })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};

/**
 * Busy. The spinner sits over a transparent label, so the width does not jump;
 * the button stays focusable and keeps its fill (a busy button is not a
 * disabled one — button.props.ts); and a press does nothing. The play clicks
 * both panes and counts: zero calls.
 */
export const Loading: Story = {
  args: { loading: true, children: 'Save changes' },
  play: async ({ canvasElement, args }) => {
    const { web, native } = pair(canvasElement);
    const webButton = web.getByRole('button', { name: args.children });
    const nativeButton = native.getByRole('button', { name: args.children });
    await expect(webButton).toHaveAttribute('aria-busy', 'true');
    await expect(nativeButton).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(webButton);
    await userEvent.click(nativeButton);
    await expect(args.onPress).toHaveBeenCalledTimes(0);
    // A synthetic hover reaches the native leaf's hover fill but never the web
    // leaf's CSS `:hover`; release it so both panes rest as they would.
    await userEvent.unhover(nativeButton);
  },
};

/**
 * The case `wrap` exists for, at the width where it went wrong.
 *
 * An armed destructive button spells out what it will destroy. At the default
 * `whitespace-nowrap` the box simply GROWS to fit the sentence, so on a phone
 * the label ran off the side and took the page's horizontal scrollbar with it.
 * Both panes are constrained to 150px here, which is the only way to see the
 * difference at all — at full width both buttons look the same.
 *
 * Look for: the top button overflowing its container, the bottom one growing
 * downwards. The bottom one's height at one line is identical to the top's;
 * `wrapSizeStyles` trades `h-11` for `min-h-11` precisely so it is.
 *
 * THE TWO PANES DISAGREE ON THE TOP ROW, and that is pre-existing rather than
 * something `wrap` introduced. Without it the web leaf is `whitespace-nowrap`
 * and overflows sideways; RN has no such property, so its Text wraps anyway
 * and overflows a fixed height downwards instead. Both are broken, in the two
 * ways their platforms are able to be — which is the argument for the option
 * rather than against it. With `wrap` on, the two agree exactly.
 */
export const Wrapping: Story = {
  render: () => (
    <LeafPair
      note="Both panes are capped at 150px. `wrap` trades the fixed height for the same number as a minimum, so a one-line label is unchanged."
      web={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: 150 }}>
          <ButtonWeb intent="danger">Confirm — delete 54 files</ButtonWeb>
          <ButtonWeb intent="danger" wrap>
            Confirm — delete 54 files
          </ButtonWeb>
          <ButtonWeb intent="danger" wrap>
            Delete
          </ButtonWeb>
        </div>
      }
      native={
        // The web column is a flex container, which STRETCHES an inline-flex
        // child; a native Button hugs by design, so the stretch is asked for.
        <View style={{ flexDirection: 'column', gap: 12, width: 150 }}>
          <ButtonNative intent="danger" style={{ width: '100%' }}>
            Confirm — delete 54 files
          </ButtonNative>
          <ButtonNative intent="danger" wrap style={{ width: '100%' }}>
            Confirm — delete 54 files
          </ButtonNative>
          <ButtonNative intent="danger" wrap style={{ width: '100%' }}>
            Delete
          </ButtonNative>
        </View>
      }
    />
  ),
};

/**
 * The toolbar look: a ghost and a secondary button each opening with a 14px
 * `icon`. A ghost's label and icon are `muted` until the pointer lands on it.
 * The icon is a string glyph here so both leaves draw it in the label's colour.
 */
export const WithIcon: Story = {
  render: () => (
    <LeafPair
      web={
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <ButtonWeb intent="ghost" size="sm" icon="+">
            Link item
          </ButtonWeb>
          <ButtonWeb intent="secondary" size="sm" icon="✓">
            Merge
          </ButtonWeb>
          <ButtonWeb intent="primary" size="sm">
            Save
          </ButtonWeb>
        </div>
      }
      native={
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <ButtonNative intent="ghost" size="sm" icon="+">
            Link item
          </ButtonNative>
          <ButtonNative intent="secondary" size="sm" icon="✓">
            Merge
          </ButtonNative>
          <ButtonNative intent="primary" size="sm">
            Save
          </ButtonNative>
        </View>
      }
    />
  ),
  play: async ({ canvasElement }) => {
    const { web, native } = pair(canvasElement);
    // The icon is hidden, so the label alone names each button.
    await expect(web.getByRole('button', { name: 'Link item' })).toBeInTheDocument();
    await expect(native.getByRole('button', { name: 'Link item' })).toBeInTheDocument();
  },
};
