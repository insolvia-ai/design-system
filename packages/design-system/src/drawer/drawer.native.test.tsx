// NATIVE-leaf tests — see card.native.test.tsx for what the `native` vitest
// project resolves.
//
// The labelling is the part worth pinning: it sits on RN's <Modal>, not on the
// inner panel, because react-native-web renders the Modal container itself as
// the dialog element — the same arrangement (and the same reasoning) as
// Dialog's native leaf.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Animated } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { setPrefersReducedMotion } from '../../vitest.native.setup';
import { Drawer } from './drawer';

function Example() {
  return (
    <Drawer.Root side="left">
      <Drawer.Trigger>Open filters</Drawer.Trigger>
      <Drawer.Backdrop />
      <Drawer.Panel testID="drawer-panel">
        <Drawer.Title>Filters</Drawer.Title>
        <Drawer.Description>Narrow the fleet list.</Drawer.Description>
        <Drawer.Close>Done</Drawer.Close>
      </Drawer.Panel>
    </Drawer.Root>
  );
}

describe('Drawer (native leaf)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens a dialog named by its title', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));

    expect(screen.getByRole('dialog')).toHaveAccessibleName('Filters');
  });

  it('closes from the Close part', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    await user.click(screen.getByRole('button', { name: 'Done' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  // RN's Modal `slide` only rises from the bottom, so the panel slides itself
  // in from its own edge. The mock Animated under test runs to the end at
  // once: the start position is read off the timing call's target, the end
  // off the rendered panel.
  it('slides the panel in from its own edge and comes to rest', async () => {
    const timing = vi.spyOn(Animated, 'timing');
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));

    expect(timing).toHaveBeenCalled();
    expect(screen.getByTestId('drawer-panel').style.transform).toBe('translateX(0px)');
  });

  it('opens at rest without animating under reduce motion', async () => {
    setPrefersReducedMotion(true);
    const timing = vi.spyOn(Animated, 'timing');
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));

    expect(screen.getByRole('dialog')).toHaveAccessibleName('Filters');
    expect(screen.getByTestId('drawer-panel').style.transform).toBe('translateX(0px)');
    expect(timing).not.toHaveBeenCalled();
  });

  it('renders its Backdrop part as nothing — the Modal owns the scrim', () => {
    // Kept as a part purely so one piece of JSX composes on both leaves.
    const { container } = render(<Drawer.Root>{<Drawer.Backdrop />}</Drawer.Root>);

    expect(container).toBeEmptyDOMElement();
  });

  it('closes from the scrim, which is not a tab stop', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(screen.getByRole('button', { name: 'Open filters' }));

    const scrim = screen.getByTestId('drawer-scrim');
    expect(scrim).not.toHaveAttribute('tabindex');
    await user.click(scrim);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('closes from the × in its corner', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('gives only a bottom drawer a handle', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Example />);
    await user.click(screen.getByRole('button', { name: 'Open filters' }));
    expect(screen.queryByTestId('drawer-handle')).toBeNull();
    unmount();

    render(
      <Drawer.Root side="bottom">
        <Drawer.Trigger>Open sheet</Drawer.Trigger>
        <Drawer.Panel>
          <Drawer.Title>Sheet</Drawer.Title>
        </Drawer.Panel>
      </Drawer.Root>,
    );
    await user.click(screen.getByRole('button', { name: 'Open sheet' }));
    expect(screen.getByTestId('drawer-handle')).toBeInTheDocument();
  });

  it('takes its title as a prop and is named by it', async () => {
    const user = userEvent.setup();
    render(
      <Drawer.Root side="bottom">
        <Drawer.Trigger>Open sheet</Drawer.Trigger>
        <Drawer.Panel title="Who’s in" />
      </Drawer.Root>,
    );

    await user.click(screen.getByRole('button', { name: 'Open sheet' }));

    expect(screen.getByRole('dialog')).toHaveAccessibleName('Who’s in');
  });
});
