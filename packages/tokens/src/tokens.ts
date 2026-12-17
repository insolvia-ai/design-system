// DO NOT EDIT — generated from packages/tokens/tokens.json
// Regenerate with: npm run tokens

/**
 * Design tokens for the React Native app, consumed as `@insolvia-ai/tokens`
 * and used with `StyleSheet.create`.
 *
 * Plain exported consts — no CSS, no Tailwind, no runtime, no dependencies.
 *
 * Colors are the SEMANTIC layer only. The raw palette (ink/brass/paper) is
 * deliberately absent rather than merely discouraged: nothing here exports
 * it, so UI code cannot couple to it by accident and a re-brand stays a
 * one-file change.
 *
 * Derived states are pre-computed with the same sRGB blend that `theme.css`
 * expresses as `color-mix(in srgb, ...)`. The browser defers that blend and
 * React Native cannot, so it is resolved here — both stacks land on the
 * same pixel.
 */

/** A color scheme a consumer can render. Every one is declared in `colors`. */
export type ColorSchemeName = 'light' | 'dark';

/**
 * One complete mapping of colour name onto an sRGB value: the semantic
 * roles, their derived states, and the neutral ramp steps.
 *
 * Every member is required, so a scheme that omits one — a missing
 * dark-mode value — is a compile error, never a silent fallback.
 *
 * The ramp steps sit here, rather than in an export of their own, so that
 * one lookup answers every colour question a leaf has and a consumer
 * overrides a ramp step through exactly the seam it already overrides a
 * role through. They are still a scale rather than roles: prefer `bg` or
 * `line` where one says what you mean, and reach for a step when nothing
 * does.
 */
export interface ColorScheme {
  /** The ground BEHIND the app frame — side navigation, the gutter around an inset panel. One step darker than [bg] in both schemes. */
  readonly canvas: string;

  /** App background. */
  readonly bg: string;

  /** Raised surface behind cards, sheets, and dialogs. */
  readonly card: string;

  /** A surface one step above [card]: Dialog, AlertDialog and Drawer panels, and the group header row of a List or Table. [ink] is 13.7:1 on it (dark), 15.3:1 (light); [muted] 5.82:1 and 5.36:1. */
  readonly raised: string;

  /** The band behind a group header or a table header row. Light it is a grey step below the page, where [raised] (white) would vanish against a card; dark it matches [raised]. [muted] on it is 4.58:1 light and 5.82:1 dark. */
  readonly header: string;

  /** The filled resting surface of a small control — a Chip at rest. [muted] on it is 4.74:1 (dark) and 4.71:1 (light). */
  readonly control: string;

  /** Text-field fill: Input, Textarea, and every control drawn like one. */
  readonly field: string;

  /** Text-field border, matched to a measured reference: about 2.4:1 against [bg] in both schemes, BELOW WCAG 1.4.11's 3:1. A deliberate choice — a field still reads by its fill and its placeholder. An edge that is the ONLY sign of a control uses [controlLine]. */
  readonly fieldLine: string;

  /** Hovered text-field border. */
  readonly fieldLineHover: string;

  /** The edge of an unchecked Checkbox or Radio and an off Switch's track — the only thing that shows such a control is there, so it holds WCAG 1.4.11's 3:1 on [bg], [card] and [raised] in both schemes. */
  readonly controlLine: string;

  /** Secondary Button fill. [ink] on it is 13.5:1 in both schemes. */
  readonly secondary: string;

  /** Hovered secondary Button fill. */
  readonly secondaryHover: string;

  /** Floating surface behind menus, listboxes, popovers, hover cards and tooltips. Dark: one step above [card] so a menu lifts off the page; light: white like [card], raised by [popoverLine] and `shadow-popover` instead. */
  readonly popover: string;

  /** Border and divider colour on [popover]. */
  readonly popoverLine: string;

  /** The highlighted row on [popover] — a hovered or keyboard-active menu item or option. [ink] is 10.8:1 on it (dark) and 13.5:1 (light); [muted] 4.61:1 and 4.71:1. */
  readonly popoverHover: string;

  /** Inset/alternate surface — table stripes, wells, code blocks. */
  readonly surfaceAlt: string;

  /** Body text on [bg]. 14.7:1 dark, 14.6:1 light. */
  readonly ink: string;

  /** The strongest text: what a user typed into a field. Light it is [ink]; dark it is white (16.45:1 on [field]). */
  readonly inkStrong: string;

  /** The brand ink used by headers and the wordmark. */
  readonly brand: string;

  /** Primary action colour — filled CTAs and selection. A FILL: [primaryText] on it is 4.70:1 dark and 5.37:1 light. As text, use [primaryInk]; the dark fill scores 3.98:1 on [bg]. */
  readonly primary: string;

  /** Text/icon color that sits on top of [primary]. */
  readonly primaryText: string;

  /** Primary as TEXT or a glyph — links, the primary text tone, an active nav label. Its own role because no dark indigo can be both a fill under white text (needs ≤0.18 luminance) and text on dark surfaces (needs ≥0.25): dark lifts to 4.53:1 on surfaceAlt, light is the same value as [primary]. */
  readonly primaryInk: string;

  /** Focus ring and highlights. A ring is a non-text indicator (3:1): 3.98:1 on dark [bg], 4.47:1 on light. */
  readonly accent: string;

  /** De-emphasized text (captions, metadata). 6.26:1 dark, 4.80:1 light on [bg]; 4.50:1 on light [surfaceAlt], the floor that set it. */
  readonly muted: string;

  /** Thin divider/border color. */
  readonly line: string;

  /** An outline that is the only thing drawn and must still read at WCAG 1.4.11's 3:1: an unfilled rating star, an upcoming step's ring, a grouped avatar's edge. Measured: light 4.31:1 on [bg], 4.53:1 on [card], 3.81:1 on [surfaceAlt]; dark 3.91:1 on [bg], 3.78:1 on [card], 3.28:1 on [surfaceAlt]. An unchecked Checkbox, Radio or off Switch uses [controlLine]; a text field's edge is [fieldLine]. Kept apart from [line] so dividers stay quiet. */
  readonly lineStrong: string;

  /** Success/confirmed state. Clears 4.5:1 on bg, card and surfaceAlt in both schemes. */
  readonly success: string;

  /** Warning/attention state. Clears 4.5:1 on bg, card and surfaceAlt in both schemes. */
  readonly warning: string;

  /** Error/destructive state. Clears 4.5:1 on bg, card and surfaceAlt in both schemes (4.51:1 on dark surfaceAlt is the tightest). */
  readonly danger: string;

  /** Informational accent — an Alert's icon and tint. Light 4.45:1 on [bg], dark 7.65:1. */
  readonly info: string;

  /** Cautionary accent, warmer than [warning] — an Alert's icon and tint for a warning. Light 4.55:1 on [bg], dark 8.41:1. */
  readonly caution: string;

  /** Text/icon color that sits on top of [danger]: 5.39:1 light (white on red), 5.38:1 dark (night1 on redBright). The foreground flips with the scheme because white on the lifted dark red fails. */
  readonly dangerText: string;

  /** Primary text/icon color for controls drawn OVER media — a player transport, a delete affordance on a frame, a filmstrip arrow. 21:1 on [overlayScrim], and 17.4:1 with that scrim at 80% over mid-grey media. Same value in both schemes; see the note above. */
  readonly overlayInk: string;

  /** De-emphasized text/icons over media — a timecode, a duration badge. 9.9:1 on [overlayScrim], 9.0:1 with that scrim at 80% over mid-grey media. Same value in both schemes. */
  readonly overlayMuted: string;

  /** The darkening laid UNDER overlay controls so they are legible on media the app cannot see. Opaque on purpose: a caller applies the alpha it wants at the call site (`bg-overlay-scrim/80`, a gradient stop), because how much scrim a control needs is a property of that control, not of the theme. Same value in both schemes. */
  readonly overlayScrim: string;

  /** Hover fill for a control over media. An ALPHA white rather than a solid, because it composes over a frame this package has never seen — a solid would assume a background and paint a grey box on a bright photograph. Same value in both schemes. */
  readonly overlayHover: string;

  /** Pressed fill for a control over media — one step up from [overlayHover], and alpha for the same reason. Same value in both schemes. */
  readonly overlayActive: string;

  /** Tooltip fill. Follows [popover]: a tooltip is a small floating surface, not an inversion, so a dark UI gets a dark tooltip. */
  readonly tooltip: string;

  /** Tooltip text on [tooltip]. Follows [ink] — 12.7:1 dark, 15.3:1 light. Keep the pair at 4.5:1 or better when overriding either. */
  readonly tooltipText: string;

  /** Hovered [primary]. Dark darkens too: the dark fill carries white text, and lightening it 12% put that text at 3.77:1. */
  readonly primaryHover: string;

  /** Pressed [primary]. */
  readonly primaryActive: string;

  /** Hovered [accent]. */
  readonly accentHover: string;

  /** Hovered [danger]. */
  readonly dangerHover: string;

  /** Neutral 1 — app background. */
  readonly neutral1: string;

  /** Neutral 2 — subtle background. */
  readonly neutral2: string;

  /** Neutral 3 — UI element background. */
  readonly neutral3: string;

  /** Neutral 4 — hovered UI element background. */
  readonly neutral4: string;

  /** Neutral 5 — active/selected UI element background. */
  readonly neutral5: string;

  /** Neutral 6 — subtle border and separator. */
  readonly neutral6: string;

  /** Neutral 7 — UI element border and focus ring. */
  readonly neutral7: string;

  /** Neutral 8 — hovered UI element border. */
  readonly neutral8: string;

  /** Neutral 9 — solid background. */
  readonly neutral9: string;

  /** Neutral 10 — hovered solid background. */
  readonly neutral10: string;

  /** Neutral 11 — low-contrast text. */
  readonly neutral11: string;

  /** Neutral 12 — high-contrast text. */
  readonly neutral12: string;

  /** Neutral alpha 1 — app background, as a transparent overlay. */
  readonly neutralA1: string;

  /** Neutral alpha 2 — subtle background, as a transparent overlay. */
  readonly neutralA2: string;

  /** Neutral alpha 3 — UI element background, as a transparent overlay. */
  readonly neutralA3: string;

  /** Neutral alpha 4 — hovered UI element background, as a transparent overlay. */
  readonly neutralA4: string;

  /** Neutral alpha 5 — active/selected UI element background, as a transparent overlay. */
  readonly neutralA5: string;

  /** Neutral alpha 6 — subtle border and separator, as a transparent overlay. */
  readonly neutralA6: string;

  /** Neutral alpha 7 — UI element border and focus ring, as a transparent overlay. */
  readonly neutralA7: string;

  /** Neutral alpha 8 — hovered UI element border, as a transparent overlay. */
  readonly neutralA8: string;

  /** Neutral alpha 9 — solid background, as a transparent overlay. */
  readonly neutralA9: string;

  /** Neutral alpha 10 — hovered solid background, as a transparent overlay. */
  readonly neutralA10: string;

  /** Neutral alpha 11 — low-contrast text, as a transparent overlay. */
  readonly neutralA11: string;

  /** Neutral alpha 12 — high-contrast text, as a transparent overlay. */
  readonly neutralA12: string;
}

/** Every color name UI code may speak — semantic roles and ramp steps. */
export type SemanticColorName = keyof ColorScheme;

/** Every semantic color, per scheme. */
export const colors = {
  /** The light-mode mapping of palette onto semantics and ramp steps. */
  light: {
    canvas: '#EFEFF0',
    bg: '#F9F9FA',
    card: '#FFFFFF',
    raised: '#FFFFFF',
    header: '#EDEDEF',
    control: '#F0F0F2',
    field: '#FFFFFF',
    fieldLine: '#A4A4A6',
    fieldLineHover: '#74767E',
    controlLine: '#8A8C91',
    secondary: '#F0F0F2',
    secondaryHover: '#EBEBED',
    popover: '#FFFFFF',
    popoverLine: '#DCDCE0',
    popoverHover: '#F0F0F2',
    surfaceAlt: '#EBEBED',
    ink: '#23252A',
    inkStrong: '#23252A',
    brand: '#23252A',
    primary: '#5662C1',
    primaryText: '#FFFFFF',
    primaryInk: '#5662C1',
    accent: '#5E6AD2',
    muted: '#676B71',
    line: '#E2E2E2',
    lineStrong: '#74767E',
    success: '#327754',
    warning: '#7D6827',
    danger: '#B74343',
    info: '#1A7F91',
    caution: '#B35A0E',
    dangerText: '#FFFFFF',
    overlayInk: '#FFFFFF',
    overlayMuted: '#FFFFFFB3',
    overlayScrim: '#000000',
    overlayHover: '#FFFFFF33',
    overlayActive: '#FFFFFF4D',
    tooltip: '#FFFFFF',
    tooltipText: '#23252A',
    primaryHover: '#4C56AA',
    primaryActive: '#454E9A',
    accentHover: '#535DB9',
    dangerHover: '#A13B3B',
    neutral1: '#FCFCFC',
    neutral2: '#F9F9F9',
    neutral3: '#F0F0F0',
    neutral4: '#E8E8E8',
    neutral5: '#E0E0E0',
    neutral6: '#D9D9D9',
    neutral7: '#CECECE',
    neutral8: '#BBBBBB',
    neutral9: '#8D8D8D',
    neutral10: '#838383',
    neutral11: '#646464',
    neutral12: '#202020',
    neutralA1: '#00000003',
    neutralA2: '#00000006',
    neutralA3: '#0000000F',
    neutralA4: '#00000017',
    neutralA5: '#0000001F',
    neutralA6: '#00000026',
    neutralA7: '#00000031',
    neutralA8: '#00000044',
    neutralA9: '#00000072',
    neutralA10: '#0000007C',
    neutralA11: '#0000009B',
    neutralA12: '#000000DF',
  },

  /** The dark-mode mapping of palette onto semantics and ramp steps. */
  dark: {
    canvas: '#09090A',
    bg: '#121213',
    card: '#161617',
    raised: '#1A1A1B',
    header: '#1A1A1B',
    control: '#2A2B2D',
    field: '#212123',
    fieldLine: '#505155',
    fieldLineHover: '#70727C',
    controlLine: '#68696D',
    secondary: '#1B1B1C',
    secondaryHover: '#222224',
    popover: '#1E1E20',
    popoverLine: '#3A3B3E',
    popoverHover: '#2E2E31',
    surfaceAlt: '#232325',
    ink: '#E3E4E6',
    inkStrong: '#FFFFFF',
    brand: '#FFFFFF',
    primary: '#5E6AD2',
    primaryText: '#FFFFFF',
    primaryInk: '#7983D9',
    accent: '#5E6AD2',
    muted: '#959597',
    line: '#232426',
    lineStrong: '#70727C',
    success: '#4CB782',
    warning: '#F2C94C',
    danger: '#EB5757',
    info: '#26B5CE',
    caution: '#F2994A',
    dangerText: '#121213',
    overlayInk: '#FFFFFF',
    overlayMuted: '#FFFFFFB3',
    overlayScrim: '#000000',
    overlayHover: '#FFFFFF33',
    overlayActive: '#FFFFFF4D',
    tooltip: '#1E1E20',
    tooltipText: '#E3E4E6',
    primaryHover: '#5662C1',
    primaryActive: '#4F59B0',
    accentHover: '#717CD7',
    dangerHover: '#ED6B6B',
    neutral1: '#111111',
    neutral2: '#191919',
    neutral3: '#222222',
    neutral4: '#2A2A2A',
    neutral5: '#313131',
    neutral6: '#3A3A3A',
    neutral7: '#484848',
    neutral8: '#606060',
    neutral9: '#6E6E6E',
    neutral10: '#7B7B7B',
    neutral11: '#B4B4B4',
    neutral12: '#EEEEEE',
    neutralA1: '#00000000',
    neutralA2: '#FFFFFF09',
    neutralA3: '#FFFFFF12',
    neutralA4: '#FFFFFF1B',
    neutralA5: '#FFFFFF22',
    neutralA6: '#FFFFFF2C',
    neutralA7: '#FFFFFF3B',
    neutralA8: '#FFFFFF55',
    neutralA9: '#FFFFFF64',
    neutralA10: '#FFFFFF72',
    neutralA11: '#FFFFFFAF',
    neutralA12: '#FFFFFFED',
  },
} as const satisfies Record<ColorSchemeName, ColorScheme>;

/**
 * Exhaustiveness guard: naming a scheme in `ColorSchemeName` without
 * declaring its colors above stops compiling
 * rather than resolving to `undefined` at runtime.
 */
type DeclaredScheme = keyof typeof colors;
type SchemesExhaustive = [Exclude<ColorSchemeName, DeclaredScheme>] extends [never] ? true : never;
// An expression, not a binding: a consumer type-checking this source with
// `noUnusedLocals` would reject an unread `const`.
void (true satisfies SchemesExhaustive);

/**
 * The roles that follow another role, and which one. `colors` already holds
 * their resolved values; this is for a theme merge, which carries an
 * override of the followed role onto every alias the override leaves out.
 */
export const colorAliases = {
  tooltip: 'popover',
  tooltipText: 'ink',
} as const satisfies Partial<Record<SemanticColorName, SemanticColorName>>;

/**
 * Spacing scale — a 4pt base grid. Use these instead of magic numbers so
 * layout rhythm stays consistent across every surface.
 */
export interface Spacing {
  /** 4 — tightest gutter (icon to label). */
  readonly xs: number;

  /** 8 — inner padding of compact controls. */
  readonly sm: number;

  /** 16 — the default gutter. */
  readonly md: number;

  /** 24 — separation between related blocks. */
  readonly lg: number;

  /** 32 — separation between sections. */
  readonly xl: number;

  /** 48 — page-level breathing room. */
  readonly xxl: number;
}

/** A step on the spacing scale. */
export type SpacingStep = keyof Spacing;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const satisfies Spacing;

/**
 * Corner-radius scale, in density-independent pixels — the unit React
 * Native's `borderRadius` already speaks.
 */
export interface Radii {
  /** 0 — square corners, named so a component can ask for "no radius" in the same vocabulary as every other step. */
  readonly none: number;

  /** 4 — the faintest softening; checkbox ticks, tags, dense table cells. */
  readonly xs: number;

  /** 0 by default — chips, inputs, small controls. */
  readonly sm: number;

  /** 8 — buttons and the default control radius. */
  readonly md: number;

  /** 12 — cards and raised surfaces. */
  readonly lg: number;

  /** 20 — modal panels: Dialog, AlertDialog, Drawer. */
  readonly xl: number;

  /** 999 — fully rounded (pills, avatars). */
  readonly pill: number;
}

/** A step on the corner-radius scale. */
export type RadiusName = keyof Radii;

export const radii = {
  none: 0,
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 20,
  pill: 999,
} as const satisfies Radii;

/**
 * Stroke widths, in density-independent pixels — the unit that React Native
 * calls `borderWidth`. Every border and divider a leaf draws reads `hairline`.
 */
export interface BorderWidths {
  /** 0.5 — every border and divider a leaf draws: card and input outlines, menu and listbox edges, separators. A theme that wants a solid 1px stroke sets it to 1. */
  readonly hairline: number;
}

/** A stroke width. */
export type BorderWidthName = keyof BorderWidths;

export const borderWidths = {
  hairline: 0.5,
} as const satisfies BorderWidths;

/**
 * Elevation, as CSS `box-shadow` strings. React Native takes the same string
 * in its `boxShadow` style (0.76+), and react-native-web forwards it as CSS,
 * so a native leaf lifts exactly as its web twin does.
 */
export interface Shadows {
  /** Hairline lift — hovered rows, sticky headers. */
  readonly sm: string;

  /** Standard card elevation. */
  readonly md: string;

  /** Popovers, menus, and dialogs. */
  readonly lg: string;

  /** Floating surfaces over content: menus, listboxes, popovers. */
  readonly popover: string;

  /** A flyout opened FROM another floating surface — a sub-menu: [popover] plus a wide soft layer that separates it from its parent. */
  readonly popoverNested: string;

  /** Modal panels: Dialog, AlertDialog, Drawer. They carry no border; this is their whole edge. */
  readonly dialog: string;

  /** The lift under a filled (primary, danger) Button. */
  readonly button: string;
}

/** A shadow step. */
export type ShadowName = keyof Shadows;

export const shadows = {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  popover: '0 3px 8px rgb(0 0 0 / 0.13), 0 2px 5px rgb(0 0 0 / 0.13), 0 1px 1px rgb(0 0 0 / 0.13)',
  popoverNested:
    '0 3px 8px rgb(0 0 0 / 0.13), 0 2px 5px rgb(0 0 0 / 0.13), 0 1px 1px rgb(0 0 0 / 0.13), 0 4px 40px rgb(0 0 0 / 0.1)',
  dialog:
    '0 4px 40px rgb(0 0 0 / 0.1), 0 3px 20px rgb(0 0 0 / 0.13), 0 3px 12px rgb(0 0 0 / 0.13), 0 2px 8px rgb(0 0 0 / 0.13), 0 1px 1px rgb(0 0 0 / 0.13)',
  button: '0 0.5px 1px 1px rgb(0 0 0 / 0.3)',
} as const satisfies Shadows;

/**
 * Type families, as authored: the same CSS family stacks the web surfaces
 * use. React Native resolves a single registered family rather than a
 * stack, so a native leaf must NOT pass `heading` through verbatim — it
 * maps the role onto each platform's own serif instead. See
 * design-system/src/lib/native-typography.native.ts, which owns that
 * mapping and the reason no font file ships with either package.
 *
 * `mono` needs the same treatment for the same reason — iOS ships Menlo,
 * and Android maps the `monospace` generic — so a native leaf takes the
 * platform's monospace rather than this stack verbatim.
 *
 * `body` needs no such mapping: this stack already resolves to the
 * platform UI family on every target.
 */
export interface Typography {
  /** Display/heading family — Inter, falling back to the platform sans. No font file ships; a consumer that wants Inter loads it. */
  readonly heading: string;

  /** Body/UI family — Inter, falling back to the platform sans. No font file ships; a consumer that wants Inter loads it. */
  readonly body: string;

  /** Monospace family — code, IDs, keyboard shortcuts, anything that must align by column. */
  readonly mono: string;
}

/** A type role. */
export type FontRole = keyof Typography;

export const typography = {
  heading: '"Inter", ui-sans-serif, system-ui, sans-serif',
  body: '"Inter", ui-sans-serif, system-ui, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
} as const satisfies Typography;

/** One step of the type scale, in the units React Native takes. */
export interface TypeStep {
  /** Font size, in density-independent pixels. */
  readonly fontSize: number;

  /** Line height, in density-independent pixels — absolute, as RN expects. */
  readonly lineHeight: number;
}

/**
 * Type scale — font size and line height per step, the same values
 * `theme.css` gives Tailwind's `text-*` utilities. A native leaf spreads a
 * step into a style (`{ ...typeScale.sm }`) where the web leaf writes
 * `text-sm`, so the two cannot disagree about how big body text is.
 *
 * Step names are Tailwind's, which is why two of them need quoting:
 * `typeScale['2xl']`.
 */
export interface TypeScale {
  /** 12/16 — captions, metadata, badges, avatar initials. */
  readonly xs: TypeStep;

  /** 14/20 — body copy and control text; the package's default size. */
  readonly sm: TypeStep;

  /** 16/24 — emphasized body, glyphs that sit beside body text. */
  readonly base: TypeStep;

  /** 18/28 — titles, PIN digits. */
  readonly lg: TypeStep;

  /** 20/28 — the step between a title and a section heading. */
  readonly xl: TypeStep;

  /** 24/32 — section headings (Text `heading`). */
  readonly '2xl': TypeStep;

  /** 30/36 — a page's opening statement (Text `display`). */
  readonly '3xl': TypeStep;
}

/** A step on the type scale. */
export type TypeScaleStep = keyof TypeScale;

export const typeScale = {
  xs: { fontSize: 12, lineHeight: 16 },
  sm: { fontSize: 14, lineHeight: 20 },
  base: { fontSize: 16, lineHeight: 24 },
  lg: { fontSize: 18, lineHeight: 28 },
  xl: { fontSize: 20, lineHeight: 28 },
  '2xl': { fontSize: 24, lineHeight: 32 },
  '3xl': { fontSize: 30, lineHeight: 36 },
} as const satisfies TypeScale;

/**
 * Motion primitives, so a duration or a curve is a token rather than a
 * number typed into a component and never matched anywhere else.
 *
 * Durations are plain milliseconds — the unit `Animated.timing`, `withTiming`
 * and CSS all take — given to each stack in the form it wants: a number
 * here, `120ms` in `theme.css`.
 *
 * The easing is authored in the CSS `cubic-bezier()` form, which is what the
 * web side needs literally. A native consumer reads the same four control
 * points out of it — `Easing.bezier(0.2, 0, 0, 1)` — so both stacks describe
 * one curve rather than two that happen to look similar.
 */
export interface Motion {
  /** 120ms — state flips the eye should not have to wait for: hover, focus ring, checkbox tick. */
  readonly durationFast: number;

  /** 200ms — the default transition: things that move, open, or fade. */
  readonly durationBase: number;

  /** The one standard curve — quick to leave, slow to settle. Authored in the CSS form; a native consumer feeds the same four control points to Easing.bezier. */
  readonly easingStandard: string;
}

/** A motion primitive — a duration or an easing curve. */
export type MotionToken = keyof Motion;

export const motion = {
  durationFast: 120,
  durationBase: 200,
  easingStandard: 'cubic-bezier(0.2, 0, 0, 1)',
} as const satisfies Motion;
