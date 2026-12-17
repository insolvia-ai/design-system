import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn, userEvent, waitFor } from 'storybook/test';

import { SearchPicker as PickerWeb } from '@design-system/search-picker/search-picker.web.tsx';
import { SearchPicker as PickerNative } from '@design-system/search-picker/search-picker.native.tsx';

import { LeafPair, pair } from './leaf-pair.tsx';

type SearchPickerArgs = {
  placeholder: string;
  shortcut: string;
  createLabel: string;
  onValueChange: (next: string | string[]) => void;
  onCreate: (query: string) => void;
};

// Caller-supplied colours — the swatch is the caller's data, not a token.
const LABELS = [
  { value: 'bug', label: 'Bug', swatch: 'tomato' },
  { value: 'feature', label: 'Feature', swatch: 'mediumpurple' },
  { value: 'improvement', label: 'Improvement', swatch: 'royalblue' },
  { value: 'docs', label: 'Documentation', swatch: 'seagreen' },
] as const;

const PROJECTS = {
  Active: [
    { value: 'orbit', label: 'Orbit relaunch', icon: '◆' },
    { value: 'harbor', label: 'Harbor migration', icon: '◆' },
  ],
  Planned: [{ value: 'lantern', label: 'Lantern onboarding', icon: '◇' }],
} as const;

/** The panel is absolutely positioned; the stage reserves room so it is on screen. */
function Stage({ native = false, children }: { native?: boolean; children: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: native ? 'stretch' : 'flex-start',
        minHeight: 380,
      }}
    >
      {children}
    </div>
  );
}

/**
 * A popover menu with a search field — the "Add labels…" picker of an issue
 * tracker. The search field is an APG combobox over a listbox: focus stays in
 * the field, the arrows move a highlight (`aria-activedescendant`, wrapping at
 * both ends), Enter chooses, Escape closes and hands focus back to the
 * trigger. Typing filters rows by their text and hides a group with nothing
 * left in it. `selectionMode="multiple"` toggles and stays open; `single`
 * closes on choice. A `SearchPicker.Create` row calls `onCreate` with the
 * search text.
 *
 * Both leaves run one model (search-picker.props). The native leaf's panel
 * has no outside-press dismissal — no Modal, as Dropdown's native leaf
 * documents — so it closes by Escape, a choice, or its trigger.
 */
const meta = {
  title: 'Overlays/SearchPicker',
  parameters: { layout: 'fullscreen' },
  args: {
    placeholder: 'Add labels…',
    shortcut: 'L',
    createLabel: 'Create new label…',
    onValueChange: fn(),
    onCreate: fn(),
  },
  argTypes: {
    placeholder: { control: 'text' },
    shortcut: { control: 'text' },
    createLabel: { control: 'text' },
    onValueChange: { control: false },
    onCreate: { control: false },
  },
  render: (args) => (
    <LeafPair
      web={
        <Stage>
          <PickerWeb.Root
            selectionMode="multiple"
            defaultValue={['docs']}
            onValueChange={args.onValueChange}
          >
            <PickerWeb.Trigger>Labels</PickerWeb.Trigger>
            <PickerWeb.Content placeholder={args.placeholder} shortcut={args.shortcut}>
              {LABELS.map((l) => (
                <PickerWeb.Item key={l.value} value={l.value} swatch={l.swatch}>
                  {l.label}
                </PickerWeb.Item>
              ))}
              <PickerWeb.Create onCreate={args.onCreate} showWhen="no-match">
                {args.createLabel}
              </PickerWeb.Create>
            </PickerWeb.Content>
          </PickerWeb.Root>
        </Stage>
      }
      native={
        <Stage native>
          <PickerNative.Root
            selectionMode="multiple"
            defaultValue={['docs']}
            onValueChange={args.onValueChange}
          >
            <PickerNative.Trigger>Labels</PickerNative.Trigger>
            <PickerNative.Content placeholder={args.placeholder} shortcut={args.shortcut}>
              {LABELS.map((l) => (
                <PickerNative.Item key={l.value} value={l.value} swatch={l.swatch}>
                  {l.label}
                </PickerNative.Item>
              ))}
              <PickerNative.Create onCreate={args.onCreate} showWhen="no-match">
                {args.createLabel}
              </PickerNative.Create>
            </PickerNative.Content>
          </PickerNative.Root>
        </Stage>
      }
    />
  ),
} satisfies Meta<SearchPickerArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Multiple selection with colour swatches and an `L` key-cap hint. Ends with
 * both panels OPEN so axe audits them — native first, because the web leaf
 * closes on any document pointerdown, the other pane included.
 */
export const Labels: Story = {
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);
    const search = (pane: typeof web) => pane.getByRole('combobox', { name: args.placeholder });

    await step('web leaf: typing filters, a click toggles and stays open', async () => {
      await userEvent.click(web.getByRole('button', { name: 'Labels' }));
      await expect(search(web)).toHaveFocus();
      await userEvent.type(search(web), 'bu');
      await expect(web.getAllByRole('option')).toHaveLength(1);
      await userEvent.click(web.getByRole('option', { name: 'Bug' }));
      await expect(args.onValueChange).toHaveBeenCalledTimes(1);
      await expect(args.onValueChange).toHaveBeenLastCalledWith(['docs', 'bug']);
      await expect(web.getByRole('option', { name: 'Bug' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });

    await step('native leaf: the same filter and toggle', async () => {
      await userEvent.click(native.getByRole('button', { name: 'Labels' }));
      await userEvent.type(search(native), 'bu');
      await expect(native.getAllByRole('option')).toHaveLength(1);
      await userEvent.click(native.getByRole('option', { name: 'Bug' }));
      await expect(args.onValueChange).toHaveBeenCalledTimes(2);
      await expect(native.getByRole('option', { name: 'Bug' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await userEvent.clear(search(native));
    });

    await step('leave both panels open for the a11y pass', async () => {
      await userEvent.click(web.getByRole('button', { name: 'Labels' }));
      await expect(web.getByRole('listbox')).toBeInTheDocument();
      await expect(native.getByRole('listbox')).toBeInTheDocument();
    });
  },
};

/**
 * Single selection with icons, groups, and a Create row under its own
 * "New project" group, shown always. Choosing closes the panel; the Create row
 * calls `onCreate` with what was typed.
 */
export const Projects: Story = {
  args: { placeholder: 'Move to project…', createLabel: 'Create new project…', shortcut: 'P' },
  render: (args) => {
    const body = (P: typeof PickerWeb | typeof PickerNative) => (
      <P.Root onValueChange={args.onValueChange}>
        <P.Trigger>Project</P.Trigger>
        <P.Content placeholder={args.placeholder} shortcut={args.shortcut}>
          {Object.entries(PROJECTS).map(([group, rows]) => (
            <P.Group key={group} label={group}>
              {rows.map((p) => (
                <P.Item key={p.value} value={p.value} icon={p.icon}>
                  {p.label}
                </P.Item>
              ))}
            </P.Group>
          ))}
          <P.Group label="New project">
            <P.Create onCreate={args.onCreate}>{args.createLabel}</P.Create>
          </P.Group>
        </P.Content>
      </P.Root>
    );
    return (
      <LeafPair
        web={<Stage>{body(PickerWeb)}</Stage>}
        native={<Stage native>{body(PickerNative)}</Stage>}
      />
    );
  },
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);
    const search = (pane: typeof web) => pane.getByRole('combobox', { name: args.placeholder });

    await step('web leaf: filter hides a whole group; Enter chooses and closes', async () => {
      await userEvent.click(web.getByRole('button', { name: 'Project' }));
      await userEvent.type(search(web), 'lant');
      await expect(web.queryByRole('group', { name: 'Active' })).not.toBeInTheDocument();
      await userEvent.keyboard('{Enter}');
      await expect(args.onValueChange).toHaveBeenCalledTimes(1);
      await expect(args.onValueChange).toHaveBeenLastCalledWith('lantern');
      await waitFor(() => expect(web.queryByRole('listbox')).not.toBeInTheDocument());
      await expect(web.getByRole('button', { name: 'Project' })).toHaveFocus();
    });

    await step('web leaf: Create fires with the query', async () => {
      await userEvent.click(web.getByRole('button', { name: 'Project' }));
      await userEvent.type(search(web), 'Nova');
      await userEvent.keyboard('{End}{Enter}');
      await expect(args.onCreate).toHaveBeenCalledTimes(1);
      await expect(args.onCreate).toHaveBeenLastCalledWith('Nova');
    });

    await step('native leaf: filter, choose, create', async () => {
      await userEvent.click(native.getByRole('button', { name: 'Project' }));
      await userEvent.type(search(native), 'harb');
      await expect(native.queryByRole('group', { name: 'Planned' })).not.toBeInTheDocument();
      await userEvent.click(native.getByRole('option', { name: 'Harbor migration' }));
      await expect(args.onValueChange).toHaveBeenCalledTimes(2);
      await expect(args.onValueChange).toHaveBeenLastCalledWith('harbor');

      await userEvent.click(native.getByRole('button', { name: 'Project' }));
      await userEvent.type(search(native), 'Nova');
      await userEvent.click(native.getByRole('option', { name: /Create new project/ }));
      await expect(args.onCreate).toHaveBeenCalledTimes(2);
      await expect(args.onCreate).toHaveBeenLastCalledWith('Nova');
    });

    await step('leave both panels open for the a11y pass', async () => {
      await userEvent.click(native.getByRole('button', { name: 'Project' }));
      await userEvent.click(web.getByRole('button', { name: 'Project' }));
      await expect(web.getByRole('listbox')).toBeInTheDocument();
      await expect(native.getByRole('listbox')).toBeInTheDocument();
    });
  },
};
