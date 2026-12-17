// NATIVE-leaf tests — see card.native.test.tsx for what the `native` vitest
// project resolves.
//
// The keyboard walk has no counterpart here and is not tested for that reason
// (dropdown.props.ts says why the grammar is not shared). What IS pinned is
// the press path and the roles, which are the whole of what a touch user and a
// screen reader get.
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { spacing } from '@insolvia-ai/tokens';
import { Platform, View } from 'react-native';

import { Dropdown } from './dropdown';

function Example({ onRename = () => {} }: { onRename?: () => void }) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger>Actions</Dropdown.Trigger>
      <Dropdown.Content>
        <Dropdown.Label>Ship</Dropdown.Label>
        <Dropdown.Item onSelect={onRename}>Rename</Dropdown.Item>
        <Dropdown.Divider />
        <Dropdown.Item disabled>Scuttle</Dropdown.Item>
      </Dropdown.Content>
    </Dropdown.Root>
  );
}

/**
 * react-native-web reads the window's width from `documentElement.clientWidth`
 * (jsdom has no `visualViewport`) and re-reads it on `resize`.
 */
function setWindowWidth(width: number) {
  Object.defineProperty(document.documentElement, 'clientWidth', {
    configurable: true,
    value: width,
  });
  act(() => {
    window.dispatchEvent(new Event('resize'));
  });
}

function Nested({ onMove = () => {} }: { onMove?: () => void }) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger>Actions</Dropdown.Trigger>
      <Dropdown.Content>
        <Dropdown.Item icon="✎">Rename</Dropdown.Item>
        <Dropdown.Sub>
          <Dropdown.SubTrigger>Move to</Dropdown.SubTrigger>
          <Dropdown.SubContent>
            <Dropdown.Item onSelect={onMove}>Drydock</Dropdown.Item>
          </Dropdown.SubContent>
        </Dropdown.Sub>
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

describe('Dropdown (native leaf)', () => {
  afterEach(() => setWindowWidth(0));

  it('opens from the trigger as a labelled menu', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));

    expect(screen.getByRole('menu')).toHaveAccessibleName('Actions');
  });

  it('runs onSelect and closes when an item is pressed', async () => {
    const onRename = vi.fn();
    const user = userEvent.setup();
    render(<Example onRename={onRename} />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Rename' }));

    expect(onRename).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('in a browser, focuses the first row, walks rows by arrow key and returns focus on close', async () => {
    const user = userEvent.setup();
    render(<Example />);
    const trigger = screen.getByRole('button', { name: 'Actions' });

    await user.click(trigger);
    const rows = screen
      .getAllByRole('menuitem')
      .filter((row) => row.getAttribute('aria-disabled') !== 'true');
    expect(rows[0]).toHaveFocus();
    await user.keyboard('{End}');
    expect(rows[rows.length - 1]).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(rows[0]).toHaveFocus();

    await user.click(trigger);
    expect(trigger).toHaveFocus();
  });
  it('keeps a disabled item inert', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const scuttle = screen.getByRole('menuitem', { name: 'Scuttle' });

    // ASSERTED, not clicked. react-native-web can only speak ARIA, never the
    // real disabled attribute — and it renders a disabled Pressable with
    // `pointer-events: none`, so user-event refuses to click it at all. The
    // state is the contract here; the click would only be testing
    // react-native-web.
    expect(scuttle).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('drills into a sub-menu under a Back row, and closes the whole tree from a row in it', async () => {
    const onMove = vi.fn();
    const user = userEvent.setup();
    render(<Nested onMove={onMove} />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const subTrigger = screen.getByRole('menuitem', { name: 'Move to' });
    expect(subTrigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(subTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menuitem', { name: 'Drydock' })).not.toBeInTheDocument();

    await user.click(subTrigger);
    // The sub-menu's rows REPLACE the menu's, under a Back row that has focus.
    expectRows(['Back Move to', 'Drydock']);
    expect(screen.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Back Move to' })).toHaveFocus();

    await user.click(screen.getByRole('menuitem', { name: 'Drydock' }));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    // Reopening starts at the top level.
    await user.click(screen.getByRole('button', { name: 'Actions' }));
    expectRows(['Rename', 'Move to']);
  });

  it('goes back to the parent list from Back', async () => {
    const user = userEvent.setup();
    render(<Nested />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move to' }));
    await user.click(screen.getByRole('menuitem', { name: 'Back Move to' }));

    expectRows(['Rename', 'Move to']);
    expect(screen.getByRole('menuitem', { name: 'Move to' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
  });

  it('closes by pressing the trigger again — the native dismissal', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('button', { name: 'Actions' }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('flies a sub-menu out beside the panel on a wide window', async () => {
    setWindowWidth(1024);
    const user = userEvent.setup();
    render(<Nested />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move to' }));

    expect(getComputedStyle(screen.getByRole('menu', { name: 'Move to' })).position).toBe(
      'absolute',
    );
  });

  it('drills a sub-menu down in place on a phone-width window', async () => {
    setWindowWidth(375);
    const user = userEvent.setup();
    render(<Nested />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    await user.click(screen.getByRole('menuitem', { name: 'Move to' }));

    expect(getComputedStyle(screen.getByRole('menu', { name: 'Move to' })).position).not.toBe(
      'absolute',
    );
  });

  it('keeps a leading icon out of the accessible name', async () => {
    const user = userEvent.setup();
    render(<Nested />);

    await user.click(screen.getByRole('button', { name: 'Actions' }));

    expect(screen.getByRole('menuitem', { name: 'Rename' })).toBeInTheDocument();
  });

  it('exposes a choice as a menuitemradio carrying aria-checked', async () => {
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
  });
});

// Reported from a real browser: a menu opened from a header row painted UNDER
// a card further down the page. react-native-web makes every View a stacking
// context, so the Root's zIndex reached only its own siblings. The fix is the
// one Select's list took — portal to document.body. Paint order is invisible
// to jsdom, so these pin the portal and the placement it needs.
describe('Dropdown native — stacking', () => {
  const menu = (style?: object) => (
    <View testID="consumer-wrapper">
      <Dropdown.Root>
        <Dropdown.Trigger>More</Dropdown.Trigger>
        <Dropdown.Content style={style}>
          <Dropdown.Item>Archive case</Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Root>
    </View>
  );

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('portals the open menu out of every consumer stacking context', async () => {
    const user = userEvent.setup();
    render(menu());
    await user.click(screen.getByRole('button', { name: 'More' }));
    const panel = screen.getByRole('menu');
    expect(panel.parentElement).toBe(document.body);
    expect(screen.getByTestId('consumer-wrapper')).not.toContainElement(panel);
    expect(Number(getComputedStyle(panel).zIndex)).toBeGreaterThan(9999);
  });

  it("keeps a caller's end alignment (right: 0) against the trigger", async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 10,
      left: 300,
      width: 28,
      height: 28,
      bottom: 38,
      right: 328,
      x: 300,
      y: 10,
      toJSON: () => ({}),
    });
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(400);
    const user = userEvent.setup();
    render(menu({ left: 'auto', right: 0, minWidth: 200 }));
    await user.click(screen.getByRole('button', { name: 'More' }));
    const panel = screen.getByRole('menu');
    expect(panel.style.position).toBe('fixed');
    expect(panel.style.top).toBe(`${38 + spacing.xs}px`);
    expect(panel.style.right).toBe('72px');
    expect(panel.style.left).toBe('');
    expect(panel.style.minWidth).toBe('200px');
  });

  describe('inline (real native)', () => {
    const platformOS = Object.getOwnPropertyDescriptor(Platform, 'OS')!;
    afterEach(() => {
      Object.defineProperty(Platform, 'OS', platformOS);
    });

    it('renders the menu inside the root', async () => {
      Object.defineProperty(Platform, 'OS', { ...platformOS, value: 'ios' });
      const user = userEvent.setup();
      render(menu());
      await user.click(screen.getByRole('button', { name: 'More' }));
      expect(screen.getByTestId('consumer-wrapper')).toContainElement(screen.getByRole('menu'));
    });
  });
});
