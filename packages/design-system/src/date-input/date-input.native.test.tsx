// NATIVE-leaf tests, run in the vitest `native` project. This leaf carries the
// Field association AND the `controlOpen` handshake that keeps an open picker
// from painting underneath the form below it — the 0.7.1 bug, which every test
// in this package passed while it was shipping.
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { View } from 'react-native';
import { describe, expect, it, vi } from 'vitest';

import { colors } from '@insolvia-ai/tokens';

import { rgb, setPrefersColorScheme } from '../../vitest.native.setup';
import { Field } from '../field';
import { DateInput } from './date-input';

describe('DateInput (native leaf)', () => {
  it('emits a text field and a button that names the mode', () => {
    render(<DateInput aria-label="Date of birth" />);
    expect(screen.getByRole('textbox', { name: 'Date of birth' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Choose a date' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('masks as the user types', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateInput aria-label="Date" onValueChange={onValueChange} />);

    await user.type(screen.getByRole('textbox'), '20190214');
    expect(screen.getByRole('textbox')).toHaveValue('2019-02-14');
    expect(onValueChange).toHaveBeenLastCalledWith('2019-02-14', 'valid');
  });

  it('opens the picker on the button and writes a pick back into the field', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateInput aria-label="Date" today="2026-03-11" onValueChange={onValueChange} />);

    await user.click(screen.getByRole('button', { name: 'Choose a date' }));
    const picker = within(screen.getByRole('dialog'));
    expect(picker.getByText('11 Mar 2026')).toBeTruthy();

    await user.click(
      within(picker.getByRole('listbox', { name: 'Day' })).getByRole('option', { name: '19' }),
    );
    expect(onValueChange).toHaveBeenLastCalledWith('2026-03-19', 'valid');
    expect(screen.getByRole('textbox')).toHaveValue('2026-03-19');
  });

  it('portals the open picker out of every consumer stacking context', async () => {
    // react-native-web makes every wrapper View a stacking context, so no
    // elevation set inside this component — or the enclosing Field — could
    // lift the picker past a sibling of whatever wrapper a consumer added.
    // In a browser the surface therefore renders as a child of document.body;
    // src/lib/overlay-portal.native.ts owns the mechanism. Select's native
    // suite pins the inline (real native) route for both components.
    const user = userEvent.setup();
    render(
      <View testID="consumer-wrapper">
        <DateInput aria-label="Date" today="2026-03-11" />
      </View>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose a date' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.parentElement).toBe(document.body);
    expect(screen.getByTestId('consumer-wrapper')).not.toContainElement(dialog);
  });

  // Both of these were reachable in a browser and only there, which is where a
  // React Native consumer's users actually meet this leaf: the picker had no
  // press-outside dismissal at all, and Escape was bound to the TEXT FIELD, so
  // the picker you opened with the button — focus on the button — could not be
  // dismissed by the keyboard either. The two together left the button the only
  // way out of an open picker.
  it('closes on a press outside', async () => {
    const user = userEvent.setup();
    render(
      <>
        <DateInput aria-label="Date" today="2026-03-11" />
        <button type="button">Elsewhere</button>
      </>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose a date' }));
    expect(screen.getByRole('dialog')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Elsewhere' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps the picker open for a press on the PORTALED surface', async () => {
    // The regression the outside listener could so easily have been: the
    // surface is a child of document.body, not of the root, so a root-only
    // `contains` check reads every press on the wheels as a press outside and
    // closes the picker before the pick lands.
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<DateInput aria-label="Date" today="2026-03-11" onValueChange={onValueChange} />);

    await user.click(screen.getByRole('button', { name: 'Choose a date' }));
    const picker = within(screen.getByRole('dialog'));
    await user.click(
      within(picker.getByRole('listbox', { name: 'Day' })).getByRole('option', { name: '19' }),
    );

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(onValueChange).toHaveBeenLastCalledWith('2026-03-19', 'valid');
  });

  it('closes on Escape from the BUTTON, which is what opened it', async () => {
    const user = userEvent.setup();
    render(<DateInput aria-label="Date" today="2026-03-11" />);

    const button = screen.getByRole('button', { name: 'Choose a date' });
    await user.click(button);
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(document.activeElement).toBe(button);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes on Escape from the text field too', async () => {
    const user = userEvent.setup();
    render(<DateInput aria-label="Date" today="2026-03-11" />);

    await user.click(screen.getByRole('button', { name: 'Choose a date' }));
    act(() => screen.getByRole('textbox').focus());
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('tells an enclosing Field its picker is open, so the Field can elevate itself', async () => {
    // React Native gives every View its own stacking context, so this leaf's
    // own zIndex can only order it against ITS siblings — never past the Field
    // wrapping it. Without this handshake the open picker paints underneath
    // whatever follows the Field, which is exactly 0.7.1 — on a real native
    // device, where the surface renders inline. In a browser the surface
    // portals out (test above) and this handshake is merely harmless; it is
    // still signalled, so this asserts it keeps working.
    const user = userEvent.setup();
    render(
      <Field.Root>
        <Field.Label>Starts</Field.Label>
        <DateInput today="2026-03-11" />
      </Field.Root>,
    );

    const fieldRoot = screen.getByText('Starts').parentElement as HTMLElement;
    const zBefore = getComputedStyle(fieldRoot).zIndex;

    await user.click(screen.getByRole('button', { name: 'Choose a date' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(getComputedStyle(fieldRoot).zIndex).not.toBe(zBefore);
  });

  it('takes its name and invalid state from an enclosing Field', () => {
    render(
      <Field.Root name="dob" invalid>
        <Field.Label>Date of birth</Field.Label>
        <DateInput />
        <Field.Error>Pick a date</Field.Error>
      </Field.Root>,
    );

    const field = screen.getByRole('textbox', { name: 'Date of birth' });
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('resolves its border at RENDER time, so it follows the scheme', () => {
    // 0.2.1 shipped every native leaf reading `colors.light` at module load,
    // and every surface stayed light inside a dark app.
    setPrefersColorScheme('dark');
    render(<DateInput aria-label="Date" />);
    expect(rgb(getComputedStyle(screen.getByRole('textbox')).borderTopColor)).toEqual(
      rgb(colors.dark.fieldLine),
    );
  });

  // `props` is spread LAST onto the TextInput, so a caller's `onFocus` left in
  // there replaced the ring wiring outright: their handler ran and the ring
  // never turned on. Pulled out of the rest object, both happen.
  it('runs a caller’s own onFocus AND still draws the ring', () => {
    setPrefersColorScheme('light');
    const onFocus = vi.fn();
    render(<DateInput aria-label="Date" onFocus={onFocus} />);

    const field = screen.getByRole('textbox', { name: 'Date' });
    act(() => field.focus());

    expect(onFocus).toHaveBeenCalledTimes(1);
    const style = getComputedStyle(field);
    expect(style.outlineWidth).toBe('1px');
    expect(rgb(style.outlineColor)).toEqual(rgb(colors.light.accent));
  });

  // 0.23.0 and 0.23.0 both, on one control: the picker button carried no
  // `useNativeFocusRing` at all, so a keyboard user tabbing off the field got
  // the BROWSER's ring on it under react-native-web — `outline-style: auto`,
  // in the colour the host OS picked, while the web leaf's button drew this
  // package's own. Two controls, two rings, because a hook instance holds a
  // single boolean.
  describe('the picker button draws the design system’s OWN focus ring', () => {
    it('rings the button, in the active scheme’s accent', () => {
      setPrefersColorScheme('light');
      render(<DateInput aria-label="Date" />);

      const button = screen.getByRole('button', { name: 'Choose a date' });
      expect(getComputedStyle(button).outlineWidth).not.toBe('1px');

      act(() => button.focus());

      const style = getComputedStyle(button);
      expect(style.outlineStyle).toBe('solid');
      expect(style.outlineWidth).toBe('1px');
      expect(style.outlineOffset).toBe('2px');
      expect(rgb(style.outlineColor)).toEqual(rgb(colors.light.accent));
    });

    it('resolves the ring colour from the active scheme', () => {
      setPrefersColorScheme('dark');
      render(<DateInput aria-label="Date" />);

      const button = screen.getByRole('button', { name: 'Choose a date' });
      act(() => button.focus());

      expect(rgb(getComputedStyle(button).outlineColor)).toEqual(rgb(colors.dark.accent));
    });

    it('rings only the control that has focus, never both', () => {
      setPrefersColorScheme('light');
      render(<DateInput aria-label="Date" />);

      const field = screen.getByRole('textbox', { name: 'Date' });
      const button = screen.getByRole('button', { name: 'Choose a date' });

      act(() => button.focus());
      expect(getComputedStyle(button).outlineWidth).toBe('1px');
      expect(getComputedStyle(field).outlineWidth).not.toBe('1px');

      act(() => field.focus());
      expect(getComputedStyle(field).outlineWidth).toBe('1px');
      expect(getComputedStyle(button).outlineWidth).not.toBe('1px');
    });
  });
});
