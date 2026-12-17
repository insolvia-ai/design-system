// SHARED — no react-native / react-dom / base-ui import. Pure TS + cn().
import { cn } from '../lib/cn';
import { pressTransition } from '../lib/motion';
import { coarseTouchTarget, disabledStyles, focusRing } from '../lib/styles';
import type { SpinnerSize } from '../spinner/spinner.props';

export type ButtonIntent = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Three weights of call-to-action, plus the one that destroys something.
 *
 * WHY `danger` IS HERE NOW. It used to be absent, and the reason given was
 * that "the semantic token set has no `danger-text` pair" — true when it was
 * written, and no longer true. `tokens` 0.5.0 measures and ships one:
 *
 *   danger-text on danger    light 6.1:1   dark 6.2:1   ✅ (4.5:1 AA floor)
 *   a hard-coded white       light 6.1:1   dark 2.8:1   ❌ dark
 *
 * The second row is the whole reason this needed a token rather than a colour
 * typed into this file: the dark scheme lifts `danger` to a light red, so a
 * white label fails there and would have looked correct to anyone checking
 * only the light canvas. `danger-text` flips with the scheme, which is what a
 * fill that also flips requires.
 *
 * `IconButton` shipped this fill row first, and its props module argued at
 * length that Button should NOT have it — precisely because a text button
 * carries text and nothing measured said the text was readable. That argument
 * is answered rather than overruled: the measurement now exists. The two
 * controls share one row (`icon-button.props.ts` imports this map), so a text
 * button and an icon button that destroy the same thing read as one control.
 *
 * `active:` repeats the hover colour: the token set derives one hovered danger
 * and no pressed one, and inventing a fourth red here is exactly the
 * hard-coded value the semantic layer exists to prevent.
 */
export const intentStyles: Record<ButtonIntent, string> = {
  primary:
    'bg-primary text-primary-text shadow-button hover:bg-primary-hover active:bg-primary-active',
  secondary: 'bg-secondary text-ink hover:bg-secondary-hover active:bg-surface-alt',
  // Muted at rest, so a row of toolbar actions reads quieter than its content;
  // ink once the pointer or a press lands on it.
  ghost:
    'bg-transparent text-muted hover:bg-surface-alt hover:text-ink active:bg-line active:text-ink',
  danger: 'bg-danger text-danger-text shadow-button hover:bg-danger-hover active:bg-danger-hover',
};

export const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3 text-sm compact:h-7 compact:px-2.5 compact:text-xs',
  // `h-11` (44px), the WCAG 2.5.5 target-size floor the Select trigger and
  // every Wheel row already hold. `sm` stays 32 as a deliberate opt-in to a smaller
  // target, and `lg` was already past it.
  md: 'h-11 gap-2 px-4 text-sm compact:h-8 compact:px-3 compact:text-[13px]/[18px]',
  lg: 'h-12 gap-2 px-6 text-base compact:h-9 compact:px-4 compact:text-[13px]/[18px]',
};

/**
 * The same three sizes, for a button whose label is a SENTENCE.
 *
 * A fixed `h-*` plus `whitespace-nowrap` is right for a word and wrong for a
 * clause. An armed destructive button spells out what it will destroy —
 * "Confirm — delete 54 files" — and on a phone that label ran off the side of
 * the button and gave the whole page a horizontal scrollbar, because a
 * non-wrapping box simply grows.
 *
 * So each row trades the fixed height for the SAME number as a minimum and
 * adds the vertical padding a fixed height was standing in for. A one-line
 * label is therefore laid out exactly as before — the `min-h` is the old `h`
 * — and a two-line one grows down instead of sideways. That is what makes
 * `wrap` safe to reach for without checking whether the label is long enough
 * to need it.
 *
 * Alignment is deliberately NOT changed: `buttonClass` centres its content and
 * a wrapped label stays centred. A caller wanting a ragged-right block adds
 * `text-start`, which is one utility and now merges cleanly.
 */
/**
 * The tighter leading padding of a button that opens with an `icon`, so the
 * glyph sits close to the pill's curve: 8px before the icon (4px on a ghost),
 * keeping the trailing side.
 */
export const iconPaddingStyles: Record<ButtonIntent, string> = {
  primary: 'compact:pl-2',
  secondary: 'compact:pl-2',
  ghost: 'compact:pl-1 compact:pr-2',
  danger: 'compact:pl-2',
};

export const wrapSizeStyles: Record<ButtonSize, string> = {
  sm: 'min-h-8 gap-1.5 px-3 py-1.5 text-sm compact:min-h-7 compact:px-2.5 compact:text-xs',
  md: 'min-h-11 gap-2 px-4 py-2 text-sm compact:min-h-8 compact:px-3 compact:py-1.5 compact:text-[13px]/[18px]',
  lg: 'min-h-12 gap-2 px-6 py-2.5 text-base compact:min-h-9 compact:px-4 compact:py-1.5 compact:text-[13px]/[18px]',
};

/**
 * THE BUSY STATE — `loading` on both leaves, and on IconButton.
 *
 * A busy button is NOT a disabled one, and the difference is the whole design:
 *
 * - It stays FOCUSABLE. `disabled` takes a `<button>` out of the tab order,
 *   so a keyboard user who just pressed Save would have focus thrown to
 *   `<body>` the instant the request started. Instead the leaves announce
 *   `aria-busy` + `aria-disabled` (native: `accessibilityState.busy` and
 *   `.disabled`) and simply ignore the press — web swallows the click with
 *   `preventDefault`, so a `type="submit"` cannot resubmit its form either.
 * - It keeps its FILL. `disabled` fades to half opacity, which reads as "you
 *   cannot do this"; a busy button is in the middle of doing it.
 * - It keeps its WIDTH. The label stays in the layout, transparent, and the
 *   Spinner is laid over it — so the button does not jump narrower the moment
 *   it is pressed and back again when the request lands. The label also stays
 *   the accessible name: a busy "Save" is still "Save", not "Loading".
 *
 * The spinner inherits the label's foreground (web `tone="current"`, native
 * `color`), which is already measured against every fill in `intentStyles`.
 */
export const loadingSpinnerSize: Record<ButtonSize, SpinnerSize> = { sm: 'sm', md: 'sm', lg: 'md' };

// The `| undefined` on each member is for `exactOptionalPropertyTypes` (on in
// tsconfig.base.json): the web leaf forwards `className` straight from its own
// props, where it is `string | undefined`, and that assignment is an error
// against a bare optional.
export interface ButtonClassOptions {
  intent?: ButtonIntent | undefined;
  size?: ButtonSize | undefined;
  /**
   * Let a sentence-length label wrap onto more than one line, growing the
   * button downwards instead of sideways. See `wrapSizeStyles`.
   */
  wrap?: boolean | undefined;
  className?: string | undefined;
}

/**
 * The button's Tailwind classes, exported so a link can be styled as a button
 * without a polymorphic component: `<Link className={buttonClass({ intent })}>`.
 * Web-only (Tailwind), but the string composition is platform-agnostic, so it
 * lives in the shared props module.
 */
export function buttonClass({
  intent = 'primary',
  size = 'md',
  wrap = false,
  className,
}: ButtonClassOptions = {}) {
  return cn(
    // A transparent hairline on every intent, so a caller's border colour has
    // a width to land on and no intent's box differs from another's.
    'inline-flex cursor-pointer items-center justify-center rounded-pill border-hairline border-transparent font-body font-medium no-underline',
    pressTransition,
    // Emitted as a pair with the size row rather than in the base string: a
    // later `whitespace-normal` would merge the earlier `whitespace-nowrap`
    // away, but the fixed `h-*` in `sizeStyles` would survive it and clip the
    // second line. The two have to move together, so they are chosen together.
    wrap ? 'whitespace-normal' : 'whitespace-nowrap',
    focusRing,
    'touch-manipulation',
    disabledStyles,
    intentStyles[intent],
    wrap ? wrapSizeStyles[size] : sizeStyles[size],
    // `sm` only: 32px is under the 44px floor on a finger, and the overlay
    // grows the TARGET without growing the box. `md`/`lg` are past it.
    size === 'sm' && coarseTouchTarget,
    className,
  );
}
