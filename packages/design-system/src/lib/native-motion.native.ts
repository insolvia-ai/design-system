// NATIVE LEAF (src/lib) — the motion primitives every animating native leaf
// shares: the OS "reduce motion" setting, the package's one easing curve as an
// `Easing` function, and the pressed-scale feedback the pressable controls use.
//
// WHY THIS FILE EXISTS. `useReduceMotion` was born inside skeleton.native.tsx,
// the first native leaf to animate anything. The moment a second leaf animated
// (Switch's thumb, the Modals, the disclosure panels, the press feedback) a
// private copy per leaf would have let one of them forget the
// `reduceMotionChanged` listener — the half that makes a live OS toggle land
// without a remount. One hook, imported like `useNativeColors`.
//
// Core `Animated` only, driven with `useNativeDriver: true` — which accepts
// `transform`/`opacity` and nothing else, the same constraint the web leaves
// keep by convention. Under react-native-web the native driver does not exist
// and `Animated` falls back to JS-driven frames on its own, so the same calls
// run in a browser.
//
// The `.native.` infix is what exempts this file from the renderer ban in
// eslint.config.js — the same rule that exempts native-theme.native.ts.
import * as React from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  Pressable,
  type EmitterSubscription,
} from 'react-native';

import { motion } from '@insolvia-ai/tokens';

// ONE subscription for every mounted leaf, fanned out here, rather than one
// per hook. react-native-web keys its `reduceMotionChanged` handlers by the
// handler's SOURCE TEXT (`handlers[handler]`), so N hooks registering the same
// arrow function share one slot: unmounting any of them removes whichever
// registered last, and the survivors silently stop hearing a live toggle. One
// subscription at a time has nothing to collide with.
let reduceMotionNow = false;
const reduceMotionReaders = new Set<() => void>();
let reduceMotionSubscription: EmitterSubscription | undefined;

function setReduceMotion(enabled: boolean): void {
  if (enabled === reduceMotionNow) return;
  reduceMotionNow = enabled;
  for (const reader of reduceMotionReaders) reader();
}

function subscribeReduceMotion(reader: () => void): () => void {
  reduceMotionReaders.add(reader);
  if (reduceMotionReaders.size === 1) {
    // A change event is newer than the initial query by definition, so once
    // one lands the query's answer — possibly still in flight — is stale.
    let heardChange = false;
    // react-native-web returns `undefined` here when the environment has no
    // `matchMedia` at all, which RN's types do not admit — hence the `?.`.
    reduceMotionSubscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled: boolean) => {
        heardChange = true;
        setReduceMotion(enabled);
      },
    ) as EmitterSubscription | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (!heardChange && reduceMotionReaders.size > 0) setReduceMotion(enabled);
    });
  }
  return () => {
    reduceMotionReaders.delete(reader);
    if (reduceMotionReaders.size === 0) {
      reduceMotionSubscription?.remove();
      reduceMotionSubscription = undefined;
      // Known only while someone is listening: with nobody subscribed, a
      // change would go unheard, so the next reader starts from scratch.
      reduceMotionNow = false;
    }
  };
}

const readReduceMotion = () => reduceMotionNow;

/**
 * Whether the OS "reduce motion" setting is on, live. The first reader starts
 * `false` (an animation that never ran a single frame before the promise
 * settles is not the failure mode worth guarding — an animation still running
 * once the OS says to stop is) and flips once `isReduceMotionEnabled()`
 * resolves; a leaf mounting after that reads the known value on its first
 * render. Every reader tracks `reduceMotionChanged` while mounted.
 *
 * react-native-web answers both from `(prefers-reduced-motion: reduce)`, so a
 * browser's setting reaches the native leaves the same way the web leaves'
 * `motion-reduce:` variant reaches theirs.
 */
export function useReduceMotion(): boolean {
  return React.useSyncExternalStore(subscribeReduceMotion, readReduceMotion, readReduceMotion);
}

/**
 * The four control points of a CSS `cubic-bezier()` string. `motion.
 * easingStandard` is authored in the CSS form (`tokens.json` says a native
 * consumer feeds the same points to `Easing.bezier`), so reading them off the
 * token keeps a re-tuned curve reaching both platforms. Anything that is not a
 * four-number `cubic-bezier()` falls back to the curve as authored today.
 */
export function bezierPoints(css: string): [number, number, number, number] {
  const match = /^cubic-bezier\(([^)]*)\)$/.exec(css.trim());
  const points = match?.[1]?.split(',').map((part) => Number(part.trim())) ?? [];
  if (points.length === 4 && points.every((point) => Number.isFinite(point))) {
    return points as [number, number, number, number];
  }
  return [0.2, 0, 0, 1];
}

/** `motion.easingStandard` as an `Easing` function — the package's one curve. */
export const easingStandard: (value: number) => number = Easing.bezier(
  ...bezierPoints(motion.easingStandard),
);

/**
 * A 0 → 1 entrance value: runs over `motion.durationBase` on the standard
 * curve, native-driven, each time `open` turns true, and sits at 1 otherwise.
 * `enabled: false` — or reduce motion — pins it at rest, so a caller can
 * interpolate it unconditionally.
 *
 * Read through a ref, reduce motion cannot restart an entrance already under
 * way; a live toggle snaps the value to rest instead. A layout effect, so a
 * reopened surface is back at its start before the first frame paints rather
 * than flashing at rest.
 */
export function useEntrance(open: boolean, enabled = true): Animated.Value {
  const reduceMotion = useReduceMotion();
  const animate = enabled && !reduceMotion;
  const progress = React.useRef(new Animated.Value(animate && open ? 0 : 1)).current;
  const animateRef = React.useRef(animate);
  animateRef.current = animate;

  React.useLayoutEffect(() => {
    if (!open || !animateRef.current) {
      progress.setValue(1);
      return;
    }
    progress.setValue(0);
    const entrance = Animated.timing(progress, {
      toValue: 1,
      duration: motion.durationBase,
      easing: easingStandard,
      useNativeDriver: true,
    });
    entrance.start();
    return () => entrance.stop();
  }, [open, progress]);

  React.useEffect(() => {
    if (!animate) progress.setValue(1);
  }, [animate, progress]);

  return progress;
}

/**
 * Motion for a `Modal`-backed leaf, which differs by platform because the two
 * `Modal`s do.
 *
 * ON A DEVICE the OS animates the Modal: `animationType="fade"` (RN's default
 * is `none`, which is how these leaves once appeared and vanished in one
 * frame), `none` under reduce motion. `entrance` sits at rest — the OS fade
 * already covers it.
 *
 * UNDER REACT-NATIVE-WEB `animationType` stays `none`, and `entrance` runs
 * instead. react-native-web renders `fade` as a CSS keyframe and only
 * ACTIVATES the modal — its `role="dialog"`, its focus trap, its Escape
 * handling — on that keyframe's `animationend`. For the whole entrance the
 * container is a role-less `div` carrying `aria-modal` (axe's
 * `aria-allowed-attr`), focus is not trapped, and if the animation is ever
 * cancelled — a stylesheet that kills animations, the setting resolving
 * mid-entrance — `animationend` never fires and the modal stays open but
 * inert. So the leaf animates its own layers: the scrim's opacity and the
 * panel's transform. Never the panel's opacity: text under a parent fading
 * from 0 reads, to a contrast checker mid-fade, as text that fails contrast.
 */
export function useModalMotion(open: boolean): {
  animationType: 'fade' | 'none';
  entrance: Animated.Value;
} {
  const web = Platform.OS === 'web';
  const reduceMotion = useReduceMotion();
  const entrance = useEntrance(open, web);
  return { animationType: web || reduceMotion ? 'none' : 'fade', entrance };
}

/**
 * Returns a function that animates the NEXT layout change — call it right
 * before the state change that opens or closes a disclosure panel. The web
 * leaves animate that with a `grid-template-rows` transition (200ms,
 * `ease-out`); React Native has no grid, and an `Animated` height would need
 * the panel measured first, so this is `LayoutAnimation`: the panel's
 * siblings glide to their new place over `motion.durationBase` and the panel
 * itself fades in or out. `LayoutAnimation` takes a named curve, not a
 * bezier, so `easeOut` stands in for the web leaves' `ease-out`.
 *
 * A no-op under reduce motion. A no-op under react-native-web too — its
 * `configureNextLayoutAnimation` only calls the completion callback — so the
 * browser build of a native leaf keeps the instant swap rather than inheriting
 * a half-animation. On Android's legacy architecture `LayoutAnimation` also
 * needs `UIManager.setLayoutAnimationEnabledExperimental(true)`, which is an
 * app-wide switch and so the app's call, not this package's; on the New
 * Architecture it works as is.
 */
export function useAnimateNextLayout(): () => void {
  const reduceMotion = useReduceMotion();
  return React.useCallback(() => {
    if (reduceMotion) return;
    LayoutAnimation.configureNext({
      duration: motion.durationBase,
      create: { type: 'easeOut', property: 'opacity' },
      update: { type: 'easeOut' },
      delete: { type: 'easeOut', property: 'opacity' },
    });
  }, [reduceMotion]);
}

/**
 * How far a pressable control shrinks while held. Small enough to read as
 * "the surface gave" rather than as movement; the opacity dip the controls
 * already carry stays alongside it.
 */
export const PRESSED_SCALE = 0.97;

/**
 * `Pressable`, animatable — what a control carrying `usePressScale` renders.
 * Created once at module load; `createAnimatedComponent` per render would
 * remount the control every time.
 */
export const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Pressed-scale feedback for a control drawn by a `Pressable`.
 *
 * `Pressable` cannot carry it on its own: an `Animated` value only animates
 * on an `Animated` component, and `Animated.createAnimatedComponent(Pressable)`
 * drops a FUNCTION `style` outright (the animated-props layer only processes
 * an object or array). So the control renders `AnimatedPressable` with an
 * array style, and this hook supplies what the function form used to: the
 * `pressed` flag, tracked from the same `onPressIn`/`onPressOut` Pressable
 * derives its own from. The handlers are returned for the leaf to chain with
 * the caller's — a caller's own `onPressIn` must still run.
 *
 * Under reduce motion the scale stays at 1; the opacity dip, which is a
 * colour change rather than motion, still marks the press.
 */
/**
 * The interaction state a caller's `style` function receives. `AnimatedPressable`
 * cannot take a function `style`, so the leaf tracks this itself — all three
 * flags, because Expo's react-native-web typings make `hovered` and `focused`
 * required on Pressable's callback state, and an object with `pressed` alone
 * fails to typecheck in every Expo app.
 */
export type PressState = { pressed: boolean; hovered: boolean; focused: boolean };

export function usePressScale(): {
  pressed: boolean;
  state: PressState;
  scale: Animated.Value;
  pressIn: () => void;
  pressOut: () => void;
  hoverIn: () => void;
  hoverOut: () => void;
  focusIn: () => void;
  focusOut: () => void;
} {
  const reduceMotion = useReduceMotion();
  const scale = React.useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const animateTo = React.useCallback(
    (toValue: number) => {
      if (reduceMotion) {
        scale.setValue(1);
        return;
      }
      Animated.timing(scale, {
        toValue,
        duration: motion.durationFast,
        easing: easingStandard,
        useNativeDriver: true,
      }).start();
    },
    [reduceMotion, scale],
  );

  // A live OS toggle mid-press must not leave the control shrunk.
  React.useEffect(() => {
    if (reduceMotion) scale.setValue(1);
  }, [reduceMotion, scale]);

  const pressIn = React.useCallback(() => {
    setPressed(true);
    animateTo(PRESSED_SCALE);
  }, [animateTo]);

  const pressOut = React.useCallback(() => {
    setPressed(false);
    animateTo(1);
  }, [animateTo]);

  const hoverIn = React.useCallback(() => setHovered(true), []);
  const hoverOut = React.useCallback(() => setHovered(false), []);
  const focusIn = React.useCallback(() => setFocused(true), []);
  const focusOut = React.useCallback(() => setFocused(false), []);
  const state = React.useMemo(() => ({ pressed, hovered, focused }), [pressed, hovered, focused]);

  return { pressed, state, scale, pressIn, pressOut, hoverIn, hoverOut, focusIn, focusOut };
}
