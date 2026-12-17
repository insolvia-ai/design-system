import { describe, expect, it } from 'vitest';

import { CREATE_KEY, stepKey, visibleEntries, type SearchPickerEntry } from './search-picker.props';

const entries: SearchPickerEntry[] = [
  { kind: 'item', key: 'a', text: 'Alpha' },
  { kind: 'item', key: 'b', text: 'Beta' },
  { kind: 'create', key: CREATE_KEY, onCreate: () => {}, showWhen: 'no-match' },
];

describe('search-picker model', () => {
  it('filters case-insensitively and shows a no-match Create only when nothing matches', () => {
    expect(visibleEntries(entries, 'ALP').map((e) => e.key)).toEqual(['a']);
    expect(visibleEntries(entries, 'zz').map((e) => e.key)).toEqual([CREATE_KEY]);
  });

  it('steps with wrap', () => {
    expect(stepKey(['a', 'b'], 'b', 1)).toBe('a');
    expect(stepKey(['a', 'b'], 'a', -1)).toBe('b');
    expect(stepKey([], null, 1)).toBeNull();
  });
});
