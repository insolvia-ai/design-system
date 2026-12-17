// NATIVE-leaf tests — the `native` vitest project resolves './dialog' to
// dialog.native.tsx and renders it through react-native-web, the pair a React Native
// consumer ships on web. react-native-web's Modal renders a portal into the document,
// so `screen` queries reach the modal content as usual.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Animated, Platform } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { colors } from '@insolvia-ai/tokens';

import { rgb, setPrefersColorScheme, setPrefersReducedMotion } from '../../vitest.native.setup';
import { Dialog } from './dialog';

function DeleteDraft() {
  return (
    <Dialog.Root>
      <Dialog.Trigger>Delete draft</Dialog.Trigger>
      <Dialog.Backdrop />
      <Dialog.Popup>
        <Dialog.Title>Delete this draft?</Dialog.Title>
        <Dialog.Description>The draft flight plan is discarded permanently.</Dialog.Description>
        <Dialog.Close>Cancel</Dialog.Close>
      </Dialog.Popup>
    </Dialog.Root>
  );
}

describe('Dialog (native leaf)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mounts the modal content when the trigger is pressed', async () => {
    const user = userEvent.setup();
    render(<DeleteDraft />);

    expect(screen.queryByText('Delete this draft?')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete draft' }));

    // The name resolves only if the Modal's aria-labelledby reaches the
    // rendered Title's nativeID in the emitted DOM.
    expect(screen.getByRole('dialog', { name: 'Delete this draft?' })).toBeInTheDocument();
    expect(screen.getByText('Delete this draft?')).toBeInTheDocument();
    expect(screen.getByText('The draft flight plan is discarded permanently.')).toBeInTheDocument();
  });

  it('closes from the Close part', async () => {
    const user = userEvent.setup();
    render(<DeleteDraft />);

    await user.click(screen.getByRole('button', { name: 'Delete draft' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  // The scrim used to be a Pressable: react-native-web gave it tabindex 0, the
  // Modal's focus trap landed initial focus on it and Chrome ringed the screen.
  it('closes from the scrim, which is not a tab stop', async () => {
    const user = userEvent.setup();
    render(<DeleteDraft />);
    await user.click(screen.getByRole('button', { name: 'Delete draft' }));

    const scrim = screen.getByTestId('dialog-scrim');
    expect(scrim).not.toHaveAttribute('tabindex');
    await user.click(scrim);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  // Same height as an `sm` Button, so a Cancel beside one shares its row.
  it('renders Close at the sm Button height', async () => {
    const user = userEvent.setup();
    render(<DeleteDraft />);
    await user.click(screen.getByRole('button', { name: 'Delete draft' }));

    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveStyle({ height: '28px' });
  });

  // Motion. Under react-native-web the Modal gets no `animationType` — its CSS
  // keyframe would hold the container role-less and un-trapped until
  // `animationend` (see `useModalMotion`) — so the leaf animates its own scrim
  // and card. The mock Animated under test runs to the end at once, so what
  // is observable is whether an animation STARTED, and that the Modal is live
  // the moment it opens.
  it('enters through its own animation, with the dialog live at once', async () => {
    const timing = vi.spyOn(Animated, 'timing');
    const user = userEvent.setup();
    render(<DeleteDraft />);

    await user.click(screen.getByRole('button', { name: 'Delete draft' }));

    expect(screen.getByRole('dialog', { name: 'Delete this draft?' })).toBeInTheDocument();
    expect(timing).toHaveBeenCalled();
  });

  it('opens without animating under reduce motion', async () => {
    setPrefersReducedMotion(true);
    const timing = vi.spyOn(Animated, 'timing');
    const user = userEvent.setup();
    render(<DeleteDraft />);

    await user.click(screen.getByRole('button', { name: 'Delete draft' }));

    expect(screen.getByRole('dialog', { name: 'Delete this draft?' })).toBeInTheDocument();
    expect(timing).not.toHaveBeenCalled();
  });

  // On a device the OS animates the Modal instead. react-native-web stands in
  // for the device here only to read the prop back: its `fade` renders as a
  // CSS keyframe class on the Modal's animation container.
  it('hands the Modal a fade on a device', async () => {
    const os = Platform.OS;
    Object.assign(Platform, { OS: 'ios' });
    try {
      const user = userEvent.setup();
      render(<DeleteDraft />);

      await user.click(screen.getByRole('button', { name: 'Delete draft' }));

      expect(document.querySelector('[class*="r-animationKeyframes-"]')).not.toBeNull();
    } finally {
      Object.assign(Platform, { OS: os });
    }
  });

  // The 0.2.1 regression class: colors must resolve from the scheme at render
  // time, never from colors.light at module load. The dialog element itself is
  // react-native-web's Modal container (transparent by design), so the scheme
  // assertion reads the Title's ink color instead of a container background.
  it('resolves dark colors when the OS scheme is dark', async () => {
    setPrefersColorScheme('dark');
    const user = userEvent.setup();
    render(<DeleteDraft />);

    await user.click(screen.getByRole('button', { name: 'Delete draft' }));

    const title = screen.getByText('Delete this draft?');
    expect(rgb(title.style.color)).toEqual(rgb(colors.dark.ink));
  });
});
