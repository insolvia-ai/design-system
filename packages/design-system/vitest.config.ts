import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { configDefaults, defineConfig } from 'vitest/config';

// Two projects because the package IS two render targets, and each project's
// resolver mirrors the consumer bundler it stands in for:
//
//   web    — Vite's web-first leaf resolution, exactly as a web consumer builds:
//            an extensionless './button' lands on button.web.tsx.
//   native — Metro's view of the same imports: native-first extensions, plus
//            `react-native` aliased to react-native-web. That alias is not a
//            test convenience — it is the production pair a React Native consumer ships on
//            web (react-native-web renders the .native leaves there), so the
//            native tests assert on the very DOM users of the web build get.
//
// The extension lists play the role tsconfig's `moduleSuffixes` plays for tsc;
// see tsconfig.json / tsconfig.native.json / tsconfig.native.test.json for the
// typecheck side of the same split.

const webExtensions = ['.web.tsx', '.web.ts', '.mjs', '.js', '.ts', '.jsx', '.tsx', '.json'];
const nativeExtensions = [
  '.native.tsx',
  '.native.ts',
  // For DEPENDENCIES, not this package (it has no `.web.js`): react-native-svg
  // ships `ReactNativeSVG.web.js` beside its native entry, and a React Native
  // consumer's bundler takes the `.web` file when it targets a browser. That
  // is the pair this project stands in for, so it resolves the same way.
  '.web.js',
  '.mjs',
  '.js',
  '.ts',
  '.jsx',
  '.tsx',
  '.json',
];

// react-native-svg's BROWSER entry, which is what a React Native consumer's
// bundler picks when it targets the web. Named by path because the package's
// `main` is a CommonJS build of the NATIVE entry — resolved by name, Node would
// `require` it, and it in turn `require`s the real react-native (Flow source,
// a SyntaxError) instead of the react-native-web alias. From this entry on,
// every import is relative and goes through Vite, so `.web.js` above and the
// react-native alias both apply.
const svgWebEntry = join(
  dirname(createRequire(import.meta.url).resolve('react-native-svg/package.json')),
  'lib/module/ReactNativeSVG.web.js',
);

// `globals` is not for the tests (they import from 'vitest' explicitly) — it
// is what lets Testing Library register its afterEach auto-cleanup; without it
// every render leaks into the next test's DOM. Same reasoning in both projects.
export default defineConfig({
  test: {
    projects: [
      {
        resolve: {
          extensions: webExtensions,
        },
        test: {
          name: 'web',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./vitest.setup.ts'],
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: [...configDefaults.exclude, 'src/**/*.native.test.{ts,tsx}'],
        },
      },
      {
        resolve: {
          extensions: nativeExtensions,
          alias: [
            { find: /^react-native-svg$/, replacement: svgWebEntry },
            { find: 'react-native', replacement: 'react-native-web' },
          ],
        },
        test: {
          name: 'native',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['./vitest.native.setup.ts'],
          include: ['src/**/*.native.test.{ts,tsx}'],
        },
      },
    ],
  },
});
