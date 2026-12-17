---
name: design-system-craft
description: >-
  Consumer. Where the vendored craft skills (emil-design-eng, animate,
  animate-expo, review-animations, impeccable, design-taste-frontend,
  ui-ux-pro-max) disagree with @insolvia-ai/design-system, this says which side
  wins. Read it whenever one of those skills is in play in a project built on
  these packages — before installing a component or icon library, picking a
  font, radius, easing curve or duration, persisting a generated design
  system, or reaching for Reanimated.
---

# The craft skills, inside this design system

The vendored skills set the bar: motion, spacing, type, states, polish. They are
written for a blank project. Yours is not blank — it is built on a package that
already made some of their decisions, so where they disagree, the order is:

1. **The package's components, tokens and theming seams.**
2. **This skill.**
3. **The craft skills.**

When a component genuinely falls short of the bar, the fix is a change to
`@insolvia-ai/design-system`, not a workaround in your app. That is what the bar is
for.

## Never

- **Install a second component or icon library.** design-taste-frontend says
  to install shadcn, Radix or Phosphor; impeccable's `extract` builds a
  component library; both are for a project without one. Compose from the
  package (`design-system-catalogue`), and if it lacks something, raise it
  upstream.
- **Run `ui-ux-pro-max --persist`.** It writes `design-system/<slug>/MASTER.md`
  as a "source of truth" with its own palette and fonts — a second design
  system. Use its searches for judgement; leave its output unpersisted.
- **Hard-code colours, fonts or radii** a generated palette suggested. Brand
  goes through the semantic roles: CSS custom properties on web,
  `ThemeProvider` on native (`design-system-theming`). Self-hosting a face is
  fine; registering it is a `--font-*` override, not a class on each element.
- **Define `--ease-*` by hand.** The skills' `--ease-out:
  cubic-bezier(0.23, 1, 0.32, 1)` collides with Tailwind's own `ease-out`
  and silently changes every component already using it.

## Decisions the skills would undo

| Skill says | The package does | Why |
| --- | --- | --- |
| Card radii 12–16px; one radius scale | Square corners; `pill` only where the shape is round by nature (Switch, Radio, Avatar, Badge, Slider, Progress, Meter) | Square is the base theme; pill is a shape, not a radius step. A consumer re-rounds through the radius roles, never per element. |
| Custom ease-out curves, 150–400ms by component | `ease-standard`, `duration-fast` (120ms), `duration-base` (200ms) | One motion vocabulary across every leaf. Map the skill's "strong ease-out" to `ease-standard`. |
| Reanimated, Gesture Handler, haptics (animate-expo) | Core `Animated` with `useNativeDriver`, reduce-motion checked | The package takes no dependencies. Those libraries are fine in **your app's own** native code. |
| No coloured side-stripe on alerts (impeccable) | Alert and Toast carry a 4px tone stripe | Warning text is only 3.1:1, so tone cannot rest on text colour alone. |
| Mono font for numbers (design-taste) | `tabular-nums` | Aligned digits without changing the face. |
| No circular spinners (design-taste) | `Spinner` ships | Indeterminate waits with no layout to sketch. Prefer `Skeleton` where there is one. |
| No pure #000 / #fff (design-taste) | `overlay` roles are black and white | A scrim and the text on a photo must not shift with the theme. |
| `transition: all` (design-taste) | Name the properties | `all` animates layout and colour you did not intend. |
| Before/After tables in reviews | Whatever your project's review format is | The table is a presentation choice, not the craft. |

## Pointers that go nowhere

`animate` names `improve-animations`, `find-animation-opportunities` and
`pick-ui-library`, and assumes Base UI's `var(--transform-origin)`. None ship
here, and the package's overlays set their own transform origin. Skip those
steps.
