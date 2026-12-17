// NATIVE-leaf tests — see button.native.test.tsx for how the `native` vitest
// project resolves './switch' to switch.native.tsx and renders it through
// react-native-web, the pair a React Native consumer ships on web. `aria-checked`/
// `aria-disabled` are asserted directly (not `accessibilityState`) because
// that is what actually reaches the DOM through react-native-web — see the
// header comment in switch.native.tsx for why.
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Animated } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { colors } from '@insolvia-ai/tokens';

import { rgb, setPrefersColorScheme, setPrefersReducedMotion } from '../../vitest.native.setup';
import { Switch } from './switch';

describe('Switch (native leaf)', () => {
  // Without `useNativeFocusRing` this Pressable fell through to Chrome's blue
  // `outline: auto` under react-native-web while the web leaf drew the package's ring.
  it('draws the design system’s own focus ring on focus', () => {
    setPrefersColorScheme('light');
    render(<Switch.Root accessibilityLabel="Ring me" />);
    const control = screen.getByRole('switch', { name: 'Ring me' });
    expect(getComputedStyle(control).outlineWidth).not.toBe('1px');

    act(() => control.focus());

    const style = getComputedStyle(control);
    expect(style.outlineWidth).toBe('1px');
    expect(rgb(style.outlineColor)).toEqual(rgb(colors.light.accent));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders as a switch and fires onCheckedChange on press', async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <Switch.Root onCheckedChange={onCheckedChange}>
        <Switch.Thumb />
      </Switch.Root>,
    );

    const toggle = screen.getByRole('switch');
    expect(toggle).toHaveAttribute('aria-checked', 'false');

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it('marks a disabled switch and never toggles it', () => {
    // react-native-web renders `disabled` as `pointer-events: none` (a div,
    // not a real `<button disabled>`), which userEvent's pointer-events check
    // refuses to click outright — that refusal already proves disablement,
    // but it also stops us from proving RN's own press handling swallows the
    // press rather than just the browser's cursor styling. `fireEvent.click`
    // bypasses the pointer-events guard the same way collapsible's disabled
    // test does, so the assertion below is on the handler, not the guard.
    const onCheckedChange = vi.fn();

    render(
      <Switch.Root disabled onCheckedChange={onCheckedChange}>
        <Switch.Thumb />
      </Switch.Root>,
    );

    const toggle = screen.getByRole('switch');
    expect(toggle).toHaveAttribute('aria-disabled', 'true');

    fireEvent.click(toggle);

    expect(onCheckedChange).not.toHaveBeenCalled();
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });

  // The 0.2.1 regression: every native leaf baked in `colors.light` at module
  // load, so a dark-mode app rendered light design-system surfaces. Colors
  // must resolve from the scheme at render time.
  it('resolves dark colors for the checked track when the OS scheme is dark', () => {
    setPrefersColorScheme('dark');

    render(
      <Switch.Root defaultChecked>
        <Switch.Thumb />
      </Switch.Root>,
    );

    const toggle = screen.getByRole('switch');
    expect(rgb(toggle.style.backgroundColor)).toEqual(rgb(colors.dark.primary));
  });

  // The web leaf's thumb transitions; this one used to snap. The mock Animated
  // under test runs to the end at once, so what is observable is that a
  // slide STARTED and where the thumb came to rest.
  it('slides the thumb across when toggled', async () => {
    const user = userEvent.setup();
    render(
      <Switch.Root>
        <Switch.Thumb />
      </Switch.Root>,
    );
    const toggle = screen.getByRole('switch');
    const thumb = toggle.firstElementChild as HTMLElement;
    expect(thumb.style.transform).toBe('translateX(2px)');
    const timing = vi.spyOn(Animated, 'timing');

    await user.click(toggle);

    expect(timing).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 22, useNativeDriver: true }),
    );
    expect(thumb.style.transform).toBe('translateX(22px)');
  });

  it('moves the thumb without animating under reduce motion', async () => {
    setPrefersReducedMotion(true);
    const user = userEvent.setup();
    render(
      <Switch.Root>
        <Switch.Thumb />
      </Switch.Root>,
    );
    const toggle = screen.getByRole('switch');
    const timing = vi.spyOn(Animated, 'timing');

    await user.click(toggle);

    expect(timing).not.toHaveBeenCalled();
    expect((toggle.firstElementChild as HTMLElement).style.transform).toBe('translateX(22px)');
  });
});
