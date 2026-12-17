// What `expo/types/react-native-web.d.ts` adds to React Native's types in every
// Expo app: `hovered` becomes REQUIRED on Pressable's callback state. Our own
// react-native devDependency does not carry it, so a leaf that hands a caller's
// `style` function `{ pressed }` alone typechecks here and fails in the app —
// 0.24.0 nearly shipped exactly that. `tsconfig.native.expo.json` typechecks
// the native leaves again under this augmentation.
import 'react-native';

declare module 'react-native' {
  interface PressableStateCallbackType {
    readonly pressed: boolean;
    readonly hovered: boolean;
  }
}
