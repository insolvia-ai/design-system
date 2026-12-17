// The drag's verdict, shared by both leaves: far enough, or flicked.
import { describe, expect, it } from 'vitest';

import { DRAG_DISMISS_DISTANCE, DRAG_DISMISS_VELOCITY, shouldDismissDrag } from './drawer.props';

describe('shouldDismissDrag', () => {
  it('closes past the distance, however slowly', () => {
    expect(shouldDismissDrag(DRAG_DISMISS_DISTANCE + 1, 0)).toBe(true);
  });

  it('closes on a short flick down', () => {
    expect(shouldDismissDrag(20, DRAG_DISMISS_VELOCITY + 0.1)).toBe(true);
  });

  it('springs back from a short, slow drag', () => {
    expect(shouldDismissDrag(20, 0.1)).toBe(false);
  });

  it('never closes on a drag that ended above where it started', () => {
    expect(shouldDismissDrag(0, 2)).toBe(false);
  });
});
