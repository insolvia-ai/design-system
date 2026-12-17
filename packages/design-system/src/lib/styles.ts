// Shared web style fragments for the UI primitives. Plain Tailwind class
// strings — platform-agnostic text, no react-dom/react-native import — so they
// can live beside the props modules. The native leaves ignore them and style
// off @insolvia-ai/tokens instead.

export const focusRing =
  'outline-none focus-visible:ring-1 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg';

export const disabledStyles =
  'disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed';

/**
 * A 44×44 hit area on TOUCH, without moving the box anyone can see.
 *
 * WCAG 2.5.5 asks for 44×44. A `size="sm"` icon control is 32, which this
 * package calls a deliberate opt-in to a smaller VISUAL target for dense
 * chrome — a row's `⋯`, a tile's corner — and that reasoning holds for a
 * mouse, which can aim at 32px, and fails for a finger, which is wider than
 * the box it is aiming at.
 *
 * So the target grows and the drawing does not. A centred `::after` is what
 * separates the two: `min-height`/`min-width` would have been the shorter
 * spelling and the wrong one — it grows the BORDER BOX, so a `danger` icon
 * button would paint a 44px red square where a 32px one was designed. The
 * pseudo-element has no paint at all; it only catches the press.
 *
 * `pointer: coarse` rather than a viewport width, because the condition is the
 * input device and not the screen size — a touchscreen laptop needs this and a
 * narrow desktop window does not. A consumer had been adding a class of its own
 * to every icon button by hand, with a lint rule to keep it there; a hit area
 * is not something a call site should have to remember.
 *
 * The overlay is bigger than the button, so two adjacent `sm` controls with a
 * small gap have overlapping targets and the later one in DOM order wins the
 * overlap. That is inherent to expanding a target past its box, and is still
 * strictly better than a 32px target a finger misses.
 *
 * The overlay is the box OR 44, whichever is larger, on each axis — not a
 * fixed 44 square. For a square control that is the same thing; for a wide,
 * short one (a 36px-tall tab, a checkbox row, an `sm` Button with a long
 * label) a fixed square left most of the control's own width outside the
 * overlay's centre and was no help at its ends.
 *
 * An ancestor with `overflow: hidden`/`auto` clips the overlay like any other
 * overflow, so a control flush against such an edge gains only on its other
 * sides. Nothing here can see that; place controls with room around them.
 */
export const coarseTouchOverlay =
  'pointer-coarse:after:absolute pointer-coarse:after:left-1/2 pointer-coarse:after:top-1/2 ' +
  'pointer-coarse:after:h-full pointer-coarse:after:min-h-11 pointer-coarse:after:w-full pointer-coarse:after:min-w-11 ' +
  'pointer-coarse:after:-translate-x-1/2 pointer-coarse:after:-translate-y-1/2 ' +
  "pointer-coarse:after:content-['']";

/**
 * `coarseTouchOverlay` plus the `relative` it is positioned against. Use the
 * overlay alone on a control that is already `absolute` — `relative` would
 * merge its positioning away.
 */
export const coarseTouchTarget = `relative ${coarseTouchOverlay}`;

/**
 * 16px text in a field you type into, on TOUCH.
 *
 * iOS Safari zooms the page into any focused text field whose text is under
 * 16px, and does not zoom back out. The fields here are `text-sm` (14px), so
 * every one of them zoomed on a phone — and a zoomed page with a keyboard up
 * leaves the field half off the screen. Same condition as the hit area above:
 * the input device, not the screen width, so a narrow desktop window keeps the
 * designed size. Goes on the element that takes the text (the `<input>` or
 * `<textarea>`), after its `text-sm`.
 *
 * `maximum-scale=1` in a viewport tag would stop the zoom too, and pinch-zoom
 * with it — and the viewport tag is the consumer's, not this package's.
 *
 * The stacked `compact:pointer-coarse:` is not redundant. Tailwind emits
 * `compact:text-[13px]` AFTER `pointer-coarse:text-base` at equal specificity,
 * so under the default compact density the 13px won on a phone and iOS zoomed
 * again; a stacked variant is emitted after both single ones.
 */
export const touchInputText = 'pointer-coarse:text-base compact:pointer-coarse:text-base';
