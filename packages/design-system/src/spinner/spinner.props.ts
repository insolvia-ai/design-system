// SHARED — no react-native / react-dom / base-ui import. Pure data.
export type SpinnerSize = 'sm' | 'md' | 'lg';

export const sizeStyles: Record<SpinnerSize, string> = {
  sm: 'size-4 border-2',
  md: 'size-6 border-2',
  lg: 'size-8 border-[3px]',
};

export const sizePx: Record<SpinnerSize, number> = { sm: 16, md: 24, lg: 32 };

/**
 * What the web ring is painted in.
 *
 * `primary` is the standalone spinner: a `line` track with a `primary` arc. It
 * is invisible on a primary FILL, which is exactly where a busy Button puts
 * it — so `current` draws the arc in `currentColor` over a faded track of the
 * same colour, and the spinner takes whatever foreground the control around it
 * already measured against its fill.
 *
 * Web only. React Native has no colour inheritance into a View, so the native
 * leaf takes an explicit `color` instead — the same split
 * `date-input-icon.native.tsx` makes for the same reason.
 */
export type SpinnerTone = 'primary' | 'current';

export const toneStyles: Record<SpinnerTone, string> = {
  primary: 'border-line border-t-primary',
  current: 'border-current/25 border-t-current',
};

/**
 * The default accessible name.
 *
 * A spinner with no name is an `aria-progressbar-name` failure on web and an
 * unlabelled busy indicator on native, and the name is the ONLY thing a screen
 * reader can convey about it — so it defaults rather than being required, and
 * the default is shared so the two leaves cannot announce different words for
 * the same state.
 */
export const DEFAULT_SPINNER_LABEL = 'Loading';
