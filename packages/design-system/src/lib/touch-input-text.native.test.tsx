// The NATIVE half of the no-zoom audit. A native leaf reaches a browser only
// through react-native-web, so a touch screen is a `pointer: coarse` media
// query answering true; the field's computed size must then be 16px, and its
// designed size (13px compact, 14px comfortable; PinInput's hidden input 14px)
// otherwise.
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Combobox } from '../combobox';
import { DateInput } from '../date-input';
import { Input } from '../input';
import { NumberInput } from '../number-input';
import { PasswordInput } from '../password-input';
import { PinInput } from '../pin-input';
import { Textarea } from '../textarea';

const fields = [
  ['Input', () => <Input aria-label="Field" />],
  ['PasswordInput', () => <PasswordInput aria-label="Field" />],
  ['Textarea', () => <Textarea aria-label="Field" />],
  ['Combobox', () => <Combobox aria-label="Field" options={[{ value: 'a', label: 'A' }]} />],
  ['DateInput', () => <DateInput aria-label="Field" />],
  ['NumberInput', () => <NumberInput aria-label="Field" />],
  ['PinInput', () => <PinInput label="Field" />],
] as const;

function coarse(matches: boolean) {
  const original = window.matchMedia;
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) =>
    query === '(pointer: coarse)' ? ({ matches } as MediaQueryList) : original(query),
  );
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('16px text fields on touch (native leaves on web)', () => {
  it.each(fields)('%s is 16px on a touch screen', (_name, field) => {
    coarse(true);
    render(field());
    expect(getComputedStyle(screen.getByLabelText('Field')).fontSize).toBe('16px');
  });

  it.each(fields)('%s keeps its designed size under a mouse', (_name, field) => {
    coarse(false);
    render(field());
    expect(parseFloat(getComputedStyle(screen.getByLabelText('Field')).fontSize)).toBeLessThan(16);
  });
});
