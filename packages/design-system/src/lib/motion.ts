// Shared motion class strings for the web leaves. Plain Tailwind text, no
// renderer import, so it may live beside the props modules — the same footing
// as `styles.ts`. The native leaves ignore it and read the same three tokens
// from `@insolvia-ai/tokens` (`motion.durationFast`, `durationBase`,
// `easingStandard`).
//
// WHY EVERY TRANSITION NAMES A DURATION AND A CURVE. A bare `transition-colors`
// is not "no opinion" — Tailwind fills the gap with its own default, 150ms on
// `cubic-bezier(0.4, 0, 0.2, 1)`, which is neither of this package's durations
// nor its curve. So the tokens existed and no web leaf moved on them. Two
// durations, one curve:
//
//   duration-fast  120ms  a state flip — hover, press, a colour change
//   duration-base  200ms  something that moves, opens or fades
//   ease-standard         the one curve, quick to leave and slow to settle
//
// `motion.test.ts` fails on a raw `duration-NNN` or a stock `ease-in|out|linear`
// in any web leaf or props module, and on a transition that names no token.
//
// REDUCED MOTION. A colour cross-fade is not motion and stays. Anything that
// MOVES — a scale, a slide — is dropped under `prefers-reduced-motion`, and an
// overlay keeps only its opacity fade.

/** A colour-only state flip: hover, selected, checked. */
export const colorTransition = 'transition-colors duration-fast ease-standard';

/**
 * A colour flip plus press feedback: the control dips to 97% while held.
 *
 * Tailwind v4's `scale-*` writes the individual `scale` property, not
 * `transform`, so `scale` is what the list names — `transform` here would
 * transition nothing. The list is otherwise exactly `transition-colors`'s, so
 * nothing the colour flip did before changes. A disabled control never sees
 * `:active` (`disabledStyles` sets `pointer-events: none`).
 */
export const pressTransition =
  'transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,scale] ' +
  'duration-fast ease-standard active:scale-[0.97] motion-reduce:active:scale-100';

/**
 * Enter motion for a surface anchored to a trigger — menu, listbox, popover.
 *
 * `starting:` is Tailwind v4's `@starting-style`: the browser animates FROM
 * those values the first time the element is styled, i.e. when React inserts
 * it. No mount flag, no effect, no dependency. Pair it with an `origin-*` at
 * the trigger side so the surface grows out of what was pressed.
 *
 * Enter only. Every overlay here unmounts on close, and an exit would need the
 * node kept mounted for the length of the transition — a presence hook, and a
 * change to what "closed" means for every test and consumer that asserts the
 * surface is gone. Not done; the close is instant.
 */
export const anchoredEnter =
  'transition-[opacity,scale] duration-base ease-standard starting:opacity-0 starting:scale-95 ' +
  'motion-reduce:transition-opacity';

/** Enter motion for a centred modal surface: fade and a slight grow from the middle. */
export const modalEnter =
  'transition-[opacity,scale] duration-base ease-standard starting:opacity-0 starting:scale-[0.96] ' +
  'motion-reduce:transition-opacity';

/** Enter motion for a full-screen scrim: a fade, which reduced motion keeps. */
export const scrimEnter = 'transition-opacity duration-base ease-standard starting:opacity-0';
