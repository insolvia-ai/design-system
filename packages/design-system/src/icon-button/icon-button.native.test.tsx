// NATIVE-leaf tests. They run in the vitest `native` project, whose resolver
// is Metro's view of the package (native-first extensions, react-native
// aliased to react-native-web), so the extensionless './icon-button' below
// lands on icon-button.native.tsx and renders through the same
// react-native-web a React Native consumer ships on web.
//
// `aria-pressed` rather than `accessibilityState` is what these assert, for
// the reason toggle.native.tsx measured against this repo's pinned
// react-native-web: it does not flatten `accessibilityState` into any `aria-*`
// attribute, so the state exists only if the leaf also forwards the ARIA prop.
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';
import { Animated, Text } from 'react-native';
import { describe, expect, it, vi } from 'vitest';

import { colors } from '@insolvia-ai/tokens';

import { rgb, setPrefersColorScheme, setPrefersReducedMotion } from '../../vitest.native.setup';
import { IconButton } from './icon-button';

const Glyph = () => <Text>×</Text>;

describe('IconButton (native leaf)', () => {
  it('takes its accessible name from label and fires onPress', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();

    render(
      <IconButton label="Dismiss" onPress={onPress}>
        <Glyph />
      </IconButton>,
    );

    const button = screen.getByRole('button', { name: 'Dismiss' });
    await user.click(button);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders no aria-pressed at all when pressed is not given', () => {
    render(
      <IconButton label="Dismiss">
        <Glyph />
      </IconButton>,
    );

    expect(screen.getByRole('button', { name: 'Dismiss' })).not.toHaveAttribute('aria-pressed');
  });

  it('wires aria-pressed when pressed is given', () => {
    const { rerender } = render(
      <IconButton label="Mute" pressed={false}>
        <Glyph />
      </IconButton>,
    );

    const button = screen.getByRole('button', { name: 'Mute' });
    expect(button).toHaveAttribute('aria-pressed', 'false');

    rerender(
      <IconButton label="Mute" pressed>
        <Glyph />
      </IconButton>,
    );
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('wires aria-disabled and blocks the press', async () => {
    // react-native-web renders `disabled` as `pointer-events: none` (a div,
    // not a real `<button disabled>`), which user-event's default pointer
    // check already refuses to click — bypassing it proves RN's own press
    // handling swallows the press too, not just the cursor styling.
    const user = userEvent.setup({ pointerEventsCheck: PointerEventsCheckLevel.Never });
    const onPress = vi.fn();

    render(
      <IconButton label="Dismiss" disabled onPress={onPress}>
        <Glyph />
      </IconButton>,
    );

    const button = screen.getByRole('button', { name: 'Dismiss' });
    expect(button).toHaveAttribute('aria-disabled', 'true');

    await user.click(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('resolves light colors when the OS scheme is light', () => {
    render(
      <IconButton label="Delete" intent="danger">
        <Glyph />
      </IconButton>,
    );

    const button = screen.getByRole('button', { name: 'Delete' });
    expect(rgb(button.style.backgroundColor)).toEqual(rgb(colors.light.danger));
  });

  // The 0.2.1 regression: every native leaf baked in `colors.light` at module
  // load, so a dark-mode app rendered light design-system surfaces. Colors
  // must resolve from the scheme at render time.
  it('resolves dark colors when the OS scheme is dark', () => {
    setPrefersColorScheme('dark');

    render(
      <IconButton label="Delete" intent="danger">
        <Glyph />
      </IconButton>,
    );

    const button = screen.getByRole('button', { name: 'Delete' });
    expect(rgb(button.style.backgroundColor)).toEqual(rgb(colors.dark.danger));
  });

  // lib/native-focus.native.ts exists because an unringed native control falls
  // through to Chrome's blue outline under react-native-web. The migration that
  // introduced it reached the text inputs only, so every Pressable — this one
  // included — kept the browser's ring while its web leaf drew the package's.
  it('draws the design system’s OWN focus ring, not the browser default', () => {
    setPrefersColorScheme('light');
    render(
      <IconButton label="Dismiss">
        <Glyph />
      </IconButton>,
    );

    const button = screen.getByRole('button', { name: 'Dismiss' });
    expect(getComputedStyle(button).outlineWidth).not.toBe('1px');

    act(() => button.focus());

    const style = getComputedStyle(button);
    expect(style.outlineWidth).toBe('1px');
    expect(style.outlineOffset).toBe('2px');
    expect(rgb(style.outlineColor)).toEqual(rgb(colors.light.accent));
  });

  // Same press feedback as Button's native leaf — see button.native.test.tsx.
  it('shrinks while pressed, and not under reduce motion', async () => {
    const timing = vi.spyOn(Animated, 'timing');
    const onPressIn = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(
      <IconButton label="Close" onPressIn={onPressIn}>
        <Text>×</Text>
      </IconButton>,
    );
    const button = screen.getByRole('button', { name: 'Close' });

    await user.pointer({ keys: '[MouseLeft>]', target: button });
    // react-native-web holds press-in back by its default 50ms press delay.
    await waitFor(() =>
      expect(timing).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ toValue: 0.97 }),
      ),
    );
    expect(onPressIn).toHaveBeenCalledTimes(1);
    await user.pointer({ keys: '[/MouseLeft]', target: button });
    unmount();

    timing.mockClear();
    setPrefersReducedMotion(true);
    render(
      <IconButton label="Close">
        <Text>×</Text>
      </IconButton>,
    );
    const reduced = screen.getByRole('button', { name: 'Close' });
    await user.pointer({ keys: '[MouseLeft>]', target: reduced });
    await waitFor(() => expect(reduced.style.opacity).toBe('0.9'));
    expect(timing).not.toHaveBeenCalled();
    timing.mockRestore();
  });

  it('goes busy like Button: announced, inert, still named by its label', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();

    render(
      <IconButton label="Delete" loading onPress={onPress}>
        x
      </IconButton>,
    );

    const button = screen.getByRole('button', { name: 'Delete' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    await user.click(button);
    expect(onPress).not.toHaveBeenCalled();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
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
      <IconButton label="Close" {...handlers} style={spy}>
        ×
      </IconButton>,
    );
    const button = screen.getByRole('button', { name: 'Close' });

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

  // The web leaf reads Button's ghost row: muted at rest, ink once toggled on.
  // This leaf drew every ghost glyph in full ink, so a resting toolbar read
  // louder than the web one and a pressed one showed no change of glyph.
  it('draws a ghost glyph muted at rest and ink when pressed', () => {
    setPrefersColorScheme('light');
    const { rerender } = render(
      <IconButton label="Like" pressed={false}>
        ♥
      </IconButton>,
    );
    const glyph = () => screen.getByText('♥');
    expect(rgb(getComputedStyle(glyph()).color)).toEqual(rgb(colors.light.muted));

    rerender(
      <IconButton label="Like" pressed>
        ♥
      </IconButton>,
    );
    expect(rgb(getComputedStyle(glyph()).color)).toEqual(rgb(colors.light.ink));
    expect(rgb(screen.getByRole('button', { name: 'Like' }).style.backgroundColor)).toEqual(
      rgb(colors.light.line),
    );
  });
});
