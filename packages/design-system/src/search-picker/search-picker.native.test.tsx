// NATIVE-leaf tests — see card.native.test.tsx for what the `native` vitest
// project resolves. The keyboard is bound in the capture phase on the panel
// (combobox.native.tsx has why), which only a test of THIS leaf can see.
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
      <SearchPicker.Content placeholder="Add labels…">
        <SearchPicker.Group label="Type">
          <SearchPicker.Item value="bug" swatch="red">
            Bug
          </SearchPicker.Item>
          <SearchPicker.Item value="feature">Feature</SearchPicker.Item>
        </SearchPicker.Group>
        <SearchPicker.Create onCreate={onCreate} showWhen="no-match">
          Create new label…
        </SearchPicker.Create>
      </SearchPicker.Content>
    </SearchPicker.Root>
  );
}

const search = () => screen.getByRole('combobox', { name: 'Add labels…' });

describe('SearchPicker (native leaf)', () => {
  it('wires the search field to the listbox', async () => {
    const user = userEvent.setup();
    render(<Labels selectionMode="multiple" />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));

    const listbox = screen.getByRole('listbox');
    expect(search()).toHaveAttribute('aria-controls', listbox.id);
    expect(listbox).toHaveAttribute('aria-multiselectable', 'true');
    expect(screen.getByRole('group', { name: 'Type' })).toBeInTheDocument();
    expect(search()).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Bug' }).id,
    );
  });

  it('filters, and shows a no-match Create row only when nothing matches', async () => {
    const user = userEvent.setup();
    render(<Labels />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));
    expect(screen.queryByRole('option', { name: /Create/ })).not.toBeInTheDocument();

    await user.type(search(), 'feat');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option', { name: 'Feature' })).toBeInTheDocument();

    await user.clear(search());
    await user.type(search(), 'zzz');
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(screen.getByRole('option', { name: /Create new label/ })).toBeInTheDocument();
  });

  it('selects from the keyboard', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Labels onValueChange={onValueChange} />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));
    search().focus();
    await user.keyboard('{ArrowDown}{Enter}');

    expect(onValueChange).toHaveBeenCalledWith('feature');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('toggles in multiple mode by press and stays open', async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Labels selectionMode="multiple" onValueChange={onValueChange} />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));

    await user.click(screen.getByRole('option', { name: 'Bug' }));
    await user.click(screen.getByRole('option', { name: 'Feature' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['bug', 'feature']);
    await user.click(screen.getByRole('option', { name: 'Bug' }));
    expect(onValueChange).toHaveBeenLastCalledWith(['feature']);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('Create fires with the query', async () => {
    const onCreate = vi.fn();
    const user = userEvent.setup();
    render(<Labels onCreate={onCreate} />);
    await user.click(screen.getByRole('button', { name: 'Labels' }));
    await user.type(search(), 'urgent');
    await user.click(screen.getByRole('option', { name: /Create new label/ }));

    expect(onCreate).toHaveBeenCalledWith('urgent');
  });
});
