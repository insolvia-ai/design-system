import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Dropdown } from './dropdown';

function Example({ onRename = () => {} }: { onRename?: () => void }) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger>Actions</Dropdown.Trigger>
      <Dropdown.Content>
        <Dropdown.Label>Ship</Dropdown.Label>
        <Dropdown.Item onSelect={onRename}>Rename</Dropdown.Item>
        <Dropdown.Item>Duplicate</Dropdown.Item>
        <Dropdown.Divider />
        <Dropdown.Item disabled>Scuttle</Dropdown.Item>
      </Dropdown.Content>
    </Dropdown.Root>
  );
}

describe('Dropdown', () => {
  it('opens from the trigger and focuses the first item', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));

    expect(screen.getByRole('menu')).toBeInTheDocument();
    // APG: opening a menu puts focus IN it — opening without entering leaves a
    // keyboard user having to find the menu a second time.
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
  });

  it('opens on ArrowDown from the trigger', async () => {
    const user = userEvent.setup();
    render(<Example />);

    screen.getByRole('button', { name: 'Actions' }).focus();
    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
  });

  it('walks the items with the arrows and clamps at the ends', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus();

    // Clamped, not wrapped — the same choice Select's `stepEnabled` makes.
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
  });

  it('jumps with Home and End, skipping the disabled item', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.keyboard('{End}');

    // 'Scuttle' is aria-disabled, so the walk stops at 'Duplicate'.
    expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus();
  });

  it('runs onSelect and closes when an item is chosen', async () => {
    const onRename = vi.fn();
    const user = userEvent.setup();
    render(<Example onRename={onRename} />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Rename' }));

    expect(onRename).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('keeps a disabled item discoverable but inert', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const scuttle = screen.getByRole('menuitem', { name: 'Scuttle', hidden: true });

    expect(scuttle).toHaveAttribute('aria-disabled', 'true');

    await user.click(scuttle);
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('closes on Escape and hands focus back to the trigger', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    // Without the return leg, a keyboard user is dropped at the top of the
    // document every time a menu closes.
    expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus();
  });

  it('labels the menu with its trigger', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));

    expect(screen.getByRole('menu')).toHaveAccessibleName('Actions');
  });
});

function Nested({ onSelect = () => {} }: { onSelect?: (item: string) => void }) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger>Actions</Dropdown.Trigger>
      <Dropdown.Content>
        <Dropdown.Item onSelect={() => onSelect('Rename')}>Rename</Dropdown.Item>
        <Dropdown.Sub>
          <Dropdown.SubTrigger>Move to</Dropdown.SubTrigger>
          <Dropdown.SubContent>
            <Dropdown.Item onSelect={() => onSelect('Drydock')}>Drydock</Dropdown.Item>
            <Dropdown.Item onSelect={() => onSelect('Orbit')}>Orbit</Dropdown.Item>
          </Dropdown.SubContent>
        </Dropdown.Sub>
        <Dropdown.Item onSelect={() => onSelect('Duplicate')}>Duplicate</Dropdown.Item>
      </Dropdown.Content>
    </Dropdown.Root>
  );
}

async function openToSubTrigger(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Actions' }));
  await user.keyboard('{ArrowDown}');
  const subTrigger = screen.getByRole('menuitem', { name: 'Move to' });
  expect(subTrigger).toHaveFocus();
  return subTrigger;
}

describe('Dropdown sub-menus', () => {
  it('marks the sub trigger as a menu item that opens a menu', async () => {
    const user = userEvent.setup();
    render(<Nested />);

    const subTrigger = await openToSubTrigger(user);

    expect(subTrigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(subTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
  });

  it('opens on ArrowRight, focuses the first row, and labels the flyout', async () => {
    const user = userEvent.setup();
    render(<Nested />);

    const subTrigger = await openToSubTrigger(user);
    await user.keyboard('{ArrowRight}');

    expect(subTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Drydock' })).toHaveFocus();
  });

  it('walks the flyout on its own, and the parent on its own', async () => {
    const user = userEvent.setup();
    render(<Nested />);

    await openToSubTrigger(user);
    await user.keyboard('{ArrowRight}{ArrowDown}{ArrowDown}');
    // Clamped inside the flyout: never falls through to 'Duplicate' below.
    expect(screen.getByRole('menuitem', { name: 'Orbit' })).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('menuitem', { name: 'Move to' })).toHaveFocus();
    expect(screen.queryByRole('menu', { name: 'Move to' })).not.toBeInTheDocument();

    // And the parent's End is the parent's last row, not the flyout's.
    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Duplicate' })).toHaveFocus();
  });

  it('closes only the flyout on Escape, and the whole menu on a second', async () => {
    const user = userEvent.setup();
    render(<Nested />);

    await openToSubTrigger(user);
    await user.keyboard('{ArrowRight}{Escape}');

    expect(screen.getByRole('menu', { name: 'Actions' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Move to' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus();
  });

  it('opens on hover without moving focus', async () => {
    const user = userEvent.setup();
    render(<Nested />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.hover(screen.getByRole('menuitem', { name: 'Move to' }));

    // After a short delay, so a pointer passing over the row does not flash it.
    expect(await screen.findByRole('menu', { name: 'Move to' })).toBeInTheDocument();
    // The pointer opened it; the keyboard is still where it was.
    expect(screen.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
  });

  it('choosing a row in the flyout closes the whole tree', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<Nested onSelect={onSelect} />);

    await openToSubTrigger(user);
    await user.keyboard('{ArrowRight}');
    await user.click(screen.getByRole('menuitem', { name: 'Orbit' }));

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenLastCalledWith('Orbit');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Actions' })).toHaveFocus();
  });

  it('keeps a leading icon out of the accessible name', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown.Root>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Content>
          <Dropdown.Item icon="✎">Rename</Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Root>,
    );

    await user.click(screen.getByRole('button', { name: 'Actions' }));

    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
  });

  it('exposes a choice as a menuitemradio with its checked state', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown.Root>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Content>
          <Dropdown.Item checked>Cloud</Dropdown.Item>
          <Dropdown.Item checked={false}>Local</Dropdown.Item>
          <Dropdown.Item>Plain</Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Root>,
    );
    await user.click(screen.getByRole('button', { name: 'Actions' }));

    expect(screen.getByRole('menuitemradio', { name: 'Cloud' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('menuitemradio', { name: 'Local' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByRole('menuitem', { name: 'Plain' })).not.toHaveAttribute('aria-checked');
    // The roving walk reaches choices too.
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitemradio', { name: 'Local' })).toHaveFocus();
  });
});

describe('Dropdown sub-menus, tapped', () => {
  it('opens on a tap, which arrives as a hover first', async () => {
    const user = userEvent.setup();
    render(<Nested />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const subTrigger = screen.getByRole('menuitem', { name: 'Move to' });
    // iOS Safari's order for a tap: the pointer arrives (pointerType
    // "touch"), then the click, then it lifts away. The arrival used to open
    // the sub and the click toggle it straight shut.
    fireEvent.pointerOver(subTrigger, { pointerType: 'touch' });
    fireEvent.click(subTrigger);
    fireEvent.pointerOut(subTrigger, { pointerType: 'touch' });

    expect(screen.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
  });
});

function DeepNested({ onSelect = () => {} }: { onSelect?: (item: string) => void }) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger>Actions</Dropdown.Trigger>
      <Dropdown.Content>
        <Dropdown.Label>Ship</Dropdown.Label>
        <Dropdown.Item onSelect={() => onSelect('Rename')}>Rename</Dropdown.Item>
        <Dropdown.Sub>
          <Dropdown.SubTrigger>Move to</Dropdown.SubTrigger>
          <Dropdown.SubContent>
            <Dropdown.Item onSelect={() => onSelect('Drydock')}>Drydock</Dropdown.Item>
            <Dropdown.Sub>
              <Dropdown.SubTrigger>Orbit</Dropdown.SubTrigger>
              <Dropdown.SubContent>
                <Dropdown.Item onSelect={() => onSelect('Low')}>Low</Dropdown.Item>
              </Dropdown.SubContent>
            </Dropdown.Sub>
          </Dropdown.SubContent>
        </Dropdown.Sub>
        <Dropdown.Divider />
        <Dropdown.Item onSelect={() => onSelect('Duplicate')}>Duplicate</Dropdown.Item>
      </Dropdown.Content>
    </Dropdown.Root>
  );
}

/** The rows on show, by accessible name — hidden rows are left out. */
function expectRows(names: string[]) {
  const rows = screen.getAllByRole('menuitem');
  expect(rows).toHaveLength(names.length);
  rows.forEach((row, i) => expect(row).toHaveAccessibleName(names[i]));
}

describe('Dropdown sub-menus on a device that cannot hover — drill-down', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches: media === '(hover: none)',
      media,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
  });
  afterEach(() => vi.unstubAllGlobals());

  it('replaces the rows with the sub-menu’s under a focused Back row', async () => {
    const user = userEvent.setup();
    render(<DeepNested />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move to' }));

    expectRows(['Back Move to', 'Drydock', 'Orbit']);
    expect(screen.queryByText('Ship')).not.toBeVisible();
    expect(screen.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Back Move to' })).toHaveFocus();
  });

  it('goes back one level from Back, Escape and ArrowLeft', async () => {
    const user = userEvent.setup();
    render(<DeepNested />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move to' }));
    await user.click(screen.getByRole('menuitem', { name: 'Orbit' }));
    expectRows(['Back Orbit', 'Low']);

    await user.click(screen.getByRole('menuitem', { name: 'Back Orbit' }));
    expectRows(['Back Move to', 'Drydock', 'Orbit']);
    expect(screen.getByRole('menuitem', { name: 'Orbit' })).toHaveFocus();

    await user.keyboard('{Escape}');
    expectRows(['Rename', 'Move to', 'Duplicate']);
    expect(screen.getByRole('menuitem', { name: 'Move to' })).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('menuitem', { name: 'Back Move to' })).toHaveFocus();
    // The walk is the visible list only: End lands on the sub-menu's last row.
    await user.keyboard('{End}');
    expect(screen.getByRole('menuitem', { name: 'Orbit' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expectRows(['Rename', 'Move to', 'Duplicate']);
  });

  it('closes the whole menu from a row at any depth, and reopens at the top', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    render(<DeepNested onSelect={onSelect} />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move to' }));
    await user.click(screen.getByRole('menuitem', { name: 'Orbit' }));
    await user.click(screen.getByRole('menuitem', { name: 'Low' }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('Low');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    expectRows(['Rename', 'Move to', 'Duplicate']);
  });

  it('does not open on a hover', async () => {
    const user = userEvent.setup();
    render(<DeepNested />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.hover(screen.getByRole('menuitem', { name: 'Move to' }));

    expect(screen.queryByRole('menu', { name: 'Move to' })).not.toBeInTheDocument();
  });
});
