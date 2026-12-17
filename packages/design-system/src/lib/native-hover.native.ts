// NATIVE LEAF (src/lib) — pointer hover for a Pressable.
//
// React Native's Pressable reports `pressed` to its style callback but not
// hover. It does fire `onHoverIn`/`onHoverOut` wherever there is a pointer (a
// mouse on iPad, react-native-web in a browser) and never on a touchscreen, so
// tracking them in state is how a native leaf draws the hover the web leaf
// gets from `hover:`. Spread `hoverProps` on the Pressable — AFTER any caller
// props it must not replace — and read `hovered` in the style.
import * as React from 'react';

export function useNativeHover(): {
  hovered: boolean;
  hoverProps: { onHoverIn: () => void; onHoverOut: () => void };
} {
  const [hovered, setHovered] = React.useState(false);
  const hoverProps = React.useMemo(
    () => ({ onHoverIn: () => setHovered(true), onHoverOut: () => setHovered(false) }),
    [],
  );
  return { hovered, hoverProps };
}
