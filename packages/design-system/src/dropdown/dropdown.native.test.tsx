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

function Nested() {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger>Actions</Dropdown.Trigger>
      <Dropdown.Content>
        <Dropdown.Item icon="✎">Rename</Dropdown.Item>
        <Dropdown.Sub>
          <Dropdown.SubTrigger>Move to</Dropdown.SubTrigger>
          <Dropdown.SubContent>
            <Dropdown.Item>Drydock</Dropdown.Item>
          </Dropdown.SubContent>
        </Dropdown.Sub>
      </Dropdown.Content>
    </Dropdown.Root>
  );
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

  it('unfolds a sub-menu in place and closes the whole tree from a row in it', async () => {
    const onMove = vi.fn();
    const user = userEvent.setup();
    render(
      <Dropdown.Root>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Content>
          <Dropdown.Item>Rename</Dropdown.Item>
          <Dropdown.Sub>
            <Dropdown.SubTrigger>Move to</Dropdown.SubTrigger>
            <Dropdown.SubContent>
              <Dropdown.Item onSelect={onMove}>Drydock</Dropdown.Item>
            </Dropdown.SubContent>
          </Dropdown.Sub>
        </Dropdown.Content>
      </Dropdown.Root>,
    );

    await user.click(screen.getByRole('button', { name: 'Actions' }));
    const subTrigger = screen.getByRole('menuitem', { name: 'Move to' });
    expect(subTrigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(subTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menuitem', { name: 'Drydock' })).not.toBeInTheDocument();

    await user.click(subTrigger);
    expect(subTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu', { name: 'Move to' })).toBeInTheDocument();

    await user.click(screen.getByRole('menuitem', { name: 'Drydock' }));
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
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

  it('unfolds a sub-menu inline on a phone-width window', async () => {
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
