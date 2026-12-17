import { Platform, type ViewStyle } from 'react-native';

/**
 * How a native leaf hugs its content, as its `inline-flex` web twin does.
 *
 * `alignSelf: 'flex-start'` hugs in a column but also overrides a ROW parent's
 * `alignItems: 'center'`, top-aligning the leaf beside its siblings. Under
 * react-native-web, `width: 'fit-content'` hugs in a column, leaves a row's
 * `alignItems` alone, and caps at the parent's width so a wrapping label still
 * breaks. React Native's style types have no `fit-content` (hence the cast), so
 * a device keeps `alignSelf`; a row there that wants its children centred
 * passes `alignSelf: 'center'` in `style`.
 */
export const hugContent = (
  Platform.OS === 'web' ? { width: 'fit-content' } : { alignSelf: 'flex-start' }
) as ViewStyle;
