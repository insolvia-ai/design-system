// NATIVE-leaf tests for the internal icon set. The point is the RENDERER:
// react-native-svg resolves from the consumer, and under react-native-web it
// must emit real <svg>/<path> DOM rather than throwing on a native component.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Icon } from './icon';
import { ICON_PATHS } from './icon-paths';

describe('Icon (native leaf)', () => {
  it('draws the shared paths as SVG, in the colour it is given', () => {
    const { container } = render(<Icon name="chevrons-left" color="#123456" size={20} />);

    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('width', '20');
    const paths = Array.from(container.querySelectorAll('path'));
    expect(paths.map((p) => p.getAttribute('d'))).toEqual([...ICON_PATHS['chevrons-left']]);
    expect(paths[0]).toHaveAttribute('stroke', '#123456');
    expect(paths[0]).toHaveAttribute('fill', 'none');
  });

  it('fills instead of stroking when asked', () => {
    const { container } = render(<Icon name="star" color="#123456" filled />);

    const path = container.querySelector('path');
    expect(path).toHaveAttribute('fill', '#123456');
    expect(path).toHaveAttribute('stroke', 'none');
  });

  it('stays out of the accessibility tree', () => {
    const { container } = render(<Icon name="close" color="#000" />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  // react-native-svg's browser entry renders a plain DOM <svg> and forwards
  // every prop to it, so React Native's iOS/Android hiding props reached the
  // DOM — React logged "does not recognize the `accessibilityElementsHidden`
  // prop" and wrote `importantForAccessibility` out as an attribute.
  // react-native-web strips them from a View; nothing strips them from an Svg.
  it('passes no React Native-only props to the DOM <svg>', () => {
    const { container } = render(<Icon name="close" color="#000" />);

    const names = container
      .querySelector('svg')!
      .getAttributeNames()
      .map((n) => n.toLowerCase());
    expect(names).not.toContain('importantforaccessibility');
    expect(names).not.toContain('accessibilityelementshidden');
  });
});
