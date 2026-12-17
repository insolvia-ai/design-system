// WEB LEAF (internal icon) — inline SVG in `currentColor`.
//
// `currentColor` for stroke and fill, so an icon takes the text colour of the
// control it sits in — and that control's hover, pressed and disabled colours
// — without restating any of them. Always decorative: `aria-hidden` and
// `focusable="false"` (old Edge/IE tabbed into an <svg> otherwise). The name
// belongs on the control, never on the drawing. See icon-paths.ts.

import {
  DEFAULT_ICON_SIZE,
  ICON_PATHS,
  ICON_STROKE,
  ICON_VIEWBOX,
  type IconOwnProps,
} from './icon-paths';

export interface IconProps extends IconOwnProps {
  className?: string | undefined;
}

export function Icon({
  name,
  size = DEFAULT_ICON_SIZE,
  filled = false,
  strokeWidth = ICON_STROKE,
  className,
}: IconProps) {
  return (
    <svg
      viewBox={ICON_VIEWBOX}
      width={size}
      height={size}
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      // `shrink-0` so a flex parent never squeezes the drawing below its size.
      className={className === undefined ? 'shrink-0' : `shrink-0 ${className}`}
    >
      {ICON_PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
