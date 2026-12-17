// SHARED — no renderer import. Reuses `Input`'s state hook rather than
// declaring a second controlled/uncontrolled split: a textarea is an input
// that wraps, and the two must not drift on when `onValueChange` fires.
export { useInputState as useTextareaState } from '../input/input.props';

/** Line height used to turn `rows` into a native `minHeight`. */
const LINE_HEIGHT = 20;
/** Vertical padding, top and bottom together. */
const VERTICAL_PADDING = 16;
/**
 * Compact's line: the web leaf's `compact:text-[13px]` keeps `text-sm`'s 20/14
 * leading ratio, so a line is 13 × 20/14 ≈ 18.57px — not `textScale.ui`'s 18,
 * which left a 6-row native box 4px short of the web one.
 */
const COMPACT_LINE_HEIGHT = (13 * 20) / 14;
/** Compact's `py-1.5`, top and bottom together. */
const COMPACT_VERTICAL_PADDING = 12;

/** The line height both leaves draw at this density. */
export function textareaLineHeight(compact = false): number {
  return compact ? COMPACT_LINE_HEIGHT : LINE_HEIGHT;
}

/**
 * The pixel height `rows` means on native — content and padding, NOT the
 * border, which the native leaf adds at its own hairline width.
 *
 * The web leaf just sets `rows` and lets the browser do this arithmetic. React
 * Native has no `rows` — `numberOfLines` is Android-only for sizing and does
 * nothing on iOS — so the height has to be computed, and it is computed HERE
 * so the two leaves cannot disagree about how tall a 4-row textarea is.
 *
 * `LINE_HEIGHT` is 20 to match `textScale.sm`, which is what both leaves render
 * their body text at; compact uses its own line and padding, as the web leaf's
 * `compact:` classes do.
 */
export function minHeightForRows(rows: number, compact = false): number {
  return compact
    ? rows * COMPACT_LINE_HEIGHT + COMPACT_VERTICAL_PADDING
    : rows * LINE_HEIGHT + VERTICAL_PADDING;
}

export interface TextareaOwnProps {
  value?: string | undefined;
  defaultValue?: string | undefined;
  onValueChange?: ((next: string) => void) | undefined;
  /** Visible lines before scrolling. Defaults to 3. */
  rows?: number | undefined;
  placeholder?: string | undefined;
  disabled?: boolean | undefined;
  invalid?: boolean | undefined;
  name?: string | undefined;
}
