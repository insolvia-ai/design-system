---
name: design-system-theming
description: >-
  Consumer. Re-brand @insolvia-ai/design-system without forking it — the
  semantic role names to override, the CSS custom property seam on web, the
  ThemeProvider seam on React Native — colours, and since 0.20.0 corner radii
  and type families too — why overrides are partial, and the one asymmetry
  between the platforms: derived states like primaryHover follow the base
  colour on web but are pre-computed on native. Use when changing brand
  colours, corners or fonts, when an override moved a colour but left its
  hover state behind, when a radius or font override does nothing on React
  Native, when a colour is right on one platform and wrong on the other, or
  when tempted to reach for a raw palette name.
---

# Re-branding the design system

The default theme is a complete, opinionated look, not a blank slate to
colour in. Since tokens 0.6.0 (design-system 0.24.0) it is dense and
dark-first:
- an indigo `primary`, neutral greys, 0.5px hairlines, and corners of
  4/6/8/12/20px;
- Inter, compact 28–36px controls, and pill buttons;
- light and dark measured to WCAG contrast.

**A consumer that wants exactly that look passes no overrides at all.** Every
component already paints in colour; nothing waits on a theme to become
usable.

Each platform still has an override seam for a re-brand. Speak the
**semantic** layer only.

## The semantic roles

These are the names an override may use:

| Role | Use |
| --- | --- |
| `canvas` | The ground behind side navigation and inset panels |
| `bg` | Page background |
| `card` | A card on the page |
| `raised` | One step above `card`: modal panels (Dialog, AlertDialog, Drawer) |
| `header` | The band behind a list group header or a table header row |
| `surfaceAlt` | Secondary surface; hover and selected fills |
| `control` | The filled resting surface of a small control (a chip, an active tab, a pressed toggle) |
| `popover` / `popoverLine` / `popoverHover` | Floating surfaces (menus, listboxes, popovers), their border, a highlighted row |
| `field` / `fieldLine` / `fieldLineHover` | A text field's fill, its border, its hovered border. **`fieldLine` is below 3:1 on purpose** (about 2.4:1 against `bg`, matched to a reference): don't use it for an edge that is the only sign of a control |
| `controlLine` | The edge of an unchecked Checkbox or Radio and an off Switch's track, held at 3:1 on `bg`, `card` and `raised` (tokens 0.8.0) |
| `secondary` / `secondaryHover` | A secondary Button's fill |
| `ink` | Body text |
| `inkStrong` | What a user typed into a field |
| `muted` | Secondary text |
| `brand` | Brand mark |
| `primary` / `primaryText` | The primary FILL, and the text on it |
| `primaryInk` | Primary as TEXT or a glyph (links, active labels); the fill is too dark to read as text in the dark scheme |
| `accent` | The focus ring |
| `line` | Dividers and surface edges (cards, popovers, table rules) |
| `lineStrong` | An outline that is all a thing draws (unfilled rating star, upcoming step ring, grouped avatar edge) — 3:1 on every surface, both schemes. An unchecked control's edge is `controlLine`; a text field's is `fieldLine` |
| `success` / `warning` / `danger` | Status |
| `info` / `caution` | The accents of an informational and a cautionary Alert. `caution` is warmer than `warning` |

Plus the derived states `primaryHover`, `primaryActive`, `accentHover` and
`dangerHover`, and the alias roles `tooltip` / `tooltipText`, which follow
`popover` / `ink` until overridden.

Beyond colour: radii `xs` to `xl` (4/6/8/12/20; `xl` rounds modal panels), the
`--shadow-popover`, `--shadow-popover-nested`, `--shadow-dialog` and
`--shadow-button` shadows (web only), and `--border-width-hairline`.

**Raw palette names are exported nowhere, in either direction.** That is
deliberate and it is what makes a re-brand a one-place change. If you find
yourself wanting one, the role you need is missing — say so upstream rather than
hard-coding a hex.

## Web: override the custom properties

Override after importing the stylesheet. On web the derived states are
`color-mix()` over the base, so they follow automatically:

```css
@import 'tailwindcss';
@import '@insolvia-ai/design-system/theme.css';

:root {
  --color-primary: #155e63;
}
```

Role names become custom properties in kebab-case: `primaryText` is
`--color-primary-text`, `surfaceAlt` is `--color-surface-alt`.

Dark mode is the `[data-theme='dark']` selector, so override inside it to change
the dark palette:

```css
[data-theme='dark'] {
  --color-primary: #7fd1d9;
}
```

Typography is the same seam: `--font-heading` and `--font-body`. So are the
corners: `--radius-xs` through `--radius-xl`. Since 0.24.0 the base theme
rounds at 4 / 6 / 8 / 12px (20px for `xl`) and sets Inter, falling back to the
platform sans; no font file ships, so load Inter yourself if you want it rather
than the fallback. Setting `--radius-md: 0` squares every control at once.

Three more seams arrived in 0.24.0:

- **Floating surfaces** — menus, listboxes, popovers, tooltips — paint
  `--color-popover`, `--color-popover-line` and `--color-popover-hover`, apart
  from `--color-card`. Tooltips follow them (`--color-tooltip`,
  `--color-tooltip-text`). Primary-coloured TEXT (links, the primary text tone)
  is `--color-primary-ink`, separate from the `--color-primary` fill.
- **Stroke width** — every border and divider reads `--border-width-hairline`,
  0.5px by default. Set `1px` for solid strokes.
- **Density** — compact by default: 28/32/36px buttons, 32px fields and menu
  rows, 36px list and table rows, 28px tabs. `data-density="comfortable"` on an
  ancestor restores the 44px touch sizes for a touch-first surface.

## React Native: wrap the tree in ThemeProvider

```tsx
import { ThemeProvider } from '@insolvia-ai/design-system';

<ThemeProvider
  theme={{
    light: { primary: '#155E63' },
    dark: { primary: '#7FD1D9' },
    radii: { md: 8 },
    fonts: { heading: 'Spectral_600SemiBold' },
  }}
>
  <App />
</ThemeProvider>;
```

Every leaf below picks the overrides up at render time. `ThemeProvider` imports
no renderer, so it is safe to wrap a web tree in it too — it is simply inert
there, which lets a cross-platform app write one provider instead of branching
on platform.

`borderWidths: { hairline: 1 }` and `density: 'comfortable'` are the native
spellings of the stroke and density seams above, and need **0.24.0 or later**.

`radii` and `fonts` need **0.20.0 or later**. Before that the provider carried
colours and nothing else, so on React Native a corner and a heading face could
not be changed at all — the values were baked into the leaves' `StyleSheet` at
module load, where no context reaches. If an override of either does nothing,
check the installed version first.

Unlike the colours, neither is nested under a scheme: a corner and a type
family do not change between light and dark, which is what the web side already
says — `theme.css` declares `--radius-*` and `--font-*` once, and its
`[data-theme='dark']` block redefines only colours.

Overrides are typed as a loose record rather than against the token package's
`ColorScheme`, so an unknown key is ignored rather than rejected. Check your
spelling: a typo is silent.

## The asymmetry to know about

**On native, derived states are pre-computed values, not live blends.**
Overriding `primary` alone does **not** move `primaryHover` or `primaryActive`.
Override them explicitly if they matter:

```tsx
theme={{ light: { primary: '#155E63', primaryHover: '#0F4A4E', primaryActive: '#0B3A3D' } }}
```

On web they follow the base automatically. This is the single most common cause
of "the button is our colour until you press it" on native.

## Two rules for `radii` and `fonts` on native

**`pill` cannot be moved, and passing it does nothing.** The components that use
it are drawing a shape — a Switch capsule, an Avatar circle, a Progress track —
rather than rounding a corner. Wanting rounder cards has never meant wanting a
rectangular switch.

**`fonts` takes ONE registered family name, never a CSS stack.** React Native
resolves a single family and falls back to the system sans for anything it
cannot match, with no error — so `'Spectral, Georgia, serif'` renders as the
default and looks like the override was ignored. Register the font in your own
app (`expo-font`, or the platform project) and name it exactly:
`'Spectral_600SemiBold'`. `heading`, `body` and `mono` are accepted. Since
0.22.0 `body` reaches every text a native leaf renders. Without it the native
leaves fall back to the platform sans, not Inter, because React Native cannot
load a font for you.

## Overrides are partial

Supply only the roles you are changing; everything else falls through to the
defaults. There is no need to restate the full theme, and doing so means every
future token change has to be re-applied by hand.

## Verifying a re-brand

The tests in this package cannot see colour — they assert roles and labels in
jsdom. The workbench at <https://insolvia-ai.github.io/design-system/> renders
both leaves side by side with a scheme toggle, which is where a re-brand is
actually checked: same component, same colour, both platforms, both schemes.
