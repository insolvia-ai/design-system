// NATIVE-leaf tests — see card.native.test.tsx for what the `native` vitest
// project resolves and why these exist alongside the `.web` tests.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { colors } from '@insolvia-ai/tokens';

import { rgb, setPrefersColorScheme } from '../../vitest.native.setup';
import { Badge } from './badge';

describe('Badge (native leaf)', () => {
  it('renders its label', () => {
    render(<Badge intent="danger">Failed</Badge>);

    expect(screen.getByText('Failed')).toBeInTheDocument();
  });

  it('resolves label colour from the ACTIVE scheme, not module load', () => {
    setPrefersColorScheme('dark');

    render(<Badge>Draft</Badge>);

    expect(rgb(getComputedStyle(screen.getByText('Draft')).color)).toEqual(rgb(colors.dark.ink));
  });

  // The web leaf's dot is `size-1.5` at both sizes; this one drew 8px at `md`.
  it('draws a 6px intent dot at every size', () => {
    render(
      <>
        <Badge intent="success" size="sm" testID="sm">
          sm
        </Badge>
        <Badge intent="success" size="md" testID="md">
          md
        </Badge>
      </>,
    );

    for (const id of ['sm', 'md']) {
      const dot = screen.getByTestId(id).firstElementChild as HTMLElement;
      expect(dot).toHaveStyle({ width: '6px', height: '6px' });
    }
  });
});
