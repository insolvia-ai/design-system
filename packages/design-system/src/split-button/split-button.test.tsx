import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Dropdown } from '../dropdown/dropdown';
import { SplitButton } from './split-button';

function Example({ onOpen = () => {} }: { onOpen?: () => void }) {
  return (
    <SplitButton.Root>
      <SplitButton.Action icon="↗" onClick={onOpen}>
        Open in
      </SplitButton.Action>
      <SplitButton.Menu label="More open options">
        <Dropdown.Item checked>Editor</Dropdown.Item>
        <Dropdown.Item checked={false}>Terminal</Dropdown.Item>
      </SplitButton.Menu>
    </SplitButton.Root>
  );
}

describe('SplitButton', () => {
  it('fires the action without opening the menu', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    render(<Example onOpen={onOpen} />);

    await user.click(screen.getByRole('button', { name: 'Open in' }));

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens the menu from the chevron, with checked state on the choices', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'More open options' }));

    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: 'Editor' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByRole('menuitemradio', { name: 'Terminal' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('names the chevron "More options" by default', () => {
    render(
      <SplitButton.Root>
        <SplitButton.Action>Go</SplitButton.Action>
        <SplitButton.Menu>
          <Dropdown.Item>One</Dropdown.Item>
        </SplitButton.Menu>
      </SplitButton.Root>,
    );
    expect(screen.getByRole('button', { name: 'More options' })).toBeInTheDocument();
  });

  // One lift for the whole pill: a shadow per segment overlapped at the seam
  // and drew a dark outline down the divider.
  it('draws the primary lift once, on the group, not per segment', () => {
    render(
      <SplitButton.Root intent="primary">
        <SplitButton.Action>Publish</SplitButton.Action>
        <SplitButton.Menu>
          <Dropdown.Item>Schedule</Dropdown.Item>
        </SplitButton.Menu>
      </SplitButton.Root>,
    );

    expect(screen.getByRole('group')).toHaveClass('shadow-button');
    for (const name of ['Publish', 'More options']) {
      const segment = screen.getByRole('button', { name });
      expect(segment).toHaveClass('bg-primary');
      expect(segment).not.toHaveClass('shadow-button');
    }
  });
});
