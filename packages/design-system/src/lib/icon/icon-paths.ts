// SHARED — no react-native / react-dom import. Pure data.
//
// THE PACKAGE'S OWN ICONS, INTERNAL. The controls used to draw their
// affordances with Unicode — `×`, `‹ ›`, `« »`, `▾`, `▸`, `★`, `✓`, `▲ ▼` —
// and a glyph is not an icon: its shape, weight and baseline belong to
// whichever font the platform falls back to, so the same chevron rendered at a
// different size, offset and stroke on every OS, and on Android some of them
// arrived as emoji. A path is the same pixels everywhere.
//
// Both leaves (`icon.web.tsx`, `icon.native.tsx`) draw THESE paths, on one
// 24×24 grid, so the two panes of the workbench cannot disagree about a
// shape. Outline icons are stroked at `ICON_STROKE` with round caps and joins;
// `filled` swaps the stroke for a fill (the star).
//
// Not exported from the package. This is the set the components need for
// their own chrome, not an icon library — a consumer's icons are the
// consumer's, and IconButton still takes any child. Adding a name here is
// adding a shape a component draws.
//
// Drawn on the grid by hand, not traced from an icon set — the same rule
// `STAR_PATH` (rating.props.ts) states for the star.

export const ICON_VIEWBOX = '0 0 24 24';

/** Stroke width in viewBox units — 2 of 24, so ~1.3px at a 16px icon. */
export const ICON_STROKE = 2;

/**
 * A five-point star: outer radius 10, inner 3.82, centred on the grid —
 * rating.props.ts's `STAR_PATH` doc has the geometry and re-exports it.
 */
const STAR =
  'M12 2L14.25 8.91L21.51 8.91L15.63 13.18L17.88 20.09L12 15.82L6.12 20.09L8.37 13.18L2.49 8.91L9.75 8.91Z';

export const ICON_PATHS = {
  close: ['M6 6l12 12', 'M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  minus: ['M5 12h14'],
  plus: ['M5 12h14', 'M12 5v14'],
  'chevron-left': ['M15 6l-6 6 6 6'],
  'chevron-right': ['M9 6l6 6-6 6'],
  'chevron-down': ['M6 9l6 6 6-6'],
  'chevrons-left': ['M11 7l-5 5 5 5', 'M18 7l-5 5 5 5'],
  'chevrons-right': ['M6 7l5 5-5 5', 'M13 7l5 5-5 5'],
  'arrow-up': ['M12 19V5', 'M6 11l6-6 6 6'],
  'arrow-down': ['M12 5v14', 'M6 13l6 6 6-6'],
  'arrow-up-down': ['M8 20V4', 'M4 8l4-4 4 4', 'M16 4v16', 'M12 16l4 4 4-4'],
  'arrow-up-right': ['M7 17L17 7', 'M8 7h9v9'],
  star: [STAR],
  // The almond outline plus a pupil (a 3-radius circle as two arcs) — PasswordInput's reveal toggle.
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z', 'M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0Z'],
  'eye-off': ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z', 'M3 3l18 18'],
} as const satisfies Record<string, readonly string[]>;

export type IconName = keyof typeof ICON_PATHS;

/** The props both leaves share. */
export interface IconOwnProps {
  name: IconName;
  /** Width and height, px/dp. Defaults to 16 — the `text-base` glyph it replaces. */
  size?: number | undefined;
  /** Fill the shape instead of stroking it. Only meaningful for closed shapes. */
  filled?: boolean | undefined;
  /** Stroke width in viewBox units. Defaults to `ICON_STROKE`. */
  strokeWidth?: number | undefined;
}

export const DEFAULT_ICON_SIZE = 16;
