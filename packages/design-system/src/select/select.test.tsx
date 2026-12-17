import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Field } from '../field';
import { Select } from './select';
import type { SelectOption } from './select.props';

const DISTRICTS: SelectOption[] = [
  { value: 'ak', label: 'Alaska' },
  { value: 'az', label: 'Arizona' },
  { value: 'ca', label: 'California', disabled: true },
  { value: 'nj', label: 'New Jersey' },
  { value: 'ny', label: 'New York' },
];

const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('combobox'));
  return screen.getByRole('listbox');
};

describe('Select', () => {
  it('shows the placeholder until something is chosen', () => {
    render(<Select options={DISTRICTS} placeholder="Choose a district" aria-label="District" />);
    expect(screen.getByRole('combobox')).toHaveTextContent('Choose a district');
  });

  it('renders the selected option label, not its value', () => {
    render(<Select options={DISTRICTS} value="nj" aria-label="District" />);
    expect(screen.getByRole('combobox')).toHaveTextContent('New Jersey');
  });

  it('exposes the collapsed combobox state before it is opened', () => {
    render(<Select options={DISTRICTS} aria-label="District" />);
    const combobox = screen.getByRole('combobox');
    expect(combobox).toHaveAttribute('aria-expanded', 'false');
    expect(combobox).toHaveAttribute('aria-haspopup', 'listbox');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('opens on click and lists every option', async () => {
    const user = userEvent.setup();
    render(<Select options={DISTRICTS} aria-label="District" />);
    await open(user);
    expect(screen.getAllByRole('option')).toHaveLength(DISTRICTS.length);
    expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'true');
  });

  it('commits the clicked option and closes', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Select options={DISTRICTS} onValueChange={onValueChange} aria-label="District" />);
    await open(user);
    await user.click(screen.getByRole('option', { name: 'New York' }));
    expect(onValueChange).toHaveBeenCalledWith('ny');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('combobox')).toHaveTextContent('New York');
  });

  it('marks only the committed option aria-selected', async () => {
    const user = userEvent.setup();
    render(<Select options={DISTRICTS} value="nj" aria-label="District" />);
    await open(user);
    expect(screen.getByRole('option', { name: 'New Jersey' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('option', { name: 'New York' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  // jsdom has no :focus-visible and no paint, so this can only pin the CLASS —
  // which is the whole mechanism here. The native leaf rings from its own
  // onFocus, so a mouse-opened Select ringed brass on native and bare on web
  // until the trigger started ringing on `open` too.
  it('rings the trigger while the list is open, not only on keyboard focus', async () => {
    const user = userEvent.setup();
    render(<Select options={DISTRICTS} aria-label="District" />);
    const combobox = screen.getByRole('combobox');
    expect(combobox).not.toHaveClass('ring-accent');
    await open(user);
    expect(combobox).toHaveClass('ring-1', 'ring-accent', 'ring-offset-2', 'ring-offset-bg');
    await user.keyboard('{Escape}');
    expect(combobox).not.toHaveClass('ring-accent');
  });

  it('will not commit a disabled option', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Select options={DISTRICTS} onValueChange={onValueChange} aria-label="District" />);
    await open(user);
    await user.click(screen.getByRole('option', { name: 'California' }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  describe('keyboard', () => {
    it('opens with ArrowDown and commits with Enter', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Select options={DISTRICTS} onValueChange={onValueChange} aria-label="District" />);
      await user.tab();
      await user.keyboard('{ArrowDown}');
      expect(screen.getByRole('listbox')).toBeTruthy();
      await user.keyboard('{ArrowDown}{Enter}');
      expect(onValueChange).toHaveBeenCalledWith('az');
    });

    it('skips a disabled option while arrowing', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Select options={DISTRICTS} onValueChange={onValueChange} aria-label="District" />);
      await user.tab();
      // ak -> az -> (California disabled) -> nj
      await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');
      expect(onValueChange).toHaveBeenCalledWith('nj');
    });

    it('points aria-activedescendant at an option that actually exists', async () => {
      const user = userEvent.setup();
      render(<Select options={DISTRICTS} aria-label="District" />);
      await user.tab();
      await user.keyboard('{ArrowDown}');
      const id = screen.getByRole('combobox').getAttribute('aria-activedescendant');
      expect(id).toBeTruthy();
      expect(document.getElementById(id!)).toBe(screen.getByRole('option', { name: 'Alaska' }));
    });

    it('drops aria-activedescendant when closed, so it never dangles', async () => {
      const user = userEvent.setup();
      render(<Select options={DISTRICTS} aria-label="District" />);
      await user.tab();
      await user.keyboard('{ArrowDown}{Escape}');
      expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-activedescendant');
    });

    it('closes on Escape without committing', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Select options={DISTRICTS} onValueChange={onValueChange} aria-label="District" />);
      await user.tab();
      await user.keyboard('{ArrowDown}{ArrowDown}{Escape}');
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('jumps to the ends with Home and End', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Select options={DISTRICTS} onValueChange={onValueChange} aria-label="District" />);
      await user.tab();
      await user.keyboard('{ArrowDown}{End}{Enter}');
      expect(onValueChange).toHaveBeenCalledWith('ny');
    });

    it('reaches a multi-word label by typing through the space', async () => {
      // The space in "New Jersey" must extend the typeahead buffer rather than
      // committing whatever is highlighted — the regression this guards.
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Select options={DISTRICTS} onValueChange={onValueChange} aria-label="District" />);
      await user.tab();
      await user.keyboard('{ArrowDown}');
      await user.keyboard('new j');
      await user.keyboard('{Enter}');
      expect(onValueChange).toHaveBeenCalledWith('nj');
    });

    it('commits directly when typing at a closed combobox', async () => {
      const user = userEvent.setup();
      const onValueChange = vi.fn();
      render(<Select options={DISTRICTS} onValueChange={onValueChange} aria-label="District" />);
      await user.tab();
      await user.keyboard('ari');
      expect(onValueChange).toHaveBeenCalledWith('az');
      expect(screen.queryByRole('listbox')).toBeNull();
    });
  });

  describe('inside a Field', () => {
    it('is named by the field label', () => {
      render(
        <Field.Root>
          <Field.Label>Destination system</Field.Label>
          <Select options={DISTRICTS} />
        </Field.Root>,
      );
      expect(screen.getByRole('combobox', { name: 'Destination system' })).toBeTruthy();
    });

    it('takes the field description and invalid state', () => {
      render(
        <Field.Root invalid>
          <Field.Label>Destination system</Field.Label>
          <Select options={DISTRICTS} />
          <Field.Error>A destination system is required.</Field.Error>
        </Field.Root>,
      );
      const combobox = screen.getByRole('combobox');
      expect(combobox).toHaveAttribute('aria-invalid', 'true');
      expect(combobox).toHaveAccessibleDescription('A destination system is required.');
    });

    it('submits under the field name without being asked twice', () => {
      const { container } = render(
        <Field.Root name="district">
          <Field.Label>Destination system</Field.Label>
          <Select options={DISTRICTS} value="ny" />
        </Field.Root>,
      );
      const hidden = container.querySelector('input[type="hidden"]');
      expect(hidden).toHaveAttribute('name', 'district');
      expect(hidden).toHaveValue('ny');
    });
  });

  it('renders no hidden input when there is nothing to submit', () => {
    const { container } = render(<Select options={DISTRICTS} aria-label="District" />);
    expect(container.querySelector('input[type="hidden"]')).toBeNull();
  });

  it('cannot be opened while disabled', async () => {
    const user = userEvent.setup();
    render(<Select options={DISTRICTS} disabled aria-label="District" />);
    await user.click(screen.getByRole('combobox'));
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  // The bug this pins: a flex item's `min-width` defaults to `auto`, which is
  // its own content's width, so the label span refused to shrink and pushed
  // the trigger — and everything constraining it — wider than asked. A `w-28`
  // cap was silently ignored, and a toolbar that fitted at desktop width
  // wrapped a control onto a second line on a phone. The ellipsis was always
  // here; the box it had to elide inside was not.
  it('lets the trigger label shrink inside a width-constrained parent', () => {
    render(<Select options={DISTRICTS} defaultValue="ny" aria-label="District" />);

    const label = screen.getByText('New York');
    expect(label).toHaveClass('truncate');
    expect(label).toHaveClass('min-w-0');
    // And the span that pairs it with an option's icon, or the label could
    // shrink only as far as that wrapper's own content width.
    expect(label.parentElement).toHaveClass('min-w-0');
  });
});

describe('Select — option icons', () => {
  const PEOPLE: SelectOption[] = [
    { value: 'a', label: 'Ada', icon: <span data-testid="icon-a">A</span> },
    { value: 'b', label: 'Bo' },
  ];

  it('draws the chosen option’s icon on the trigger, hidden from the accessible name', () => {
    render(<Select options={PEOPLE} value="a" aria-label="Person" />);
    const icon = screen.getByTestId('icon-a');
    expect(screen.getByRole('combobox')).toContainElement(icon);
    expect(icon.parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('names each option by its label alone, icon or not', async () => {
    const user = userEvent.setup();
    render(<Select options={PEOPLE} aria-label="Person" />);
    await user.click(screen.getByRole('combobox'));
    expect(screen.getByRole('option', { name: 'Ada' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Bo' })).toBeTruthy();
  });

  it('chip variant is a borderless content-width pill and still a named combobox', () => {
    render(<Select variant="chip" options={DISTRICTS} aria-label="District" />);
    const chip = screen.getByRole('combobox', { name: 'District' });
    expect(chip).toHaveClass('rounded-pill', 'bg-secondary', 'compact:h-7', 'border-transparent');
    expect(chip).not.toHaveClass('w-full');
    expect(chip).not.toHaveClass('border-field-line');
  });
});
