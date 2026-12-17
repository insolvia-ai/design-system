import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Icon } from './icon';
import { ICON_PATHS } from './icon-paths';

describe('Icon (web leaf)', () => {
  it('draws the shared paths in currentColor, hidden from assistive tech', () => {
    const { container } = render(<Icon name="close" size={14} />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg).toHaveAttribute('fill', 'none');
    expect(svg).toHaveAttribute('width', '14');
    const paths = Array.from(container.querySelectorAll('path'));
    expect(paths.map((p) => p.getAttribute('d'))).toEqual([...ICON_PATHS.close]);
  });

  it('fills instead of stroking when asked', () => {
    const { container } = render(<Icon name="star" filled />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('fill', 'currentColor');
    expect(svg).toHaveAttribute('stroke', 'none');
  });
});
