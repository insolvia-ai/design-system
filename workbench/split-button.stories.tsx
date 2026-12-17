import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn, userEvent } from 'storybook/test';

import { Dropdown as DropdownWeb } from '@design-system/dropdown/dropdown.web.tsx';
import { Dropdown as DropdownNative } from '@design-system/dropdown/dropdown.native.tsx';
import { SplitButton as SplitButtonWeb } from '@design-system/split-button/split-button.web.tsx';
import { SplitButton as SplitButtonNative } from '@design-system/split-button/split-button.native.tsx';

import { LeafPair, pair, withinPortaled } from './leaf-pair.tsx';

type SplitButtonArgs = { onOpen: () => void };

/**
 * A main action with a menu of alternatives, in one pill. The chevron segment
 * is a `Dropdown.Trigger` and the caller composes the `Dropdown` rows, so the
 * menu is exactly the Dropdown's: groups, choices (`checked`), dividers, an
 * action row. Ends with both menus OPEN so the capture and the a11y pass see
 * the surface.
 */
const meta = {
  title: 'Forms/SplitButton',
  parameters: { layout: 'fullscreen' },
  args: { onOpen: fn() },
  argTypes: { onOpen: { control: false } },
  render: (args) => (
    <LeafPair
      note="The chevron opens a Dropdown; the ✓ marks the current choice."
      web={
        <SplitButtonWeb.Root>
          <SplitButtonWeb.Action icon="↗" onClick={args.onOpen}>
            Open in
          </SplitButtonWeb.Action>
          <SplitButtonWeb.Menu label="More open options">
            <DropdownWeb.Label>Cloud</DropdownWeb.Label>
            <DropdownWeb.Item icon="☁" checked>
              Hosted workspace
            </DropdownWeb.Item>
            <DropdownWeb.Item icon="☁" checked={false}>
              Shared review
            </DropdownWeb.Item>
            <DropdownWeb.Divider />
            <DropdownWeb.Label>Local</DropdownWeb.Label>
            <DropdownWeb.Item icon="▤" checked={false}>
              Editor
            </DropdownWeb.Item>
            <DropdownWeb.Item icon="›_" checked={false}>
              Terminal
            </DropdownWeb.Item>
            <DropdownWeb.Divider />
            <DropdownWeb.Item icon="+">Set up another target…</DropdownWeb.Item>
          </SplitButtonWeb.Menu>
        </SplitButtonWeb.Root>
      }
      native={
        <SplitButtonNative.Root>
          <SplitButtonNative.Action icon="↗" onPress={args.onOpen}>
            Open in
          </SplitButtonNative.Action>
          <SplitButtonNative.Menu label="More open options">
            <DropdownNative.Label>Cloud</DropdownNative.Label>
            <DropdownNative.Item icon="☁" checked>
              Hosted workspace
            </DropdownNative.Item>
            <DropdownNative.Item icon="☁" checked={false}>
              Shared review
            </DropdownNative.Item>
            <DropdownNative.Divider />
            <DropdownNative.Label>Local</DropdownNative.Label>
            <DropdownNative.Item icon="▤" checked={false}>
              Editor
            </DropdownNative.Item>
            <DropdownNative.Item icon="›_" checked={false}>
              Terminal
            </DropdownNative.Item>
            <DropdownNative.Divider />
            <DropdownNative.Item icon="+">Set up another target…</DropdownNative.Item>
          </SplitButtonNative.Menu>
        </SplitButtonNative.Root>
      }
    />
  ),
} satisfies Meta<SplitButtonArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OpenIn: Story = {
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);

    await step('the action fires on both leaves', async () => {
      await userEvent.click(web.getByRole('button', { name: 'Open in' }));
      await userEvent.click(native.getByRole('button', { name: 'Open in' }));
      await expect(args.onOpen).toHaveBeenCalledTimes(2);
    });

    await step('leave both menus open — native FIRST (see Dropdown Basic)', async () => {
      await userEvent.click(native.getByRole('button', { name: 'More open options' }));
      await userEvent.click(web.getByRole('button', { name: 'More open options' }));
      await expect(web.getByRole('menuitemradio', { name: 'Hosted workspace' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(
        withinPortaled().getByRole('menuitemradio', { name: 'Hosted workspace' }),
      ).toHaveAttribute('aria-checked', 'true');
    });

    // Leave both leaves in the SAME state for the screenshot. The native leaf
    // tracks hover from these synthetic pointer events, which never send a
    // leave, so its segments would stay on the hover fill; and focus (the web
    // row's highlight) can sit in only one of the two menus.
    await step('rest the native segments; light the same row on both', async () => {
      await userEvent.unhover(native.getByRole('button', { name: 'Open in' }));
      await userEvent.unhover(native.getByRole('button', { name: 'More open options' }));
      await userEvent.hover(
        withinPortaled().getByRole('menuitemradio', { name: 'Hosted workspace' }),
      );
      await expect(web.getByRole('menuitemradio', { name: 'Hosted workspace' })).toHaveFocus();
    });
  },
};

export const Primary: Story = {
  render: () => (
    <LeafPair
      web={
        <SplitButtonWeb.Root intent="primary">
          <SplitButtonWeb.Action>Publish</SplitButtonWeb.Action>
          <SplitButtonWeb.Menu label="More publish options">
            <DropdownWeb.Item>Schedule…</DropdownWeb.Item>
          </SplitButtonWeb.Menu>
        </SplitButtonWeb.Root>
      }
      native={
        <SplitButtonNative.Root intent="primary">
          <SplitButtonNative.Action>Publish</SplitButtonNative.Action>
          <SplitButtonNative.Menu label="More publish options">
            <DropdownNative.Item>Schedule…</DropdownNative.Item>
          </SplitButtonNative.Menu>
        </SplitButtonNative.Root>
      }
    />
  ),
};
