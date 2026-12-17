import { colors, type ColorSchemeName } from '@insolvia-ai/tokens';
import { describe, expect, it } from 'vitest';

// Contrast floors the token VALUES must clear, measured on the values both
// platforms actually receive: `colors` is what the native leaves read, and
// `theme.css` is rendered from the same `tokens.json` by the same generator
// (`npm run tokens:check` keeps the two in step).
//
// The a11y gate (`npm run test:a11y`) scores contrast too, but only on TEXT —
// axe does not measure WCAG 1.4.11 (non-text contrast), so a control edge at
// 1.5:1 passed it for as long as Input, Select, Checkbox and Radio drew their
// boundary in `line`. That is the failure this file pins: `lineStrong` is the
// control boundary, and it has to clear 3:1 on every surface a control sits on,
// in both schemes. `line` is asserted to stay the quiet one, so nobody "fixes"
// a divider by darkening the role every card edge uses.

/** WCAG 2.x relative luminance of an opaque `#RRGGBB`. */
function luminance(hex: string): number {
  const channel = (offset: number): number => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const SCHEMES: ColorSchemeName[] = ['light', 'dark'];
const SURFACES = ['bg', 'card', 'surfaceAlt'] as const;

describe('lineStrong — control boundaries (WCAG 1.4.11)', () => {
  describe.each(SCHEMES)('%s', (scheme) => {
    it.each(SURFACES)('clears 3:1 on %s', (surface) => {
      const scale = colors[scheme];
      expect(contrast(scale.lineStrong, scale[surface])).toBeGreaterThanOrEqual(3);
    });

    it('is stronger than line on bg, so the two roles stay distinct', () => {
      const scale = colors[scheme];
      expect(contrast(scale.lineStrong, scale.bg)).toBeGreaterThan(contrast(scale.line, scale.bg));
    });
  });
});
