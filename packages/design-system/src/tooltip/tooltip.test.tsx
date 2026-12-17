import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Tooltip } from './tooltip';

function Example() {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger>Jump drive</Tooltip.Trigger>
      <Tooltip.Content>Charges for 30 seconds before engaging.</Tooltip.Content>
    </Tooltip.Root>
  );
}

describe('Tooltip', () => {
  it('shows on hover and hides again', async () => {
    const user = userEvent.setup();
    render(<Example />);

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    await user.hover(screen.getByRole('button', { name: 'Jump drive' }));
    // `findBy`: hover dwells before it opens — see the delay tests below.
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();

    await user.unhover(screen.getByRole('button', { name: 'Jump drive' }));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows on FOCUS — the half that makes it reachable by keyboard', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();

    expect(screen.getByRole('button', { name: 'Jump drive' })).toHaveFocus();
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
  });

  it('dismisses on Escape without moving focus (WCAG 1.4.13)', async () => {
    const user = userEvent.setup();
    render(<Example />);

    await user.tab();
    expect(screen.getByRole('tooltip')).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Jump drive' })).toHaveFocus();
  });

  it('describes its trigger only while the bubble exists', async () => {
    const user = userEvent.setup();
    render(<Example />);

    const trigger = screen.getByRole('button', { name: 'Jump drive' });
    // A dangling aria-describedby pointing at an absent id is its own defect.
    expect(trigger).not.toHaveAttribute('aria-describedby');

    await user.hover(trigger);

    expect(trigger).toHaveAttribute('aria-describedby', (await screen.findByRole('tooltip')).id);
    // DESCRIBES, does not NAME: the trigger keeps its own label.
    expect(trigger).toHaveAccessibleName('Jump drive');
    expect(trigger).toHaveAccessibleDescription('Charges for 30 seconds before engaging.');
  });

  describe('hover delay', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    function Toolbar() {
      return (
        <>
          <Tooltip.Root>
            <Tooltip.Trigger>Jump drive</Tooltip.Trigger>
            <Tooltip.Content>Charges for 30 seconds.</Tooltip.Content>
          </Tooltip.Root>
          <Tooltip.Root>
            <Tooltip.Trigger>Shields</Tooltip.Trigger>
            <Tooltip.Content>Raises the deflector.</Tooltip.Content>
          </Tooltip.Root>
        </>
      );
    }

    /** Fake clock, moved well past any skip window an earlier test opened. */
    function coldClock() {
      vi.useFakeTimers();
      act(() => vi.advanceTimersByTime(5_000));
    }

    it('waits before a hover opens it, and with the grow', () => {
      coldClock();
      render(<Toolbar />);
      fireEvent.mouseEnter(screen.getByRole('button', { name: 'Jump drive' }));

      act(() => vi.advanceTimersByTime(399));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

      act(() => vi.advanceTimersByTime(1));
      expect(screen.getByRole('tooltip')).not.toHaveAttribute('data-instant');
    });

    it('never opens when the pointer leaves before the delay is up', () => {
      coldClock();
      render(<Toolbar />);
      const trigger = screen.getByRole('button', { name: 'Jump drive' });
      fireEvent.mouseEnter(trigger);
      act(() => vi.advanceTimersByTime(200));
      fireEvent.mouseLeave(trigger);
      act(() => vi.advanceTimersByTime(1_000));
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('opens a neighbour instantly, and without the grow, once one has been read', () => {
      coldClock();
      render(<Toolbar />);
      const first = screen.getByRole('button', { name: 'Jump drive' });
      const second = screen.getByRole('button', { name: 'Shields' });

      fireEvent.mouseEnter(first);
      act(() => vi.advanceTimersByTime(400));
      fireEvent.mouseLeave(first);
      fireEvent.mouseEnter(second);

      const bubble = screen.getByRole('tooltip');
      expect(bubble).toHaveTextContent('Raises the deflector.');
      expect(bubble).toHaveAttribute('data-instant');
      expect(bubble).toHaveClass('data-instant:transition-none');
    });

    it('goes cold again once the skip window has passed', () => {
      coldClock();
      render(<Toolbar />);
      const first = screen.getByRole('button', { name: 'Jump drive' });
      const second = screen.getByRole('button', { name: 'Shields' });

      fireEvent.mouseEnter(first);
      act(() => vi.advanceTimersByTime(400));
      fireEvent.mouseLeave(first);
      act(() => vi.advanceTimersByTime(301));
      fireEvent.mouseEnter(second);

      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });

    it('opens on focus at once — focus is deliberate, there is nothing to wait out', () => {
      coldClock();
      render(<Toolbar />);
      act(() => screen.getByRole('button', { name: 'Jump drive' }).focus());
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
    });
  });

  it('throws when a part is used outside its Root', () => {
    expect(() => render(<Tooltip.Content>orphan</Tooltip.Content>)).toThrow(
      /Tooltip.Content must be rendered inside/,
    );
  });
});
