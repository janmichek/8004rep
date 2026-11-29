import { describe, expect, it } from 'vitest';
import { createBlockCache } from './blocks';

describe('createBlockCache', () => {
  it('evicts the least recently used block', () => {
    const cache = createBlockCache(2);
    const first = { number: 1n, timestamp: 1n, hash: '0x1' };
    const second = { number: 2n, timestamp: 2n, hash: '0x2' };
    const third = { number: 3n, timestamp: 3n, hash: '0x3' };

    cache.set(1n, first);
    cache.set(1n, first);
    cache.set(2n, second);
    expect(cache.get(1n)?.timestamp).toBe(1n);
    cache.set(3n, third);

    expect(cache.get(2n)).toBeUndefined();
    expect(cache.get(1n)?.timestamp).toBe(1n);
    expect(cache.get(3n)?.timestamp).toBe(3n);
  });

  it('remembers a missing block', () => {
    const cache = createBlockCache(1);

    cache.set(4n, null);

    expect(cache.get(4n)).toBeNull();
  });
});
