import { describe, expect, it } from 'vitest';
import { INDEX_MAX_LAG_BLOCKS, cursorIndexed } from './indexPolicy';

describe('cursorIndexed', () => {
  it('accepts an ok cursor with no known lag or lag inside the threshold', () => {
    expect(cursorIndexed('ok', 10, null)).toBe(true);
    expect(cursorIndexed('ok', 10, INDEX_MAX_LAG_BLOCKS)).toBe(true);
  });

  it('rejects a missing cursor, a failed sync, or a lagging head', () => {
    expect(cursorIndexed('idle', null, null)).toBe(false);
    expect(cursorIndexed('error', 10, 0)).toBe(false);
    expect(cursorIndexed('ok', null, 0)).toBe(false);
    expect(cursorIndexed('ok', 10, INDEX_MAX_LAG_BLOCKS + 1)).toBe(false);
  });
});
