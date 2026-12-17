import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { SearchPicker } from './search-picker';
import type { SearchPickerRootOwnProps } from './search-picker.props';

function Labels(props: SearchPickerRootOwnProps & { onCreate?: (q: string) => void }) {
  const { onCreate = () => {}, ...root } = props;
  return (
    <SearchPicker.Root {...root}>
      <SearchPicker.Trigger>Labels</SearchPicker.Trigger>
      <SearchPicker.Content placeholder="Add labels…" shortcut="L">
        <SearchPicker.Group label="Type">
          <SearchPicker.Item value="bug">Bug</SearchPicker.Item>
          <SearchPicker.Item value="feature">Feature</SearchPicker.Item>
        </SearchPicker.Group>
        <SearchPicker.Group label="Area">
          <SearchPicker.Item value="docs">Docs</SearchPicker.Item>
        </SearchPicker.Group>
        <SearchPicker.Create onCreate={onCreate}>Create new label…</SearchPicker.Create>
      </SearchPicker.Content>
    </SearchPicker.Root>
  );
}

const search = () => screen.getByRole('combobox', { name: 'Add labels…' });

describe('SearchPicker', () => {
  it('opens from the trigger with the search field focused and wired to the listbox', async () => {
    const user = userEvent.setup();
    render(<Labels selectionMode="multiple" />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));

    expect(search()).toHaveFocus();
    const listbox = screen.getByRole('listbox');
    expect(search()).toHaveAttribute('aria-expanded', 'true');
    expect(search()).toHaveAttribute('aria-controls', listbox.id);
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    expect(screen.getByRole('group', { name: 'Type' })).toBeInTheDocument();
    // The first row is highlighted on open.
    expect(search()).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Bug' }).id,
    );
  });

  it('filters rows and hides groups with no match', async () => {
    const user = userEvent.setup();
    render(<Labels />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));
    await user.type(search(), 'DOC');

    expect(screen.getByRole('option', { name: 'Docs' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Bug' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Type' })).not.toBeInTheDocument();
  });

  it('selects from the keyboard in single mode, closes, and returns focus', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Labels onValueChange={onValueChange} />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onValueChange).toHaveBeenCalledWith('feature');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Labels' })).toHaveFocus();
  });

  it('wraps, and Home/End jump', async () => {
    const user = userEvent.setup();
    render(<Labels />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));
    const activeName = () =>
      document.getElementById(search().getAttribute('aria-activedescendant') ?? '')?.textContent;

    await user.keyboard('{ArrowUp}');
    expect(activeName()).toBe('Create new label…');
    await user.keyboard('{ArrowDown}');
    expect(activeName()).toBe('Bug');
    await user.keyboard('{End}');
    expect(activeName()).toBe('Create new label…');
    await user.keyboard('{Home}');
    expect(activeName()).toBe('Bug');
  });

  it('toggles in multiple mode and stays open', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Labels selectionMode="multiple" defaultValue={['docs']} onValueChange={onValueChange} />,
    );
    await user.click(screen.getByRole('button', { name: 'Labels' }));

    await user.click(screen.getByRole('option', { name: 'Bug' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['docs', 'bug']);
    expect(screen.getByRole('option', { name: 'Bug' })).toHaveAttribute('aria-selected', 'true');

    await user.click(screen.getByRole('option', { name: 'Docs' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['bug']);
    expect(screen.getByRole('option', { name: 'Docs' })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('Create fires with the query, from Enter', async () => {
    const onCreate = vi.fn();
    const user = userEvent.setup();
    render(<Labels onCreate={onCreate} />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));
    await user.type(search(), 'urgent');

    // Nothing matches, so the Create row is the only (and highlighted) row.
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await user.keyboard('{Enter}');
    expect(onCreate).toHaveBeenCalledWith('urgent');
  });

  it('Escape closes and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<Labels />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Labels' })).toHaveFocus();
  });
});
