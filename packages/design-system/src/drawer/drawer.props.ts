// SHARED — imports `react` and the dialog's props module only (a props module
// importing another props module is fine: both are renderer-free, and the
// ESLint fence only bans renderers).
//
// A drawer IS a dialog — modal, focus-trapping, Escape-dismissable — that
// enters from an edge instead of the middle. So the state machine and id
// scheme are the dialog's verbatim, exactly as AlertDialog reuses them, and
// what is new here is only WHERE the panel sits. Its own context instance, so
// a Dialog nested inside a Drawer (or the reverse) can never cross-wire, and
// its own accessor so a misuse error names the right component.
import * as React from 'react';

import {
  useDialogState,
  type DialogContextValue,
  type DialogRootOwnProps,
} from '../dialog/dialog.props';

export type DrawerContextValue = DialogContextValue;

export type DrawerSide = 'left' | 'right' | 'top' | 'bottom';

export interface DrawerRootOwnProps extends DialogRootOwnProps {
  /** Which edge the panel enters from. Defaults to `right`. */
  side?: DrawerSide | undefined;
}

export const DrawerRootContext = React.createContext<
  (DrawerContextValue & { side: DrawerSide }) | null
>(null);

export function useDrawerRootContext(part: string): DrawerContextValue & { side: DrawerSide } {
  const ctx = React.useContext(DrawerRootContext);
  if (!ctx) throw new Error(`Drawer.${part} must be rendered inside <Drawer.Root>`);
  return ctx;
}

/** The dialog's machine, verbatim — one state convention, three anatomies. */
export const useDrawerState = useDialogState;

/**
 * Panel geometry per edge. Web class names.
 *
 * `max-w-xs` is the 20rem container width. It read `max-w-[20rem]` while the
 * t-shirt spacing steps shadowed Tailwind's container scale — dialog.web.tsx
 * carries that account. `max-h-[80vh]` stays an explicit length for an
 * unrelated reason: heights never consult the container scale, so no named key
 * means a fraction of the viewport.
 */
export const sideStyles: Record<DrawerSide, string> = {
  left: 'inset-y-0 left-0 h-full w-full max-w-xs rounded-r-xl',
  right: 'inset-y-0 right-0 h-full w-full max-w-xs rounded-l-xl',
  top: 'inset-x-0 top-0 w-full max-h-[80vh] rounded-b-xl',
  bottom: 'inset-x-0 bottom-0 w-full max-h-[80vh] rounded-t-xl',
};

/**
 * Enter motion per edge: the panel slides in from the edge it is pinned to,
 * on the base duration and the standard curve. Under reduced motion it fades
 * instead — the slide is dropped, the opacity is not. Web class names; the
 * strings live here beside `sideStyles` because they are keyed the same way.
 */
const slideIn =
  'transition-[translate,opacity] duration-base ease-standard motion-reduce:transition-opacity motion-reduce:starting:opacity-0';

export const sideEnterStyles: Record<DrawerSide, string> = {
  left: `${slideIn} starting:-translate-x-full`,
  right: `${slideIn} starting:translate-x-full`,
  top: `${slideIn} starting:-translate-y-full`,
  bottom: `${slideIn} starting:translate-y-full`,
};

/** True for the edges that make a tall panel rather than a wide one. */
export function isVerticalEdge(side: DrawerSide): boolean {
  return side === 'left' || side === 'right';
}

/** The close button's accessible name when `Drawer.Panel` is given no `closeLabel`. */
export const DEFAULT_DRAWER_CLOSE_LABEL = 'Close';

/**
 * What every panel takes on top of its platform's own props: the close button
 * in its top corner. On by default — a modal a pointer user cannot see a way
 * out of is the failure this exists to prevent; `Drawer.Close` remains for a
 * labelled action of your own ("Done", "Apply").
 */
export interface DrawerPanelOwnProps {
  /** Overrides the Root's side for this panel. Rarely needed. */
  side?: DrawerSide | undefined;
  /** Draw the × in the top corner. Defaults to `true`. */
  closeButton?: boolean | undefined;
  /** The ×'s accessible name. Defaults to `"Close"`. */
  closeLabel?: string | undefined;
  /**
   * The panel's heading, centred at its top beside the ×, and the dialog's
   * accessible name. Optional — shorthand for a `Drawer.Title` as the first
   * child, which works the same.
   */
  title?: React.ReactNode;
  /**
   * Round the two corners that face the page — on a bottom or top drawer only,
   * the sheet a phone shows. Side drawers stay flush. Defaults to `false`.
   */
  rounded?: boolean | undefined;
}

/** The radius `rounded` applies, px/dp. One value both leaves agree on. */
export const DRAWER_ROUNDED_RADIUS = 16;

/** Whether `rounded` applies to a panel on this edge. */
export function canRound(side: DrawerSide): boolean {
  return side === 'top' || side === 'bottom';
}

/**
 * A bottom drawer is dragged down by its handle to close. These decide when a
 * drag that ended counts as "put it away" rather than "let it go": far enough,
 * or flicked fast enough. Short of both, the panel springs back.
 *
 * Distances are pixels/dp, velocity pixels per millisecond — the unit both RN's
 * PanResponder (`vy`) and a pointer-event delta over elapsed ms give.
 */
export const DRAG_DISMISS_DISTANCE = 80;
export const DRAG_DISMISS_VELOCITY = 0.5;

export function shouldDismissDrag(distance: number, velocity: number): boolean {
  return distance > DRAG_DISMISS_DISTANCE || (distance > 0 && velocity > DRAG_DISMISS_VELOCITY);
}

/** Only a bottom drawer has a handle: it is the one a thumb pulls down. */
export function hasDragHandle(side: DrawerSide): boolean {
  return side === 'bottom';
}

/**
 * Whether the panel drew its ×, for the Title to leave equal room on both
 * sides of itself and so stay centred. Its own context, below the Root's,
 * because it is a fact about one Panel.
 */
export const DrawerPanelContext = React.createContext<{ closeButton: boolean }>({
  closeButton: false,
});
