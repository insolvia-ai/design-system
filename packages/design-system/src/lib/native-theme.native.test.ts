// Direct unit tests for the scheme resolver the native leaves share. The
// rendered proof (a dark scheme changing actual pixels) lives in
// button.native.test.tsx / field.native.test.tsx; these pin the resolution
// rule itself — in particular that every unknown input takes the light arm,
// anything but 'dark' resolves to light.
import { describe, expect, it } from 'vitest';

import { colors } from '@insolvia-ai/tokens';

import { nativeBorderWidthsWith, nativeColorsFor, nativeColorsWith } from './native-theme';

describe('nativeColorsFor', () => {
  it("resolves 'dark' to the dark scheme", () => {
    expect(nativeColorsFor('dark')).toBe(colors.dark);
  });

  it("resolves 'light' to the light scheme", () => {
    expect(nativeColorsFor('light')).toBe(colors.light);
  });

  it('resolves anything else to light — the safe arm', () => {
    expect(nativeColorsFor(null)).toBe(colors.light);
    expect(nativeColorsFor(undefined)).toBe(colors.light);
    expect(nativeColorsFor('unspecified')).toBe(colors.light);
    expect(nativeColorsFor('no-preference')).toBe(colors.light);
  });
});

describe('nativeColorsWith alias roles', () => {
  it('carries an override of popover onto tooltip, as var(--color-popover) does on web', () => {
    const merged = nativeColorsWith('dark', { dark: { popover: '#123456' } });
    expect(merged.tooltip).toBe('#123456');
    expect(merged.tooltipText).toBe(colors.dark.tooltipText);
  });

  it('lets a named alias win over the role it follows', () => {
    const merged = nativeColorsWith('dark', { dark: { popover: '#123456', tooltip: '#212122' } });
    expect(merged.tooltip).toBe('#212122');
  });
});

describe('nativeBorderWidthsWith', () => {
  it('defaults the hairline to 0.5 and takes an override', () => {
    expect(nativeBorderWidthsWith({}).hairline).toBe(0.5);
    expect(nativeBorderWidthsWith({ borderWidths: { hairline: 1 } }).hairline).toBe(1);
  });
});
