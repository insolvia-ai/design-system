// The WEB half of the no-zoom audit: every element a reader types into carries
// `touchInputText`, so iOS Safari has nothing under 16px to zoom into. jsdom
// has no `pointer: coarse`, so what can be asserted is the class.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Combobox } from '../combobox';
import { DateInput } from '../date-input';
import { Field } from '../field';
import { Input } from '../input';
import { NumberInput } from '../number-input';
import { PasswordInput } from '../password-input';
import { Textarea } from '../textarea';

import { touchInputText } from './styles';

// PasswordInput draws its box on a wrapper and its <input> inherits the size
// (preflight's `font: inherit`), so the class may sit one level up.
function sized(field: HTMLElement): HTMLElement {
  return touchInputText.split(' ').every((c) => field.classList.contains(c))
    ? field
    : (field.parentElement ?? field);
}

describe('16px text fields on touch (web leaves)', () => {
  it.each([
    ['Input', <Input key="i" aria-label="Field" />],
    ['PasswordInput', <PasswordInput key="p" aria-label="Field" />],
    ['Textarea', <Textarea key="t" aria-label="Field" />],
    ['Combobox', <Combobox key="c" aria-label="Field" options={[{ value: 'a', label: 'A' }]} />],
    ['DateInput', <DateInput key="d" aria-label="Field" />],
    ['NumberInput', <NumberInput key="n" aria-label="Field" />],
  ])('%s', (_name, element) => {
    render(element);
    expect(sized(screen.getByLabelText('Field'))).toHaveClass(touchInputText);
  });

  it('Field.Control', () => {
    render(
      <Field.Root>
        <Field.Label>Field</Field.Label>
        <Field.Control render={<input />} />
      </Field.Root>,
    );
    expect(screen.getByLabelText('Field')).toHaveClass(touchInputText);
  });
});
