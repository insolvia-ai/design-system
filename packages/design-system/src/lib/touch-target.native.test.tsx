// The NATIVE half of the 44dp hit-area audit. react-native-web drops `hitSlop`
// on the floor — it has no DOM equivalent — so nothing rendered can show the
// expansion. Instead Pressable is wrapped to record the `hitSlop` each leaf
// hands it, and the test checks the arithmetic the leaf's comment claims:
// drawn size + slop on both sides >= 44.
import { render } from '@testing-library/react';
import * as React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Alert } from '../alert';
import { Button } from '../button';
import { Calendar } from '../calendar';
import { Checkbox } from '../checkbox';
import { Pagination } from '../pagination';
import { RadioGroup } from '../radio-group';
import { Switch } from '../switch';
import { Toggle } from '../toggle';

type Slop = number | { top?: number; bottom?: number; left?: number; right?: number } | undefined;

const seen = vi.hoisted(() => [] as Array<{ name: string | undefined; hitSlop: Slop }>);

vi.mock('react-native', async (importOriginal) => {
  const rn = await importOriginal<typeof import('react-native')>();
  const Pressable = React.forwardRef<unknown, React.ComponentProps<typeof rn.Pressable>>(
    (props, ref) => {
      const named = props as { accessibilityLabel?: string; 'aria-label'?: string };
      seen.push({
        name: named.accessibilityLabel ?? named['aria-label'],
        hitSlop: props.hitSlop as Slop,
      });
      return React.createElement(rn.Pressable, { ...props, ref } as never);
    },
  );
  return { ...rn, Pressable };
});

/** The vertical slop a Pressable was given, whichever spelling it used. */
function vertical(slop: Slop): number {
  if (typeof slop === 'number') return slop;
  return Math.min(slop?.top ?? 0, slop?.bottom ?? 0);
}

function slopFor(name: string): Slop {
  const hit = [...seen].reverse().find((entry) => entry.name === name);
  if (!hit) throw new Error(`no Pressable named "${name}" rendered`);
  return hit.hitSlop;
}

describe('44dp touch targets (native leaves)', () => {
  it.each([
    ['Checkbox (20dp box)', 20, () => <Checkbox.Root aria-label="Agree" />, 'Agree'],
    ['Switch (24dp track)', 24, () => <Switch.Root aria-label="Wi-Fi" />, 'Wi-Fi'],
    ['Button sm (32dp)', 32, () => <Button size="sm">Save</Button>, undefined],
    [
      'Toggle sm (32dp)',
      32,
      () => (
        <Toggle size="sm" label="Bold" iconOnly>
          B
        </Toggle>
      ),
      'Bold',
    ],
    [
      'Alert dismiss (14dp mark)',
      14,
      () => <Alert.Root onDismiss={() => undefined}>Saved</Alert.Root>,
      'Dismiss',
    ],
    ['Calendar pager (32dp)', 32, () => <Calendar />, 'Next month'],
    ['Pagination md (40dp)', 40, () => <Pagination count={5} />, 'Next page'],
  ] as const)('%s reaches 44 through hitSlop', (_name, drawn, ui, label) => {
    seen.length = 0;
    render(ui());
    const slop = label === undefined ? seen[seen.length - 1]?.hitSlop : slopFor(label);
    expect(drawn + 2 * vertical(slop)).toBeGreaterThanOrEqual(44);
  });

  it('a Radio item (20dp) reaches 44', () => {
    seen.length = 0;
    render(
      <RadioGroup.Root defaultValue="a">
        <RadioGroup.Item value="a" />
      </RadioGroup.Root>,
    );
    expect(20 + 2 * vertical(seen[seen.length - 1]?.hitSlop)).toBeGreaterThanOrEqual(44);
  });
});
