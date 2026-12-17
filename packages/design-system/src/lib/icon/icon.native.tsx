// NATIVE LEAF (internal icon) — the same paths through react-native-svg.
//
// react-native-svg is NOT a dependency of this package, for the reason
// react-native is not (package.json `//`): GitHub Packages would make every
// web consumer install it. It resolves from the React Native consumer's own
// dependencies, like react-native itself — the setup skill tells them to add
// it. It renders through react-native-web too, so this leaf works in a
// browser.
//
// React Native has no `currentColor`, so the colour is passed in, exactly as
// `date-input-icon.native.tsx` takes it. Always decorative: hidden from the
// accessibility tree on both native platforms and, through react-native-web,
// in the DOM. The name belongs on the control. See icon-paths.ts.
import { Platform, type ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  DEFAULT_ICON_SIZE,
  ICON_PATHS,
  ICON_STROKE,
  ICON_VIEWBOX,
  type IconOwnProps,
} from './icon-paths';

// iOS and Android hide through these; a browser hides through `aria-hidden`.
// react-native-web strips them from a View, but react-native-svg's browser
// entry renders a plain DOM <svg> and forwards every prop to it, so on the web
// they reach the DOM and React logs "does not recognize the prop".
// `Platform.OS` is fixed per bundle, so this is decided once, at load.
const nativeHidden =
  Platform.OS === 'web'
    ? {}
    : ({
        accessibilityElementsHidden: true,
        importantForAccessibility: 'no-hide-descendants',
      } as const);

export interface IconProps extends IconOwnProps {
  color: ColorValue;
}

export function Icon({
  name,
  size = DEFAULT_ICON_SIZE,
  filled = false,
  strokeWidth = ICON_STROKE,
  color,
}: IconProps) {
  return (
    <Svg
      viewBox={ICON_VIEWBOX}
      width={size}
      height={size}
      {...nativeHidden}
      aria-hidden
      testID={`icon-${name}`}
    >
      {ICON_PATHS[name].map((d) => (
        <Path
          key={d}
          d={d}
          fill={filled ? color : 'none'}
          stroke={filled ? 'none' : color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
