// Harness for the NATIVE vitest project: the same jsdom + Testing Library rig
// as the web project, plus the one thing react-native-web needs that jsdom
// does not provide — `window.matchMedia`. react-native-web's Appearance module
// captures `window.matchMedia('(prefers-color-scheme: dark)')` ONCE at module
// load, so the mock must exist before any test module (and its react-native-web
// import) is evaluated; that is why it lives here and not inside a test. Tests
// drive the scheme through `setPrefersColorScheme`, imported from this file —
// same module registry, same instance.
import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';

// See the identical note in vitest.setup.ts: jsdom has no layout, so the
// scroller a Wheel keeps in step with its value has no `scrollTo` to call.
Element.prototype.scrollTo = () => undefined;

type SchemeListener = (event: { matches: boolean }) => void;

let prefersDark = false;
const listeners = new Set<SchemeListener>();

let prefersReducedMotion = false;
const motionListeners = new Set<SchemeListener>();

/** Point the mocked `prefers-color-scheme` media query at a scheme. */
export function setPrefersColorScheme(scheme: 'light' | 'dark'): void {
  prefersDark = scheme === 'dark';
  for (const listener of listeners) listener({ matches: prefersDark });
}

/**
 * Point the mocked `prefers-reduced-motion` media query at a setting.
 * react-native-web's AccessibilityInfo answers `isReduceMotionEnabled()` and
 * `reduceMotionChanged` from this one query, so this drives the same path a
 * browser's setting does — the initial read AND the live toggle.
 */
export function setPrefersReducedMotion(reduce: boolean): void {
  prefersReducedMotion = reduce;
  for (const listener of motionListeners) listener({ matches: prefersReducedMotion });
}

/**
 * The rgb triplet of a color in `#rrggbb`, `rgb()`, or `rgba()` notation.
 * react-native-web serializes token hexes into `rgba()` inline styles and
 * jsdom re-serializes them again — comparing triplets sidesteps both formats.
 */
export function rgb(color: string): [number, number, number] {
  if (color.startsWith('#')) {
    return [
      parseInt(color.slice(1, 3), 16),
      parseInt(color.slice(3, 5), 16),
      parseInt(color.slice(5, 7), 16),
    ];
  }
  const parts = color.match(/[\d.]+/g)?.map(Number) ?? [];
  return [parts[0] ?? -1, parts[1] ?? -1, parts[2] ?? -1];
}

// Every test starts light, with motion on, and with no pointer history (a
// fresh page: lib/native-focus.native.ts rings keyboard focus only, and a
// click in one test must not hide the ring a later test focuses) — none of
// these may leak into the next test.
beforeEach(() => {
  setPrefersColorScheme('light');
  setPrefersReducedMotion(false);
  document.dispatchEvent(new KeyboardEvent('keydown'));
});

// Only the surface react-native-web actually touches: `matches`, the legacy
// addListener/removeListener pair Appearance subscribes with, and the
// addEventListener/removeEventListener pair AccessibilityInfo prefers for
// `prefers-reduced-motion`. Each query keeps its own listeners, so a scheme
// change never reads as a reduce-motion change or the reverse.
window.matchMedia = (media: string) => {
  const reducedMotion = media.includes('prefers-reduced-motion: reduce');
  return {
    get matches() {
      if (reducedMotion) return prefersReducedMotion;
      return prefersDark && media.includes('prefers-color-scheme: dark');
    },
    media,
    onchange: null,
    addListener: (listener: SchemeListener) => {
      listeners.add(listener);
    },
    removeListener: (listener: SchemeListener) => {
      listeners.delete(listener);
    },
    addEventListener: (_type: string, listener: SchemeListener) => {
      if (reducedMotion) motionListeners.add(listener);
    },
    removeEventListener: (_type: string, listener: SchemeListener) => {
      motionListeners.delete(listener);
    },
    dispatchEvent: () => false,
  } as unknown as MediaQueryList;
};
