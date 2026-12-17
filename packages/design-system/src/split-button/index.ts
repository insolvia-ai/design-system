// The bundler resolves `./split-button` to the .web or .native leaf by
// extension; types come from that leaf plus the platform-agnostic props module.
export { SplitButton } from './split-button';
export type {
  SplitButtonActionProps,
  SplitButtonMenuProps,
  SplitButtonRootProps,
} from './split-button';
export type {
  SplitButtonActionOwnProps,
  SplitButtonIntent,
  SplitButtonMenuOwnProps,
  SplitButtonRootOwnProps,
} from './split-button.props';
