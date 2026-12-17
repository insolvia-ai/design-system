import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Drawer } from './drawer';

function Example({
  side,
  container,
  closeButton,
}: {
  side?: 'left' | 'right' | 'top' | 'bottom';
  container?: HTMLElement;
  closeButton?: boolean;
}) {
  return (
    <Drawer.Root {...(side ? { side } : {})} {...(container ? { container } : {})}>
      <Drawer.Trigger>Open filters</Drawer.Trigger>
      <Drawer.Backdrop />
      <Drawer.Panel data-testid="panel" {...(closeButton === undefined ? {} : { closeButton })}>
        <Drawer.Title>Filters</Drawer.Title>
        <Drawer.Description>Narrow the fleet list.</Drawer.Description>
        <Drawer.Close>Done</Drawer.Close>
      </Drawer.Panel>
    </Drawer.Root>
  );
}

describe('Drawer', () => {
  it('opens a modal dialog named by its title and described by its description', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));

    const panel = screen.getByRole('dialog');
    expect(panel).toHaveAttribute('aria-modal', 'true');
    expect(panel).toHaveAccessibleName('Filters');
    expect(panel).toHaveAccessibleDescription('Narrow the fleet list.');
  });

  it('enters from the requested edge', async () => {
    const user = userEvent.setup();
    render(<Example side="left" />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));

    const panel = screen.getByTestId('panel');
    expect(panel).toHaveClass('left-0');
    expect(panel).toHaveClass('inset-y-0');
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes on a backdrop click', async () => {
    const user = userEvent.setup();
    const { container } = render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    const backdrop = document.querySelector('[data-drawer-backdrop]');
    expect(backdrop).not.toBeNull();
    await user.click(backdrop as Element);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(container).toBeTruthy();
  });

  it('returns focus to the opener when it closes', async () => {
    const user = userEvent.setup();
    render(<Example />);

    const trigger = screen.getByRole('button', { name: 'Open filters' });
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Done' }));

    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('portals the backdrop and panel into document.body by default', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(screen.getByRole('button', { name: 'Open filters' }));

    expect(screen.getByRole('dialog').parentElement).toBe(document.body);
    expect(document.querySelector('[data-drawer-backdrop]')?.parentElement).toBe(document.body);
  });

  // Only a fullscreen element's descendants are painted, so a panel portaled
  // to the body during fullscreen is invisible; `container` re-aims it.
  it('portals both parts into a custom container, with focus and lock intact', async () => {
    const user = userEvent.setup();
    const stage = document.createElement('div');
    document.body.appendChild(stage);

    render(<Example container={stage} />);
    const trigger = screen.getByRole('button', { name: 'Open filters' });
    await user.click(trigger);

    const panel = screen.getByRole('dialog');
    expect(panel.parentElement).toBe(stage);
    expect(stage.querySelector('[data-drawer-backdrop]')).not.toBeNull();

    // The focus trap works on the PANEL, not the portal target.
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());

    stage.remove();
  });

  it('locks body scroll while open and restores it after', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    expect(document.body.style.overflow).toBe('hidden');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(document.body.style.overflow).not.toBe('hidden'));
  });

  it('closes from the × in its corner, named Close by default', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('draws no × when asked not to', async () => {
    const user = userEvent.setup();
    render(<Example closeButton={false} />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));

    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('gives only a bottom drawer a handle', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Example side="right" />);
    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    expect(document.querySelector('[data-drawer-handle]')).toBeNull();
    unmount();

    render(<Example side="bottom" />);
    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    expect(document.querySelector('[data-drawer-handle]')).not.toBeNull();
  });

  it('closes when the handle is dragged far enough down, and stays when not', async () => {
    const user = userEvent.setup();
    render(<Example side="bottom" />);
    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    const handle = document.querySelector('[data-drawer-handle]') as HTMLElement;

    // jsdom stamps events with real time, so no move between down and up: a
    // drag with no velocity, decided by distance alone.
    fireEvent.pointerDown(handle, { clientY: 100 });
    fireEvent.pointerUp(handle, { clientY: 130 });
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.pointerDown(handle, { clientY: 100 });
    fireEvent.pointerUp(handle, { clientY: 250 });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('takes its title as a prop: centred, and naming the dialog', async () => {
    const user = userEvent.setup();
    render(
      <Drawer.Root side="bottom">
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Panel title="Who’s in">
          <p>Body</p>
        </Drawer.Panel>
      </Drawer.Root>,
    );

    await user.click(screen.getByRole('button', { name: 'Open' }));

    expect(screen.getByRole('dialog')).toHaveAccessibleName('Who’s in');
    expect(screen.getByRole('heading', { name: 'Who’s in' })).toHaveClass('text-center');
  });

  it('rounds the corners facing the page only when asked, and only top or bottom', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Drawer.Root side="bottom">
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Panel data-testid="panel" rounded>
          <p>Body</p>
        </Drawer.Panel>
      </Drawer.Root>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByTestId('panel')).toHaveClass('rounded-t-[1rem]');
    unmount();

    render(
      <Drawer.Root side="right">
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Panel data-testid="panel" rounded>
          <p>Body</p>
        </Drawer.Panel>
      </Drawer.Root>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    // A side panel keeps the theme's inner corner and never takes `rounded`'s.
    expect(screen.getByTestId('panel')).not.toHaveClass('rounded-t-[1rem]');
    expect(screen.getByTestId('panel')).toHaveClass('rounded-l-xl');
  });
});
