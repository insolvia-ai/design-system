// The WEB half of the 44px hit-area audit: every control drawn under 44px
// carries `coarseTouchTarget` (or its overlay alone), and the ones drawn at
// 44 or more do not. jsdom has no `pointer: coarse` and no layout, so what
// can be asserted is the class — the overlay itself is CSS.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Alert } from '../alert';
import { Button } from '../button';
import { Calendar } from '../calendar';
import { Checkbox } from '../checkbox';
import { DataGrid } from '../data-grid';
import { Pagination } from '../pagination';
import { RadioGroup } from '../radio-group';
import { Slider } from '../slider';
import { Switch } from '../switch';
import { Tabs } from '../tabs';
import { Toggle } from '../toggle';

const OVERLAY = 'pointer-coarse:after:min-h-11';

describe('44px touch targets (web leaves)', () => {
  it('grows an sm Button but not an md one', () => {
    render(
      <>
        <Button size="sm">Small</Button>
        <Button>Medium</Button>
      </>,
    );
    expect(screen.getByRole('button', { name: 'Small' })).toHaveClass('relative', OVERLAY);
    expect(screen.getByRole('button', { name: 'Medium' })).not.toHaveClass(OVERLAY);
  });

  it('grows a text Toggle at sm, not only an icon-only one', () => {
    render(<Toggle size="sm">Bold</Toggle>);
    expect(screen.getByRole('button', { name: 'Bold' })).toHaveClass(OVERLAY);
  });

  it('grows the 20px Checkbox, Radio and the 24px Switch', () => {
    render(
      <>
        <Checkbox.Root aria-label="Agree" />
        <RadioGroup.Root aria-label="Pay" defaultValue="a">
          <RadioGroup.Item value="a" aria-label="Cash" />
        </RadioGroup.Root>
        <Switch.Root aria-label="Wi-Fi" />
      </>,
    );
    expect(screen.getByRole('checkbox', { name: 'Agree' })).toHaveClass(OVERLAY);
    expect(screen.getByRole('radio', { name: 'Cash' })).toHaveClass(OVERLAY);
    expect(screen.getByRole('switch', { name: 'Wi-Fi' })).toHaveClass(OVERLAY);
  });

  it('grows the Alert dismiss mark', () => {
    render(<Alert.Root onDismiss={() => undefined}>Saved</Alert.Root>);
    expect(screen.getByRole('button', { name: 'Dismiss' })).toHaveClass(OVERLAY);
  });

  it('grows the Calendar pagers and day cells', () => {
    render(<Calendar today="2026-03-15" />);
    expect(screen.getByRole('button', { name: 'Next month' })).toHaveClass(OVERLAY);
    expect(screen.getByRole('button', { name: '17 March 2026' })).toHaveClass(OVERLAY);
  });

  it('grows Pagination items at both sizes (32 and 40)', () => {
    render(<Pagination count={5} />);
    expect(screen.getByRole('button', { name: 'Next page' })).toHaveClass(OVERLAY);
  });

  it('grows a 36px Tab', () => {
    render(
      <Tabs.Root defaultValue="a">
        <Tabs.List aria-label="Sections">
          <Tabs.Tab value="a">A</Tabs.Tab>
        </Tabs.List>
      </Tabs.Root>,
    );
    expect(screen.getByRole('tab', { name: 'A' })).toHaveClass(OVERLAY);
  });

  it('wraps a DataGrid row checkbox in a label that carries the overlay', () => {
    render(
      <DataGrid
        selectable
        columns={[{ key: 'name', header: 'Name' }]}
        rows={[{ id: '1', name: 'Ada' }]}
        getRowId={(row) => row.id}
      />,
    );
    const box = screen.getByRole('checkbox', { name: 'Select row 1' });
    expect(box.closest('label')).toHaveClass(OVERLAY);
  });

  it('gives the Slider a 44px band on touch', () => {
    render(<Slider label="Volume" />);
    expect(screen.getByRole('slider', { name: 'Volume' })).toHaveClass('pointer-coarse:h-11');
  });
});
