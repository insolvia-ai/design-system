import fs from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { anchoredEnter, colorTransition, modalEnter, pressTransition, scrimEnter } from './motion';

// What this file guards: every web transition moves on the motion TOKENS.
//
// A bare `transition-colors` compiles, applies, and looks fine — on Tailwind's
// own 150ms default curve rather than this package's. Nothing else here can
// see that: jsdom runs no transitions, axe scores none, and tsc reads class
// strings as opaque text. So this reads the source, the way a reviewer would.

const SRC = path.resolve(import.meta.dirname, '..');

/** Every web leaf, props module and shared web style module under src/. */
function webSources(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (
        !entry.name.includes('.test.') &&
        !entry.name.includes('.native.') &&
        (entry.name.endsWith('.web.tsx') ||
          entry.name.endsWith('.props.ts') ||
          (path.basename(dir) === 'lib' && entry.name.endsWith('.ts')))
      )
        out.push(full);
    }
  };
  walk(SRC);
  return out;
}

/** The source with comments removed and `'a ' + 'b'` concatenations joined. */
function code(file: string): string {
  return fs
    .readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
    .replace(/(['"`])\s*\+\s*\1/g, '');
}

/** Every string literal in `source`. */
function literals(source: string): string[] {
  return [...source.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`/g)].map(
    (m) => m[1] ?? m[2] ?? m[3] ?? '',
  );
}

// A raw `duration-150`, `duration-[180ms]`, or one of Tailwind's stock curves,
// under any variant prefix.
const RAW_MOTION = /(?<![\w-])(?:[\w-]+:)*(?:duration-(?:\d|\[)|ease-(?:in|out|linear|\[))/;

// A utility that turns a transition ON. Prefixed forms (`motion-reduce:transition-
// opacity`) narrow one that is already on and are not counted; `transition-none`
// and `transition-discrete` set no timing.
const TRANSITION_ON =
  /(?<![\w:-])transition(?:-colors|-opacity|-transform|-shadow|-\[[^\]\s]*\])?(?![\w-])/;

describe('motion tokens — every web transition', () => {
  const files = webSources();

  it('finds the leaves it is meant to read', () => {
    // A path change that matched nothing would pass every check below.
    expect(files.length).toBeGreaterThan(50);
  });

  it.each(files.map((f) => [path.relative(SRC, f), f]))(
    '%s uses no raw duration or stock curve',
    (_name, file) => {
      const hits = literals(code(file)).filter((l) => RAW_MOTION.test(l));
      expect(hits).toEqual([]);
    },
  );

  it.each(files.map((f) => [path.relative(SRC, f), f]))(
    '%s names a token duration and the standard curve wherever it transitions',
    (_name, file) => {
      const bare = literals(code(file)).filter(
        (l) =>
          TRANSITION_ON.test(l) &&
          !(/\bduration-(?:fast|base)\b/.test(l) && /\bease-standard\b/.test(l)),
      );
      expect(bare).toEqual([]);
    },
  );
});

describe('motion tokens — the guard itself', () => {
  it('catches what it exists to catch', () => {
    expect(RAW_MOTION.test('transition-transform duration-150')).toBe(true);
    expect(RAW_MOTION.test('hover:ease-out')).toBe(true);
    expect(RAW_MOTION.test('ease-in-out')).toBe(true);
    expect(RAW_MOTION.test('duration-[180ms]')).toBe(true);
    expect(RAW_MOTION.test('duration-fast ease-standard')).toBe(false);
    expect(TRANSITION_ON.test('inline-flex transition-colors')).toBe(true);
    expect(TRANSITION_ON.test('transition-[grid-template-rows]')).toBe(true);
    expect(TRANSITION_ON.test('motion-reduce:transition-none')).toBe(false);
    expect(TRANSITION_ON.test('motion-reduce:transition-opacity')).toBe(false);
  });

  it('passes its own shared strings', () => {
    for (const s of [colorTransition, pressTransition, anchoredEnter, modalEnter, scrimEnter]) {
      expect(s).toMatch(/\bduration-(?:fast|base)\b/);
      expect(s).toMatch(/\bease-standard\b/);
      expect(RAW_MOTION.test(s)).toBe(false);
    }
  });

  it('drops movement, not opacity, under reduced motion', () => {
    expect(pressTransition).toContain('motion-reduce:active:scale-100');
    expect(anchoredEnter).toContain('motion-reduce:transition-opacity');
    expect(modalEnter).toContain('motion-reduce:transition-opacity');
  });
});
