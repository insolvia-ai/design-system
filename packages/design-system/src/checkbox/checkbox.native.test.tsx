// NATIVE-leaf tests — see button.native.test.tsx for how the `native` vitest
// project resolves './checkbox' to checkbox.native.tsx and renders it through
// react-native-web, the pair a React Native consumer ships on web. These pin the role/state
// wiring (accessibilityRole="checkbox" + aria-checked incl. "mixed") and the
// dark-mode color-resolution regression the whole package tests for.
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { colors } from '@insolvia-ai/tokens';

import { rgb, setPrefersColorScheme } from '../../vitest.native.setup';
import { CheckboxGroup } from '../checkbox-group/checkbox-group';
import { Checkbox } from './checkbox';

describe('Checkbox (native leaf)', () => {
  // Without `useNativeFocusRing` this Pressable fell through to Chrome's blue
  // `outline: auto` under react-native-web while the web leaf drew the package's ring.
  it('draws the design system’s own focus ring on focus', () => {
    setPrefersColorScheme('light');
    render(<Checkbox.Root accessibilityLabel="Ring me" />);
    const control = screen.getByRole('checkbox', { name: 'Ring me' });
    expect(getComputedStyle(control).outlineWidth).not.toBe('1px');

    act(() => control.focus());

    const style = getComputedStyle(control);
    expect(style.outlineWidth).toBe('1px');
    expect(rgb(style.outlineColor)).toEqual(rgb(colors.light.accent));
  });

  it('renders with role checkbox and toggles aria-checked on press', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(<Checkbox.Root aria-label="Flown in combat before" onCheckedChange={onCheckedChange} />);

    const box = screen.getByRole('checkbox', { name: 'Flown in combat before' });
    expect(box).toHaveAttribute('aria-checked', 'false');

    await user.click(box);

    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(box).toHaveAttribute('aria-checked', 'true');
  });

  // The 0.24.4 fix. react-native-web presses a Pressable on Space only for
  // role=button/menuitem, so this role got Enter and not Space until the leaf
  // wired Space itself.
  it('toggles on Space, once per press, without scrolling the page', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(<Checkbox.Root aria-label="Renew automatically" onCheckedChange={onCheckedChange} />);

    const box = screen.getByRole('checkbox', { name: 'Renew automatically' });
    box.focus();

    await user.keyboard(' ');
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(box).toHaveAttribute('aria-checked', 'true');

    await user.keyboard(' ');
    expect(onCheckedChange).toHaveBeenCalledTimes(2);
    expect(box).toHaveAttribute('aria-checked', 'false');

    // `fireEvent` returns false when the default was prevented — Space must
    // not also scroll the window.
    expect(fireEvent.keyDown(box, { key: ' ' })).toBe(false);
    // Auto-repeat from a held key toggles nothing further.
    fireEvent.keyDown(box, { key: ' ', repeat: true });
    expect(onCheckedChange).toHaveBeenCalledTimes(3);
  });

  it('still toggles on Enter, exactly once', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(<Checkbox.Root aria-label="Enter key" onCheckedChange={onCheckedChange} />);

    const box = screen.getByRole('checkbox', { name: 'Enter key' });
    box.focus();
    await user.keyboard('{Enter}');

    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(box).toHaveAttribute('aria-checked', 'true');
  });

  it('Space does nothing when disabled, or when a caller prevented it', () => {
    const onDisabled = vi.fn();
    const onClaimed = vi.fn();

    render(
      <>
        <Checkbox.Root aria-label="Locked" disabled onCheckedChange={onDisabled} />
        <Checkbox.Root
          aria-label="Claimed"
          onCheckedChange={onClaimed}
          {...({ onKeyDown: (e: KeyboardEvent) => e.preventDefault() } as object)}
        />
      </>,
    );

    fireEvent.keyDown(screen.getByRole('checkbox', { name: 'Locked' }), { key: ' ' });
    fireEvent.keyDown(screen.getByRole('checkbox', { name: 'Claimed' }), { key: ' ' });

    expect(onDisabled).not.toHaveBeenCalled();
    expect(onClaimed).not.toHaveBeenCalled();
  });

  it('an empty Indicator draws a check, or a bar when indeterminate', () => {
    render(
      <>
        <Checkbox.Root aria-label="Checked" defaultChecked>
          <Checkbox.Indicator />
        </Checkbox.Root>
        <Checkbox.Root aria-label="Mixed" indeterminate>
          <Checkbox.Indicator />
        </Checkbox.Root>
      </>,
    );

    expect(screen.getByTestId('icon-check')).toBeInTheDocument();
    expect(screen.getByTestId('icon-minus')).toBeInTheDocument();
  });

  it('reports aria-checked="mixed" when indeterminate', () => {
    render(<Checkbox.Root aria-label="Select all systems" indeterminate />);

    const box = screen.getByRole('checkbox', { name: 'Select all systems' });
    expect(box).toHaveAttribute('aria-checked', 'mixed');
  });

  it('a disabled checkbox ignores presses', async () => {
    // react-native-web renders `disabled` as `pointer-events: none` (a div,
    // not a real `<button disabled>`), which user-event's default pointer
    // check already refuses to click — that refusal IS proof of disablement,
    // but bypassing it here also proves RN's own `usePressEvents` swallows
    // the press, not just the browser's cursor styling.
    const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
    const onCheckedChange = vi.fn();

    render(<Checkbox.Root aria-label="Locked" disabled onCheckedChange={onCheckedChange} />);

    const box = screen.getByRole('checkbox', { name: 'Locked' });
    expect(box).toHaveAttribute('aria-disabled', 'true');

    await user.click(box);

    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it('inside a CheckboxGroup, a value-bearing checkbox toggles group membership', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <CheckboxGroup.Root defaultValue={[]} onValueChange={onValueChange}>
        <Checkbox.Root aria-label="Cargo" value="cargo" />
      </CheckboxGroup.Root>,
    );

    const box = screen.getByRole('checkbox', { name: 'Cargo' });
    await user.click(box);

    expect(onValueChange).toHaveBeenCalledWith(['cargo']);
  });

  // The 0.2.1 regression: every native leaf baked in `colors.light` at module
  // load, so a dark-mode app rendered light design-system surfaces. Colors
  // must resolve from the scheme at render time.
  it('resolves dark colors for a checked box when the OS scheme is dark', () => {
    setPrefersColorScheme('dark');

    render(<Checkbox.Root aria-label="Dark mode check" defaultChecked />);

    const box = screen.getByRole('checkbox', { name: 'Dark mode check' });
    expect(rgb(box.style.backgroundColor)).toEqual(rgb(colors.dark.primary));
  });
});
