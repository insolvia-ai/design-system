import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn, userEvent } from 'storybook/test';

import { Dropdown as DropdownWeb } from '@design-system/dropdown/dropdown.web.tsx';
import { Dropdown as DropdownNative } from '@design-system/dropdown/dropdown.native.tsx';

import { ThemeProvider } from '@design-system/lib/theme';

import { LeafPair, pair, portaled, withinPortaled } from './leaf-pair.tsx';

type DropdownArgs = {
  trigger: string;
  groupLabel: string;
  onSelect: (item: string) => void;
};

/**
 * A menu of commands, following the APG menu-button pattern.
 *
 * THE KEYBOARD IS THE DIVERGENCE. On web the items take REAL focus, one at a
 * time, through a roving tabindex: opening moves focus into the menu, the
 * arrows walk it, Escape closes and hands focus back to the trigger. That is
 * what the pattern specifies, and it is why `dropdown.props.ts` deliberately
 * keeps the grammar OUT of the shared module — the DOM already holds the item
 * order, and a second copy in a registry would be a chance to disagree with
 * what is on screen.
 *
 * The native leaf has no focus to rove and no arrow keys to rove with, so it
 * is driven by press. Both leaves agree on the roles (`menu`, `menuitem`,
 * `separator`), on the item height (32px compact by default, 44px comfortable), and on a disabled item staying
 * present rather than disappearing — `aria-disabled`, not removal, so its
 * existence is still discoverable.
 */
const meta = {
  title: 'Overlays/Dropdown',
  parameters: { layout: 'fullscreen' },
  args: {
    trigger: 'Actions',
    groupLabel: 'Ship',
    onSelect: fn(),
  },
  argTypes: {
    trigger: { control: 'text' },
    groupLabel: { control: 'text' },
    onSelect: { control: false },
  },
  render: (args) => (
    <LeafPair
      note="Tab to the web trigger and press ArrowDown: focus moves INTO the menu. The native pane is press-driven — see the doc comment."
      web={
        <DropdownWeb.Root>
          <DropdownWeb.Trigger>{args.trigger}</DropdownWeb.Trigger>
          <DropdownWeb.Content>
            <DropdownWeb.Label>{args.groupLabel}</DropdownWeb.Label>
            <DropdownWeb.Item onSelect={() => args.onSelect('Rename')}>Rename</DropdownWeb.Item>
            <DropdownWeb.Item onSelect={() => args.onSelect('Duplicate')}>
              Duplicate
            </DropdownWeb.Item>
            <DropdownWeb.Divider />
            <DropdownWeb.Item disabled>Scuttle</DropdownWeb.Item>
          </DropdownWeb.Content>
        </DropdownWeb.Root>
      }
      native={
        <DropdownNative.Root>
          <DropdownNative.Trigger>{args.trigger}</DropdownNative.Trigger>
          <DropdownNative.Content>
            <DropdownNative.Label>{args.groupLabel}</DropdownNative.Label>
            <DropdownNative.Item onSelect={() => args.onSelect('Rename')}>
              Rename
            </DropdownNative.Item>
            <DropdownNative.Item onSelect={() => args.onSelect('Duplicate')}>
              Duplicate
            </DropdownNative.Item>
            <DropdownNative.Divider />
            <DropdownNative.Item disabled>Scuttle</DropdownNative.Item>
          </DropdownNative.Content>
        </DropdownNative.Root>
      }
    />
  ),
} satisfies Meta<DropdownArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Ends with both menus OPEN, so axe audits the surface rather than a lone
 * trigger. Both panes drive the same `onSelect`, so the play counts calls per
 * pane.
 */
export const Basic: Story = {
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);

    await step('web leaf: opening moves focus into the menu', async () => {
      await userEvent.click(web.getByRole('button', { name: args.trigger }));
      await expect(web.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
      await expect(web.getByRole('menu')).toHaveAccessibleName(args.trigger);
    });

    await step('web leaf: the arrows walk the items and clamp at the end', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await expect(web.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus();
      // 'Scuttle' is aria-disabled, so the walk stops here rather than
      // wrapping — the same clamp Select's `stepEnabled` uses.
      await userEvent.keyboard('{ArrowDown}');
      await expect(web.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus();
    });

    await step('web leaf: choosing runs the handler and closes', async () => {
      await userEvent.keyboard('{Enter}');
      await expect(args.onSelect).toHaveBeenCalledTimes(1);
      await expect(args.onSelect).toHaveBeenLastCalledWith('Duplicate');
    });

    await step('native leaf: press-driven, same handler', async () => {
      await userEvent.click(native.getByRole('button', { name: args.trigger }));
      await userEvent.click(withinPortaled().getByRole('menuitem', { name: 'Rename' }));
      await expect(args.onSelect).toHaveBeenCalledTimes(2);
      await expect(args.onSelect).toHaveBeenLastCalledWith('Rename');
    });

    await step('leave both menus open for the a11y pass — native FIRST', async () => {
      // The order matters. The web leaf dismisses on a DOCUMENT-level
      // pointerdown, and the other pane is part of that document, so opening
      // the native menu second would close the web one behind it. The native
      // leaf has no outside dismissal to fire, so opening it first is safe —
      // which is itself the divergence this story is about, showing up as a
      // constraint on the play.
      await userEvent.click(native.getByRole('button', { name: args.trigger }));
      await userEvent.click(web.getByRole('button', { name: args.trigger }));
      await expect(web.getByRole('menu')).toBeInTheDocument();
      await expect(portaled()).toBeInTheDocument();
    });
  },
};

/**
 * A `Dropdown.Sub` nests a second menu inside the first. On a wide window
 * BOTH leaves fly it out to the right, overlapping the parent panel by 2px
 * with its first row level with the trigger, and mirror it to the left when
 * only that side has room. The web leaf opens it on hover (after a short
 * delay) or on ArrowRight/Enter, with ArrowLeft and Escape closing one level;
 * the native leaf opens it on press, or on hover where the platform has one.
 * Below a 640-wide window — a phone — the native leaf DRILLS DOWN instead: the
 * sub-menu's rows replace the menu's under a Back row, because there is no
 * room beside the menu. On a device that cannot hover the web leaf drills
 * down too; `SubMenusOnATouchScreen` shows it. Both are a `menuitem` with
 * `aria-haspopup="menu"` and
 * `aria-expanded`, opening a second `menu` labelled by it, and choosing a row
 * at any depth closes the whole tree.
 *
 * Ends with both sub-menus OPEN, so axe audits the nested menus — native
 * first, for the reason `Basic` gives.
 */
export const SubMenus: Story = {
  render: (args) => (
    <LeafPair
      note="Hover 'Move to' in the web pane, or arrow to it and press ArrowRight. Press it in the native pane — it flies out on a wide window and drills down, with a Back row, on a phone-width one."
      web={
        <DropdownWeb.Root>
          <DropdownWeb.Trigger>{args.trigger}</DropdownWeb.Trigger>
          <DropdownWeb.Content>
            <DropdownWeb.Item onSelect={() => args.onSelect('Rename')}>Rename</DropdownWeb.Item>
            <DropdownWeb.Sub>
              <DropdownWeb.SubTrigger>Move to</DropdownWeb.SubTrigger>
              <DropdownWeb.SubContent>
                <DropdownWeb.Item onSelect={() => args.onSelect('Drydock')}>
                  Drydock
                </DropdownWeb.Item>
                <DropdownWeb.Item onSelect={() => args.onSelect('Orbit')}>Orbit</DropdownWeb.Item>
                <DropdownWeb.Item disabled>Deep space</DropdownWeb.Item>
              </DropdownWeb.SubContent>
            </DropdownWeb.Sub>
            <DropdownWeb.Divider />
            <DropdownWeb.Item onSelect={() => args.onSelect('Duplicate')}>
              Duplicate
            </DropdownWeb.Item>
          </DropdownWeb.Content>
        </DropdownWeb.Root>
      }
      native={
        <DropdownNative.Root>
          <DropdownNative.Trigger>{args.trigger}</DropdownNative.Trigger>
          <DropdownNative.Content>
            <DropdownNative.Item onSelect={() => args.onSelect('Rename')}>
              Rename
            </DropdownNative.Item>
            <DropdownNative.Sub>
              <DropdownNative.SubTrigger>Move to</DropdownNative.SubTrigger>
              <DropdownNative.SubContent>
                <DropdownNative.Item onSelect={() => args.onSelect('Drydock')}>
                  Drydock
                </DropdownNative.Item>
                <DropdownNative.Item onSelect={() => args.onSelect('Orbit')}>
                  Orbit
                </DropdownNative.Item>
                <DropdownNative.Item disabled>Deep space</DropdownNative.Item>
              </DropdownNative.SubContent>
            </DropdownNative.Sub>
            <DropdownNative.Divider />
            <DropdownNative.Item onSelect={() => args.onSelect('Duplicate')}>
              Duplicate
            </DropdownNative.Item>
          </DropdownNative.Content>
        </DropdownNative.Root>
      }
    />
  ),
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);

    await step('native leaf: the sub trigger opens a labelled menu', async () => {
      await userEvent.click(native.getByRole('button', { name: args.trigger }));
      const subTrigger = withinPortaled().getByRole('menuitem', { name: 'Move to' });
      await expect(subTrigger).toHaveAttribute('aria-haspopup', 'menu');
      await userEvent.click(subTrigger);
      await expect(withinPortaled().getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
    });

    await step('native leaf: a row in the sub-menu closes the whole tree', async () => {
      await userEvent.click(withinPortaled().getByRole('menuitem', { name: 'Orbit' }));
      await expect(args.onSelect).toHaveBeenCalledTimes(1);
      await expect(args.onSelect).toHaveBeenLastCalledWith('Orbit');
      await expect(portaled()).not.toBeInTheDocument();
    });

    await step('web leaf: ArrowRight opens the flyout and moves focus into it', async () => {
      await userEvent.click(web.getByRole('button', { name: args.trigger }));
      await userEvent.keyboard('{ArrowDown}');
      await expect(web.getByRole('menuitem', { name: 'Move to' })).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');
      await expect(web.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
      await expect(web.getByRole('menuitem', { name: 'Drydock' })).toHaveFocus();
    });

    await step('web leaf: the flyout walks on its own; ArrowLeft returns', async () => {
      await userEvent.keyboard('{End}');
      // 'Deep space' is aria-disabled and 'Duplicate' is in the PARENT menu:
      // End stops at the flyout's last enabled row.
      await expect(web.getByRole('menuitem', { name: 'Orbit' })).toHaveFocus();
      await userEvent.keyboard('{ArrowLeft}');
      await expect(web.getByRole('menuitem', { name: 'Move to' })).toHaveFocus();
      await expect(web.queryByRole('menu', { name: 'Move to' })).not.toBeInTheDocument();
    });

    await step('leave both sub-menus open for the a11y pass', async () => {
      // Web first this time: it is already open, and only the pointer press
      // on the native trigger below could close it — but the native pane is
      // INSIDE the web root's document listener's "outside", so re-open the
      // web flyout last, by keyboard, once the native one is up.
      await userEvent.click(native.getByRole('button', { name: args.trigger }));
      await userEvent.click(withinPortaled().getByRole('menuitem', { name: 'Move to' }));
      await userEvent.click(web.getByRole('button', { name: args.trigger }));
      await userEvent.keyboard('{ArrowDown}{ArrowRight}');
      await expect(web.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
      await expect(withinPortaled().getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
    });
  },
};

const realMatchMedia = window.matchMedia;

/**
 * The web leaf as a touch screen gets it: `(hover: none)` is forced true for
 * this story, so its sub-menu DRILLS DOWN as the native leaf's does — the
 * rows replace the menu's in the same surface, under a Back row repeating the
 * trigger's label, which takes focus. Back, Escape and ArrowLeft go back one
 * level. A tap used to arrive as a hover and open the flyout, and its click
 * then toggled it shut; a sub trigger now opens on a hover only from a mouse.
 * The native leaf drills down by window WIDTH, not by hover, so on a window
 * this wide it flies out; dropdown.native.test.tsx pins its drill-down.
 *
 * Ends with both leaves' sub-menus open, the web one drilled in, so axe
 * audits the drilled-in list.
 */
export const SubMenusOnATouchScreen: Story = {
  ...SubMenus,
  beforeEach: () => {
    window.matchMedia = (query: string) =>
      query === '(hover: none)'
        ? ({
            matches: true,
            media: query,
            addEventListener: () => {},
            removeEventListener: () => {},
          } as unknown as MediaQueryList)
        : realMatchMedia.call(window, query);
    return () => {
      window.matchMedia = realMatchMedia;
    };
  },
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);

    await step('web leaf: a tap drills in, and Back takes focus', async () => {
      await userEvent.click(web.getByRole('button', { name: args.trigger }));
      await userEvent.click(web.getByRole('menuitem', { name: 'Move to' }));
      await expect(web.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
      await expect(web.getByRole('menuitem', { name: 'Back Move to' })).toHaveFocus();
      // The parent's rows are hidden, not beside it.
      await expect(web.queryByRole('menuitem', { name: 'Rename' })).not.toBeInTheDocument();
    });

    await step('web leaf: Back returns to the parent list', async () => {
      await userEvent.click(web.getByRole('menuitem', { name: 'Back Move to' }));
      await expect(web.getByRole('menuitem', { name: 'Move to' })).toHaveFocus();
      await expect(web.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    });

    await step('web leaf: a row at depth closes the whole menu', async () => {
      await userEvent.click(web.getByRole('menuitem', { name: 'Move to' }));
      await userEvent.click(web.getByRole('menuitem', { name: 'Orbit' }));
      await expect(args.onSelect).toHaveBeenCalledTimes(1);
      await expect(args.onSelect).toHaveBeenLastCalledWith('Orbit');
      await expect(web.queryByRole('menu')).not.toBeInTheDocument();
    });

    await step('leave both sub-menus open for the a11y pass — native first', async () => {
      await userEvent.click(native.getByRole('button', { name: args.trigger }));
      await userEvent.click(withinPortaled().getByRole('menuitem', { name: 'Move to' }));
      await userEvent.click(web.getByRole('button', { name: args.trigger }));
      await userEvent.click(web.getByRole('menuitem', { name: 'Move to' }));
      await expect(web.getByRole('menuitem', { name: 'Back Move to' })).toBeInTheDocument();
      await expect(withinPortaled().getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
    });
  },
};

/**
 * The roomier opt-out: `data-density="comfortable"` on web,
 * `ThemeProvider density: 'comfortable'` on native — 44px rows for a
 * touch-first surface — with a solid 1px stroke (`--border-width-hairline` /
 * `borderWidths.hairline`). The default is compact with 0.5px hairlines, which
 * every other story here shows. Shortcut hints on the rows. Ends with both
 * sub-menus open so the capture and the a11y pass see the nested surface.
 */
export const Comfortable: Story = {
  render: (args) => (
    <LeafPair
      note="Comfortable density and a 1px stroke, set through the theme seams on each platform. The default is compact with 0.5px hairlines. Shortcut hints are display only."
      web={
        <div
          data-density="comfortable"
          style={{ '--border-width-hairline': '1px' } as React.CSSProperties}
        >
          <DropdownWeb.Root>
            <DropdownWeb.Trigger>{args.trigger}</DropdownWeb.Trigger>
            <DropdownWeb.Content>
              <DropdownWeb.Item shortcut="⌘R" onSelect={() => args.onSelect('Rename')}>
                Rename
              </DropdownWeb.Item>
              <DropdownWeb.Sub>
                <DropdownWeb.SubTrigger>Move to</DropdownWeb.SubTrigger>
                <DropdownWeb.SubContent>
                  <DropdownWeb.Item onSelect={() => args.onSelect('Drydock')}>
                    Drydock
                  </DropdownWeb.Item>
                  <DropdownWeb.Item onSelect={() => args.onSelect('Orbit')}>Orbit</DropdownWeb.Item>
                </DropdownWeb.SubContent>
              </DropdownWeb.Sub>
              <DropdownWeb.Divider />
              <DropdownWeb.Item shortcut="⌘D" onSelect={() => args.onSelect('Duplicate')}>
                Duplicate
              </DropdownWeb.Item>
            </DropdownWeb.Content>
          </DropdownWeb.Root>
        </div>
      }
      native={
        <ThemeProvider theme={{ density: 'comfortable', borderWidths: { hairline: 1 } }}>
          <DropdownNative.Root>
            <DropdownNative.Trigger>{args.trigger}</DropdownNative.Trigger>
            <DropdownNative.Content>
              <DropdownNative.Item shortcut="⌘R" onSelect={() => args.onSelect('Rename')}>
                Rename
              </DropdownNative.Item>
              <DropdownNative.Sub>
                <DropdownNative.SubTrigger>Move to</DropdownNative.SubTrigger>
                <DropdownNative.SubContent>
                  <DropdownNative.Item onSelect={() => args.onSelect('Drydock')}>
                    Drydock
                  </DropdownNative.Item>
                  <DropdownNative.Item onSelect={() => args.onSelect('Orbit')}>
                    Orbit
                  </DropdownNative.Item>
                </DropdownNative.SubContent>
              </DropdownNative.Sub>
              <DropdownNative.Divider />
              <DropdownNative.Item shortcut="⌘D" onSelect={() => args.onSelect('Duplicate')}>
                Duplicate
              </DropdownNative.Item>
            </DropdownNative.Content>
          </DropdownNative.Root>
        </ThemeProvider>
      }
    />
  ),
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);

    await step('the shortcut hint stays out of the accessible name', async () => {
      await userEvent.click(native.getByRole('button', { name: args.trigger }));
      await expect(withinPortaled().getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
      await userEvent.click(withinPortaled().getByRole('menuitem', { name: 'Move to' }));
      await userEvent.click(web.getByRole('button', { name: args.trigger }));
      await expect(web.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    });

    await step('leave both sub-menus open for the capture and the a11y pass', async () => {
      await userEvent.keyboard('{ArrowDown}{ArrowRight}');
      await expect(web.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
      await expect(withinPortaled().getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
    });
  },
};

// Story-local glyphs for the icon slot: plain text, so both leaves draw them
// without an icon dependency. A string reaches the native leaf as a glyph it
// colours itself; on web the slot's `currentColor` does the same.
const ICONS = { rename: '✎', duplicate: '⧉', move: '→', archive: '▤' } as const;

/**
 * The measured menu: leading icons in a 16px slot (`muted` at rest, `ink` on
 * the highlighted row), a shortcut hint, a divider, and a sub-menu flown out
 * to the right, and a `checked` choice with its trailing check. Every highlight — hover, keyboard focus, an open sub trigger —
 * is a pill inset 6px from the panel edge, not a full-bleed band. Ends with
 * both sub-menus OPEN, so a capture shows the flyout on both leaves.
 */
export const Icons: Story = {
  render: (args) => (
    <LeafPair
      note="Icons are decorative — hidden from assistive tech, so each row's name stays its label. Both flyouts are open: the native leaf flies out too on a window this wide."
      web={
        <DropdownWeb.Root>
          <DropdownWeb.Trigger>{args.trigger}</DropdownWeb.Trigger>
          <DropdownWeb.Content>
            <DropdownWeb.Item
              icon={ICONS.rename}
              shortcut="⌘R"
              onSelect={() => args.onSelect('Rename')}
            >
              Rename
            </DropdownWeb.Item>
            <DropdownWeb.Item icon={ICONS.duplicate} onSelect={() => args.onSelect('Duplicate')}>
              Duplicate
            </DropdownWeb.Item>
            <DropdownWeb.Sub>
              <DropdownWeb.SubTrigger icon={ICONS.move}>Move to</DropdownWeb.SubTrigger>
              <DropdownWeb.SubContent>
                <DropdownWeb.Item onSelect={() => args.onSelect('Drydock')}>
                  Drydock
                </DropdownWeb.Item>
                <DropdownWeb.Item onSelect={() => args.onSelect('Orbit')}>Orbit</DropdownWeb.Item>
              </DropdownWeb.SubContent>
            </DropdownWeb.Sub>
            <DropdownWeb.Item checked>Pinned</DropdownWeb.Item>
            <DropdownWeb.Divider />
            <DropdownWeb.Item icon={ICONS.archive} onSelect={() => args.onSelect('Archive')}>
              Archive
            </DropdownWeb.Item>
          </DropdownWeb.Content>
        </DropdownWeb.Root>
      }
      native={
        <DropdownNative.Root>
          <DropdownNative.Trigger>{args.trigger}</DropdownNative.Trigger>
          <DropdownNative.Content>
            <DropdownNative.Item
              icon={ICONS.rename}
              shortcut="⌘R"
              onSelect={() => args.onSelect('Rename')}
            >
              Rename
            </DropdownNative.Item>
            <DropdownNative.Item icon={ICONS.duplicate} onSelect={() => args.onSelect('Duplicate')}>
              Duplicate
            </DropdownNative.Item>
            <DropdownNative.Sub>
              <DropdownNative.SubTrigger icon={ICONS.move}>Move to</DropdownNative.SubTrigger>
              <DropdownNative.SubContent>
                <DropdownNative.Item onSelect={() => args.onSelect('Drydock')}>
                  Drydock
                </DropdownNative.Item>
                <DropdownNative.Item onSelect={() => args.onSelect('Orbit')}>
                  Orbit
                </DropdownNative.Item>
              </DropdownNative.SubContent>
            </DropdownNative.Sub>
            <DropdownNative.Item checked>Pinned</DropdownNative.Item>
            <DropdownNative.Divider />
            <DropdownNative.Item icon={ICONS.archive} onSelect={() => args.onSelect('Archive')}>
              Archive
            </DropdownNative.Item>
          </DropdownNative.Content>
        </DropdownNative.Root>
      }
    />
  ),
  play: async ({ canvasElement, args, step }) => {
    const { web, native } = pair(canvasElement);

    await step('the icon stays out of the accessible name on both leaves', async () => {
      await userEvent.click(native.getByRole('button', { name: args.trigger }));
      await expect(withinPortaled().getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
      await userEvent.click(web.getByRole('button', { name: args.trigger }));
      await expect(web.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
    });

    await step('a choice reports its checked state on both leaves', async () => {
      await expect(web.getByRole('menuitemradio', { name: 'Pinned' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
      await expect(withinPortaled().getByRole('menuitemradio', { name: 'Pinned' })).toHaveAttribute(
        'aria-checked',
        'true',
      );
    });

    await step('leave both sub-menus open for the capture and the a11y pass', async () => {
      // Native first, by press, for the reason `Basic` gives — that press is
      // outside the web root and closes its menu — then the web flyout last,
      // by keyboard, so no later pointer event lands outside its root.
      await userEvent.click(withinPortaled().getByRole('menuitem', { name: 'Move to' }));
      await userEvent.click(web.getByRole('button', { name: args.trigger }));
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowRight}');
      await expect(web.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
      await expect(withinPortaled().getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
    });
  },
};
