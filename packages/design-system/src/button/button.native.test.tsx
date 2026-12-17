// NATIVE-leaf tests. They run in the vitest `native` project, whose resolver
// is Metro's view of the package (native-first extensions, react-native
// aliased to react-native-web), so the extensionless './button' below lands on
// button.native.tsx and renders through the same react-native-web a React Native
// consumer ships on web. Assertions are made on the DOM it emits.
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Animated } from 'react-native';
import { describe, expect, it, vi } from 'vitest';

import { colors, radii } from '@insolvia-ai/tokens';

import { rgb, setPrefersColorScheme, setPrefersReducedMotion } from '../../vitest.native.setup';
import { ThemeProvider } from '../lib/theme';
import { Button } from './button';

// Hugs its content WITHOUT `alignSelf`, which would also override a row
// parent's `alignItems` (react-native-web: `width: fit-content`).
function expectHugs(element: HTMLElement) {
  expect(element).toHaveStyle({ width: 'fit-content' });
  expect(element).not.toHaveStyle({ alignSelf: 'flex-start' });
}

describe('Button (native leaf)', () => {
  it('renders as a button and fires onPress', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();

    render(<Button onPress={onPress}>Join the waitlist</Button>);

    const button = screen.getByRole('button', { name: 'Join the waitlist' });
    await user.click(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  // The RENDERED proof for the radius seam. Before it, `borderRadius` was baked
  // into this leaf's `StyleSheet.create` block at module load, so a provider
  // could not reach it and a React Native consumer could not re-round a single
  // component — while a web consumer moved every corner with one
  // `--radius-md`. The unit tests in lib/theme.native.test.tsx pin the
  // resolver; this pins that a leaf actually applies it.
  // `borderTopLeftRadius`, not `borderRadius`: react-native-web expands the
  // shorthand into all four longhands, so the shorthand property reads empty.
  it('draws the token radius with no provider', () => {
    render(<Button>Join the waitlist</Button>);

    const button = screen.getByRole('button', { name: 'Join the waitlist' });
    expect(button.style.borderTopLeftRadius).toBe(`${radii.pill}px`);
  });

  it('stays a pill under a ThemeProvider — a pill is a shape, not a corner', () => {
    render(
      <ThemeProvider theme={{ radii: { md: 12 } }}>
        <Button>Join the waitlist</Button>
      </ThemeProvider>,
    );

    const button = screen.getByRole('button', { name: 'Join the waitlist' });
    expect(button.style.borderTopLeftRadius).toBe(`${radii.pill}px`);
  });

  it('resolves light colors when the OS scheme is light', () => {
    render(<Button>Join the waitlist</Button>);

    const button = screen.getByRole('button', { name: 'Join the waitlist' });
    expect(rgb(button.style.backgroundColor)).toEqual(rgb(colors.light.primary));
  });

  // The 0.2.1 regression: every native leaf baked in `colors.light` at module
  // load, so a dark-mode app rendered light design-system surfaces. Colors
  // must resolve from the scheme at render time.
  it('resolves dark colors when the OS scheme is dark', () => {
    setPrefersColorScheme('dark');

    render(<Button>Join the waitlist</Button>);

    const button = screen.getByRole('button', { name: 'Join the waitlist' });
    expect(rgb(button.style.backgroundColor)).toEqual(rgb(colors.dark.primary));
  });

  // lib/native-focus.native.ts exists because an unringed native control falls
  // through to Chrome's blue outline under react-native-web. The migration that
  // introduced it reached the text inputs only, so every Pressable — this one
  // included — kept the browser's ring while its web leaf drew the package's.
  // Keyboard focus only, as the web leaf's `focus-visible:` ring.
  it('draws no ring when a pointer press focused it', async () => {
    const user = userEvent.setup();
    render(<Button>Join the waitlist</Button>);
    const button = screen.getByRole('button', { name: 'Join the waitlist' });
    await user.click(button);
    expect(button).toHaveFocus();
    expect(getComputedStyle(button).outlineWidth).not.toBe('1px');
    await user.keyboard('{Shift}');
    act(() => button.blur());
    act(() => button.focus());
    expect(getComputedStyle(button).outlineWidth).toBe('1px');
  });

  it('draws the design system’s OWN focus ring, not the browser default', () => {
    setPrefersColorScheme('light');
    render(<Button>Join the waitlist</Button>);

    const button = screen.getByRole('button', { name: 'Join the waitlist' });
    expect(getComputedStyle(button).outlineWidth).not.toBe('1px');

    act(() => button.focus());

    const style = getComputedStyle(button);
    expect(style.outlineWidth).toBe('1px');
    expect(style.outlineOffset).toBe('2px');
    expect(rgb(style.outlineColor)).toEqual(rgb(colors.light.accent));
  });

  // Chrome drops focus from a button that turns disabled without firing blur,
  // so a click that disabled its own button left the ring on after it
  // re-enabled ("Add another pair" in Humbugg).
  it('forgets focus when disabled, so no ring survives re-enabling', () => {
    const { rerender } = render(<Button>Add another pair</Button>);
    const button = screen.getByRole('button', { name: 'Add another pair' });
    act(() => button.focus());
    expect(getComputedStyle(button).outlineWidth).toBe('1px');

    rerender(<Button disabled>Add another pair</Button>);
    expect(getComputedStyle(button).outlineWidth).not.toBe('1px');

    rerender(<Button>Add another pair</Button>);
    expect(getComputedStyle(button).outlineWidth).not.toBe('1px');
  });

  // A React Native parent defaults to `alignItems: 'stretch'`, so a button in an
  // ordinary column View stretched edge to edge while the web leaf — which
  // carries `inline-flex` — hugged its label. Same family as the 0.12.2
  // Popover/Tooltip collapse: a native leaf declaring nothing on an axis and
  // inheriting the parent's answer.
  it('shrink-wraps rather than filling its parent', () => {
    render(<Button>Join the waitlist</Button>);

    expectHugs(screen.getByRole('button', { name: 'Join the waitlist' }));
  });

  // The RENDERED proof for the body-family seam, on the control a consumer
  // sees most. Before 0.21.0 this label set no family at all and
  // `ThemeProvider` refused `fonts.body`, so a React Native consumer branding
  // its body face got every Button in the platform sans beside its own copy
  // in the brand face. The default has to stay the absence of a family —
  // that is the first assertion — or the seam would restyle every app that
  // never asked.
  it('sets no body family on its label with no provider', () => {
    render(<Button>Join the waitlist</Button>);

    expect(screen.getByText('Join the waitlist').style.fontFamily).toBe('');
  });

  it('takes its label family from a ThemeProvider above it', () => {
    render(
      <ThemeProvider theme={{ fonts: { body: 'BrandSans' } }}>
        <Button>Join the waitlist</Button>
      </ThemeProvider>,
    );

    expect(screen.getByText('Join the waitlist').style.fontFamily).toBe('BrandSans');
  });

  // Press feedback: a slight shrink on top of the opacity dip, on an
  // AnimatedPressable — which takes no function `style`, so the press state a
  // caller's style function reads is tracked by the leaf. The mock Animated
  // under test runs to the end at once; the spy is what shows a shrink started.
  it('shrinks while pressed and still runs the caller’s press handlers', async () => {
    const timing = vi.spyOn(Animated, 'timing');
    const onPressIn = vi.fn();
    const onPressOut = vi.fn();
    const seen: boolean[] = [];
    const user = userEvent.setup();
    render(
      <Button
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={({ pressed }) => {
          seen.push(pressed);
          return null;
        }}
      >
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });

    await user.pointer({ keys: '[MouseLeft>]', target: button });
    // react-native-web holds press-in back by its default 50ms press delay.
    await waitFor(() =>
      expect(timing).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: 0.97, useNativeDriver: true }),
      ),
    );
    expect(button.style.opacity).toBe('0.9');
    expect(seen.at(-1)).toBe(true);

    await user.pointer({ keys: '[/MouseLeft]', target: button });
    expect(timing).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1 }),
    );
    expect(button.style.opacity).toBe('1');
    expect(seen.at(-1)).toBe(false);
    expect(onPressIn).toHaveBeenCalledTimes(1);
    expect(onPressOut).toHaveBeenCalledTimes(1);
    timing.mockRestore();
  });

  it('keeps the opacity dip but does not shrink under reduce motion', async () => {
    setPrefersReducedMotion(true);
    const timing = vi.spyOn(Animated, 'timing');
    const user = userEvent.setup();
    render(<Button>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });

    await user.pointer({ keys: '[MouseLeft>]', target: button });

    await waitFor(() => expect(button.style.opacity).toBe('0.9'));
    expect(timing).not.toHaveBeenCalled();
    expect(button.style.transform).toBe('scale(1)');
    timing.mockRestore();
  });

  // The native half of the busy contract: announced busy, presses ignored, and
  // the label kept as the name rather than swapped for the spinner.
  it('goes busy: announced, inert, and still named by its label', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();

    render(
      <Button loading onPress={onPress}>
        Save
      </Button>,
    );

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    // Still reachable: `disabled` would have taken it out of the tab order.
    expect(button).toHaveAttribute('tabindex', '0');

    await user.click(button);
    expect(onPress).not.toHaveBeenCalled();

    expect(screen.getByText('Save')).toHaveStyle({ opacity: '0' });
    // Decorative: hidden from the tree, so not read into the button's name.
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('keeps its fill rather than fading like a disabled button', () => {
    render(<Button loading>Save</Button>);

    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toHaveStyle({ opacity: '1' });
    expect(rgb(button.style.backgroundColor)).toEqual(rgb(colors.light.primary));
  });

  it('carries no busy state when idle', () => {
    render(<Button>Save</Button>);

    expect(screen.getByRole('button', { name: 'Save' })).not.toHaveAttribute('aria-busy');
  });

  // Loading turns the press scale off with the press: a busy button that
  // shrank under the finger would promise an action it is ignoring.
  it('does not shrink or dip while loading', async () => {
    const timing = vi.spyOn(Animated, 'timing');
    const user = userEvent.setup();
    render(<Button loading>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });

    await user.pointer({ keys: '[MouseLeft>]', target: button });
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(timing).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0.97 }),
    );
    expect(button.style.opacity).toBe('1');
    expect(button.style.transform).toBe('scale(1)');
    await user.pointer({ keys: '[/MouseLeft]', target: button });
    timing.mockRestore();
  });
  // Expo's typings make `hovered` and `focused` required on Pressable's
  // callback state (typecheck/expo-react-native-web.d.ts), and react-native-web
  // passes them — so the leaf tracks both alongside `pressed`.
  it('hands the caller’s style function hovered and focused too', async () => {
    const seen: { pressed: boolean; hovered?: boolean; focused?: boolean }[] = [];
    const spy = (state: { pressed: boolean; hovered?: boolean; focused?: boolean }) => {
      seen.push(state);
      return null;
    };
    const handlers = { onFocus: vi.fn(), onHoverIn: vi.fn() };
    const user = userEvent.setup();
    render(
      <Button {...handlers} style={spy}>
        Save
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Save' });

    expect(seen.at(-1)).toEqual({ pressed: false, hovered: false, focused: false });
    await user.hover(button);
    await waitFor(() => expect(seen.at(-1)?.hovered).toBe(true));
    await user.unhover(button);
    await waitFor(() => expect(seen.at(-1)?.hovered).toBe(false));
    act(() => button.focus());
    await waitFor(() => expect(seen.at(-1)?.focused).toBe(true));
    expect(handlers.onFocus).toHaveBeenCalled();
    expect(handlers.onHoverIn).toHaveBeenCalled();
  });

  // The web leaf's `whitespace-nowrap`: in a column narrower than the label,
  // this leaf's label wrapped onto a second line inside the fixed height.
  it('keeps a non-wrapping label on one line and lets a `wrap` one shrink', () => {
    render(
      <>
        <Button>Confirm — delete 54 files</Button>
        <Button wrap>Delete 54 files</Button>
      </>,
    );

    expect(screen.getByText('Confirm — delete 54 files')).toHaveStyle({ flexShrink: '0' });
    expect(screen.getByText('Delete 54 files')).toHaveStyle({ flexShrink: '1' });
  });

  // The web leaf's `shadow-button`, on the two filled intents only.
  it('lifts the filled intents with the button shadow', () => {
    render(
      <>
        <Button intent="primary">Save</Button>
        <Button intent="secondary">Cancel</Button>
      </>,
    );

    expect(getComputedStyle(screen.getByRole('button', { name: 'Save' })).boxShadow).not.toBe('');
    expect(getComputedStyle(screen.getByRole('button', { name: 'Cancel' })).boxShadow).toBe('');
  });
});
