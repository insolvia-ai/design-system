import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { expect, fn, userEvent } from 'storybook/test';

import { Comment as CommentWeb } from '@design-system/comment/comment.web.tsx';
import { Comment as CommentNative } from '@design-system/comment/comment.native.tsx';

import { LeafPair, pair } from './leaf-pair.tsx';

/**
 * The comment thread of an issue tracker: `Thread` (a card of `Item`s with
 * hairlines between them, ending in a `Reply` row), a standalone `Composer`,
 * and an `Activity` line that sits outside the card. Send is disabled while
 * the field is blank; submit fires from Send, and from Cmd/Ctrl+Enter on web.
 */
const meta = {
  title: 'Data display/Comment',
  parameters: { layout: 'fullscreen' },
  args: { onSubmit: fn() },
  render: (args) => (
    <LeafPair
      web={
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <CommentWeb.Activity actor="Avery">created · just now</CommentWeb.Activity>
          <CommentWeb.Thread>
            <CommentWeb.Item author="Avery" time="2h ago">
              Can we confirm the export still works with large files?
            </CommentWeb.Item>
            <CommentWeb.Item author="Rowan" time="1h ago" edited>
              Yes, tested with a 2 GB file.
            </CommentWeb.Item>
            <CommentWeb.Item author="Sam" time="12m ago">
              Great, closing this out.
            </CommentWeb.Item>
            <CommentWeb.Reply onSubmit={args.onSubmit} onAttach={() => {}} />
          </CommentWeb.Thread>
          <CommentWeb.Composer onSubmit={args.onSubmit} />
        </div>
      }
      native={
        <View style={{ gap: 12 }}>
          <CommentNative.Activity actor="Avery">created · just now</CommentNative.Activity>
          <CommentNative.Thread>
            <CommentNative.Item author="Avery" time="2h ago">
              Can we confirm the export still works with large files?
            </CommentNative.Item>
            <CommentNative.Item author="Rowan" time="1h ago" edited>
              Yes, tested with a 2 GB file.
            </CommentNative.Item>
            <CommentNative.Item author="Sam" time="12m ago">
              Great, closing this out.
            </CommentNative.Item>
            <CommentNative.Reply onSubmit={args.onSubmit} onAttach={() => {}} />
          </CommentNative.Thread>
          <CommentNative.Composer onSubmit={args.onSubmit} />
        </View>
      }
    />
  ),
} satisfies Meta<{ onSubmit: (value: string) => void }>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Thread: Story = {
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);
    let calls = 0;
    for (const [name, pane] of [
      ['web', web],
      ['native', native],
    ] as const) {
      await step(`${name} leaf: Send is disabled, then submits`, async () => {
        const send = pane.getAllByRole('button', { name: 'Send' })[1]!;
        await expect(send).toBeDisabled();
        await userEvent.type(pane.getByRole('textbox', { name: 'Leave a comment…' }), 'Ship it');
        await userEvent.click(send);
        calls += 1;
        await expect(args.onSubmit).toHaveBeenCalledTimes(calls);
        await expect(args.onSubmit).toHaveBeenLastCalledWith('Ship it');
      });
    }
  },
};
