import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { AlertDialog } from '../alert-dialog';
import { Backdrop } from '../backdrop';
import { Button } from '../button';
import { Chip } from '../chip';
import { Combobox } from '../combobox';
import { Dialog } from '../dialog';
import { Drawer } from '../drawer';
import { Dropdown } from '../dropdown';
import { IconButton } from '../icon-button';
import { Popover } from '../popover';
import { Select } from '../select';
import { Toast, useToast } from '../toast';
import { Toggle } from '../toggle';
import { Tooltip } from '../tooltip';

// The rendered half of the motion contract: the leaves actually carry the
// shared strings from `motion.ts`. jsdom runs no transition, so this is the
// most a test can pin — that the classes reach the DOM; the workbench is where
// the motion itself is seen.

describe('press feedback', () => {
  it.each([
    ['Button', () => render(<Button>Launch</Button>)],
    ['IconButton', () => render(<IconButton label="Launch">+</IconButton>)],
    ['Chip', () => render(<Chip>Launch</Chip>)],
    ['Toggle', () => render(<Toggle>Launch</Toggle>)],
  ])('%s dips while pressed and stands still under reduced motion', (_name, mount) => {
    mount();
    const control = screen.getByRole('button', { name: 'Launch' });
    expect(control).toHaveClass(
      'active:scale-[0.97]',
      'motion-reduce:active:scale-100',
      'duration-fast',
      'ease-standard',
    );
    // `scale` — Tailwind v4's scale utilities write the individual property,
    // not `transform`, so this is what has to be in the transition list.
    expect(control.className).toMatch(/transition-\[[^\]]*\bscale\b[^\]]*\]/);
  });
});

// Enter motion. `starting:` compiles to `@starting-style`, which jsdom ignores,
// so what is pinned is that each surface carries a starting state, moves on the
// tokens, grows from the right ORIGIN, and drops the movement under reduced
// motion. The focus and a11y behaviour these surfaces already had is covered by
// their own test files, which run unchanged.
const ENTERS = ['starting:opacity-0', 'ease-standard', 'motion-reduce:transition-opacity'];

describe('overlay enter motion', () => {
  it('Popover grows from its top-left anchor', () => {
    render(
      <Popover.Root defaultOpen>
        <Popover.Trigger>Fuel</Popover.Trigger>
        <Popover.Content label="Fuel">Full</Popover.Content>
      </Popover.Root>,
    );
    expect(screen.getByRole('dialog', { name: 'Fuel' })).toHaveClass(
      ...ENTERS,
      'starting:scale-95',
      'origin-top-left',
      'duration-base',
    );
  });

  it('Tooltip grows up out of its trigger, on the fast duration', () => {
    render(
      <Tooltip.Root defaultOpen>
        <Tooltip.Trigger>Fuel</Tooltip.Trigger>
        <Tooltip.Content>Full</Tooltip.Content>
      </Tooltip.Root>,
    );
    expect(screen.getByRole('tooltip')).toHaveClass(
      ...ENTERS,
      'starting:scale-[0.97]',
      'origin-bottom-left',
      'duration-fast',
    );
  });

  it('Dropdown and its sub-menu grow from their anchors', async () => {
    const user = userEvent.setup();
    render(
      <Dropdown.Root defaultOpen>
        <Dropdown.Trigger>Actions</Dropdown.Trigger>
        <Dropdown.Content>
          <Dropdown.Sub>
            <Dropdown.SubTrigger>Move to</Dropdown.SubTrigger>
            <Dropdown.SubContent>
              <Dropdown.Item>Orbit</Dropdown.Item>
            </Dropdown.SubContent>
          </Dropdown.Sub>
        </Dropdown.Content>
      </Dropdown.Root>,
    );
    await user.keyboard('{ArrowRight}');
    for (const menu of screen.getAllByRole('menu')) {
      expect(menu).toHaveClass(...ENTERS, 'starting:scale-95', 'origin-top-left');
    }
    expect(screen.getAllByRole('menu')).toHaveLength(2);
  });

  it('Select and Combobox lists grow down from the field', async () => {
    const user = userEvent.setup();
    const options = [
      { value: 'io', label: 'Io' },
      { value: 'europa', label: 'Europa' },
    ];
    render(
      <>
        <Select options={options} aria-label="District" />
        <Combobox options={options} aria-label="Moon" />
      </>,
    );
    await user.click(screen.getByRole('combobox', { name: 'District' }));
    expect(screen.getByRole('listbox', { name: 'District' })).toHaveClass(
      ...ENTERS,
      'starting:scale-95',
      'origin-top',
    );
    await user.type(screen.getByRole('combobox', { name: 'Moon' }), 'e');
    expect(screen.getByRole('listbox', { name: 'Moon' })).toHaveClass(
      ...ENTERS,
      'starting:scale-95',
      'origin-top',
    );
  });

  it.each([
    ['Dialog', Dialog],
    ['AlertDialog', AlertDialog],
  ] as const)('%s fades and grows from its centre over a fading scrim', async (_name, Modal) => {
    const user = userEvent.setup();
    render(
      <Modal.Root>
        <Modal.Trigger>Open</Modal.Trigger>
        <Modal.Backdrop data-testid="scrim" />
        <Modal.Popup>
          <Modal.Title>Title</Modal.Title>
          <Modal.Close>Close</Modal.Close>
        </Modal.Popup>
      </Modal.Root>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    const popup = screen.getByRole(_name === 'Dialog' ? 'dialog' : 'alertdialog');
    expect(popup).toHaveClass(...ENTERS, 'starting:scale-[0.96]');
    // Centred: no trigger-side origin.
    expect(popup.className).not.toMatch(/\borigin-/);
    expect(screen.getByTestId('scrim')).toHaveClass('starting:opacity-0', 'duration-base');
    // Focus still lands inside, exactly as before the motion.
    expect(popup).toContainElement(document.activeElement as HTMLElement);
  });

  it.each([
    ['left', 'starting:-translate-x-full'],
    ['right', 'starting:translate-x-full'],
    ['top', 'starting:-translate-y-full'],
    ['bottom', 'starting:translate-y-full'],
  ] as const)('Drawer on the %s slides in from that edge', async (side, from) => {
    const user = userEvent.setup();
    render(
      <Drawer.Root side={side}>
        <Drawer.Trigger>Open</Drawer.Trigger>
        <Drawer.Backdrop data-testid="scrim" />
        <Drawer.Panel data-testid="panel">
          <Drawer.Title>Filters</Drawer.Title>
        </Drawer.Panel>
      </Drawer.Root>,
    );
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByTestId('panel')).toHaveClass(
      from,
      'duration-base',
      'ease-standard',
      // Reduced motion: the slide goes, a fade replaces it.
      'motion-reduce:transition-opacity',
      'motion-reduce:starting:opacity-0',
    );
    expect(screen.getByTestId('scrim')).toHaveClass('starting:opacity-0');
  });

  it('Toast rises into the stack', async () => {
    const user = userEvent.setup();
    function Publisher() {
      const toast = useToast();
      return (
        <button type="button" onClick={() => toast.add({ title: 'Jump logged', duration: 0 })}>
          Log
        </button>
      );
    }
    render(
      <Toast.Provider>
        <Publisher />
        <Toast.Viewport />
      </Toast.Provider>,
    );
    await user.click(screen.getByRole('button', { name: 'Log' }));
    const toast = screen.getByText('Jump logged').closest('[role]') as HTMLElement;
    expect(toast).toHaveClass(...ENTERS, 'starting:translate-y-2');
  });

  it('Backdrop fades in rather than carrying a transition that never runs', () => {
    render(<Backdrop open />);
    expect(document.querySelector('[data-state="open"]')).toHaveClass(
      'starting:opacity-0',
      'duration-base',
      'ease-standard',
    );
  });
});
