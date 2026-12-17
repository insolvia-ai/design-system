// NATIVE-side theme resolution — the one piece every .native leaf shares. The
// `.native.` infix puts this file on the platform-leaf side of the package's
// fence: Metro and tsconfig.native.json's moduleSuffixes resolve it, no web
// resolver ever can, and eslint.config.js exempts exactly this pattern from the
// renderer ban that fences the SHARED lib modules — so importing react-native
// here is the leaf privilege, not a hole.
//
// Why a hook at all: a StyleSheet.create block runs once at module load, so a
// color baked into it (or into a module-level `colors.light`) can never follow
// the OS scheme — that was the 0.2.1 dark-mode regression. Leaves keep layout
// static in StyleSheet.create and apply colors from this hook at render time.
import { useColorScheme } from 'react-native';

import {
  borderWidths,
  colorAliases,
  colors,
  radii,
  type BorderWidths,
  type ColorScheme,
  type Radii,
} from '@insolvia-ai/tokens';

import { useThemeOverrides, type ThemeDensity, type ThemeOverrides } from './theme';

/** Anything but `'dark'` is light. See `nativeColorsFor`. */
type SchemeName = 'light' | 'dark';

function schemeName(scheme: string | null | undefined): SchemeName {
  return scheme === 'dark' ? 'dark' : 'light';
}

/**
 * The package's own semantic colors for a scheme name, with no overrides
 * applied. **Anything but `'dark'` resolves to light** — and for the same
 * reason the parameter is a plain `string`: React Native's `useColorScheme()`
 * can return `'unspecified'` as well as `null`, and an unknown input must take
 * the safe arm rather than crash or go dark.
 */
export function nativeColorsFor(scheme: string | null | undefined): ColorScheme {
  return colors[schemeName(scheme)];
}

/**
 * The package's colors for a scheme, with a consumer's overrides merged over
 * the top.
 *
 * Exported for testing and for a consumer doing its own resolution outside a
 * React tree; components use `useNativeColors()`.
 */
export function nativeColorsWith(
  scheme: string | null | undefined,
  overrides: ThemeOverrides,
): ColorScheme {
  const name = schemeName(scheme);
  const base = colors[name];
  const patch = overrides[name];

  // Identity when there is nothing to apply, so the overwhelmingly common
  // un-themed case returns the shared frozen token object rather than a fresh
  // one on every render — which would defeat every `React.memo` and
  // dependency-array comparison downstream.
  if (patch === undefined) return base;

  // Unknown keys are ignored rather than rejected: `ThemeOverrides` is
  // deliberately a loose Record (it cannot reference the tokens package's
  // types — see lib/theme.ts), so the cast is where that looseness is paid
  // for, and it is contained to this one line. Spreading a partial patch over
  // a complete base cannot produce a partial result.
  const merged: Record<string, string> = { ...base, ...patch };
  // An alias role (`popover` follows `card`, …) follows an OVERRIDE of its
  // role too, unless the patch names the alias itself — the native half of
  // what `var(--color-card)` does on web. In declaration order, so an alias of
  // an alias sees the value its parent just took.
  for (const [alias, from] of Object.entries(colorAliases)) {
    if (!(alias in patch) && from in patch) merged[alias] = merged[from] as string;
  }
  return merged as unknown as ColorScheme;
}

/**
 * The semantic colors for the ACTIVE scheme, honouring any `ThemeProvider`
 * above this component.
 *
 * The active scheme is the one a `ThemeProvider` forced with `scheme`, and
 * otherwise the OS setting — `prefers-color-scheme` when rendered on web
 * through react-native-web. This is the ONLY place in the package that decides
 * that, which is what makes one prop reach every leaf.
 *
 * This is the seam that makes the native leaves themeable at all. Before it,
 * they read the token defaults directly and a consumer could not change a
 * colour without forking the package, while web consumers had been able to
 * re-theme via CSS custom properties all along.
 */
export function useNativeColors(): ColorScheme {
  const overrides = useThemeOverrides();

  // Called unconditionally, and its result discarded when a scheme is forced.
  // A hook cannot sit behind a branch, and reading it costs nothing: under
  // react-native-web it is a subscription to a MediaQueryList that Appearance
  // holds open for the whole app anyway.
  const osScheme = useColorScheme();

  // `??`, not `||`: the forced scheme is the narrow `'light' | 'dark'`, so
  // there is no empty string to fall through, and an explicit `'light'` under
  // a dark OS must win rather than be treated as absent.
  //
  // The scheme chosen here also selects which half of the overrides applies —
  // `nativeColorsWith` reads `overrides[name]` — so a `dark` patch lands on a
  // forced dark scheme even where the OS is light. That is the whole point:
  // the override and the scheme it belongs to must not come from two different
  // sources.
  return nativeColorsWith(overrides.scheme ?? osScheme, overrides);
}

/**
 * The package's radii with a consumer's overrides merged over the top.
 *
 * Exported for testing and for a consumer doing its own resolution outside a
 * React tree; components use `useNativeRadii()`.
 */
export function nativeRadiiWith(overrides: ThemeOverrides): Radii {
  const patch = overrides.radii;

  // Identity when there is nothing to apply — same reason as `nativeColorsWith`
  // above: the un-themed case must return the shared frozen token object rather
  // than a fresh one per render, or every `React.memo` and dependency array
  // downstream compares unequal forever.
  if (patch === undefined) return radii;

  // `pill` is NOT themeable, and overriding it here would be honoured by
  // nothing anyway — the leaves that draw a capsule or a circle (Switch's
  // track and thumb, Avatar, Badge, RadioGroup's indicator, the Progress,
  // Meter and Slider tracks) read `radii.pill` from the tokens package
  // directly and do not call this hook.
  //
  // That is the token package's own distinction, kept rather than reinvented:
  // a pill is a SHAPE, not a corner. A consumer re-rounding its brand wants
  // its cards and inputs rounded; it does not want its Switch to stop being a
  // capsule. Pinning it here means the documented behaviour and the actual
  // behaviour agree, instead of a `pill` key that is silently inert.
  return { ...radii, ...patch, pill: radii.pill } as Radii;
}

/**
 * The corner radii in scope, honouring any `ThemeProvider` above this
 * component.
 *
 * Radii are NOT scheme-dependent and this hook takes no scheme, matching the
 * web side: `styles/theme.css` declares `--radius-*` once and its
 * `[data-theme='dark']` block redefines only colours.
 *
 * Covers the CORNER steps — `none`, `xs`, `sm`, `md`, `lg`. `pill` comes back
 * unchanged whatever a consumer passes; see `nativeRadiiWith`.
 *
 * A leaf must call this and apply the value in its render-time style array.
 * `StyleSheet.create` runs once at module load, so a `borderRadius` baked in
 * there can never follow a provider — the exact shape of the 0.2.1 dark-mode
 * bug, one property along.
 */
export function useNativeRadii(): Radii {
  return nativeRadiiWith(useThemeOverrides());
}

/**
 * The package's stroke widths with a consumer's overrides merged over the top.
 * Identity when there is nothing to apply, for the same reason as the colours.
 */
export function nativeBorderWidthsWith(overrides: ThemeOverrides): BorderWidths {
  const patch = overrides.borderWidths;
  if (patch === undefined) return borderWidths;
  return { ...borderWidths, ...patch } as BorderWidths;
}

/**
 * The stroke widths in scope. Apply `hairline` in the render-time style array,
 * never in `StyleSheet.create` — same reason as `useNativeRadii()`.
 */
export function useNativeBorderWidths(): BorderWidths {
  return nativeBorderWidthsWith(useThemeOverrides());
}

/** The density in scope: `'compact'` unless a `ThemeProvider` says otherwise. */
export function useNativeDensity(): ThemeDensity {
  return useThemeOverrides().density ?? 'compact';
}
