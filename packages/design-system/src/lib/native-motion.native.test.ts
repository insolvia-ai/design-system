// Direct unit tests for the motion primitives the native leaves share. The
// `native` project aliases react-native to react-native-web, whose
// AccessibilityInfo answers from `(prefers-reduced-motion: reduce)` — so
// `setPrefersReducedMotion` drives the very path a browser's setting takes,
// both the first read and the live toggle.
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { setPrefersReducedMotion } from '../../vitest.native.setup';
import {
  bezierPoints,
  easingStandard,
  useEntrance,
  useModalMotion,
  useReduceMotion,
} from './native-motion';

describe('useReduceMotion', () => {
  it('starts false and settles on the OS setting', async () => {
    setPrefersReducedMotion(true);

    const { result } = renderHook(() => useReduceMotion());

    expect(result.current).toBe(false);
    await waitFor(() => expect(result.current).toBe(true));
  });

  it('stays false when the OS setting is off', async () => {
    const { result } = renderHook(() => useReduceMotion());

    // Let the promise settle before asserting it settled on `false`.
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current).toBe(false);
  });

  it('follows a live toggle without a remount', async () => {
    const { result } = renderHook(() => useReduceMotion());
    await act(async () => {
      await Promise.resolve();
    });

    act(() => setPrefersReducedMotion(true));
    expect(result.current).toBe(true);

    act(() => setPrefersReducedMotion(false));
    expect(result.current).toBe(false);
  });
});

describe('useReduceMotion — shared subscription', () => {
  // react-native-web keys its handlers by source text, so per-hook listeners
  // collided: unmounting one leaf unsubscribed another. One shared
  // subscription is the fix; this is the case that broke.
  it('keeps every other reader live when one unmounts', async () => {
    const first = renderHook(() => useReduceMotion());
    const second = renderHook(() => useReduceMotion());
    await act(async () => {
      await Promise.resolve();
    });

    first.unmount();
    act(() => setPrefersReducedMotion(true));

    expect(second.result.current).toBe(true);
  });

  it('gives a leaf mounted later the known value on its first render', async () => {
    setPrefersReducedMotion(true);
    const first = renderHook(() => useReduceMotion());
    await waitFor(() => expect(first.result.current).toBe(true));

    const firstRenders: boolean[] = [];
    renderHook(() => {
      const value = useReduceMotion();
      firstRenders.push(value);
      return value;
    });

    expect(firstRenders[0]).toBe(true);
  });
});

// react-native-web swaps in Animated's mock under NODE_ENV=test, which runs
// every animation to its end synchronously — so these pin where a value comes
// to rest. Whether an animation STARTS is asserted in the leaves' own tests,
// by spying on `Animated.timing`.
describe('useEntrance', () => {
  it('comes to rest at 1 whether open, closed, or disabled', () => {
    for (const [open, enabled] of [
      [true, true],
      [false, true],
      [true, false],
    ] as const) {
      const { result } = renderHook(() => useEntrance(open, enabled));
      expect(result.current).toMatchObject({ _value: 1 });
    }
  });
});

describe('useModalMotion', () => {
  // This project runs react-native-web, so this is the browser branch: the
  // Modal never gets an `animationType`, and the leaf animates its own layers.
  it('leaves the Modal unanimated under react-native-web', () => {
    const { result } = renderHook(() => useModalMotion(true));

    expect(result.current.animationType).toBe('none');
  });
});

describe('bezierPoints', () => {
  it('reads the four control points off a CSS cubic-bezier()', () => {
    expect(bezierPoints('cubic-bezier(0.4, 0, 0.2, 1)')).toEqual([0.4, 0, 0.2, 1]);
  });

  it('falls back to the authored curve for anything else', () => {
    expect(bezierPoints('ease-out')).toEqual([0.2, 0, 0, 1]);
    expect(bezierPoints('cubic-bezier(0.4, 0, 1)')).toEqual([0.2, 0, 0, 1]);
  });

  it('builds an easing that runs from 0 to 1', () => {
    expect(easingStandard(0)).toBe(0);
    expect(easingStandard(1)).toBe(1);
  });
});
