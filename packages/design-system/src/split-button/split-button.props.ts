// SHARED — `react` only.
//
// A split button is two controls that read as one: the main action, and a
// chevron that opens a menu of alternatives. The menu is `Dropdown` — its
// state, roles and keyboard walk — so this module shares only what the two
// parts need to agree on: the look (`intent`) and the chevron's default name.
import * as React from 'react';

/** The two fills a split can wear. Both reuse the matching Button intent. */
export type SplitButtonIntent = 'secondary' | 'primary';

export interface SplitButtonRootOwnProps {
  intent?: SplitButtonIntent | undefined;
}

export interface SplitButtonActionOwnProps {
  /** A 14px glyph before the label, hidden from assistive tech. */
  icon?: React.ReactNode;
}

export interface SplitButtonMenuOwnProps {
  /**
   * The chevron segment's accessible name. The chevron is a glyph, so without
   * a name a screen reader would announce an unlabelled button.
   */
  label?: string | undefined;
}

export const DEFAULT_MENU_LABEL = 'More options';

export const SplitButtonContext = React.createContext<SplitButtonIntent>('secondary');
