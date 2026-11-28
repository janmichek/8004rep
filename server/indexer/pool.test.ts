import { describe, expect, it } from 'vitest';
import { runBounded } from './pool';

describe('runBounded', () => {
  it('does nothing for an empty list', async () => {
    let calls = 0;

    await runBounded([], 4, async () => {
      calls++;
    });
    expect(calls).toBe(0);
  });

  it('keeps at most `limit` tasks in flight and visits every item', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const seen: number[] = [];

    await runBounded([1, 2, 3, 4, 5], 2, async (item) => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      seen.push(item);
      inFlight--;
    });

    expect(seen.toSorted((left, right) => left - right)).toEqual([1, 2, 3, 4, 5]);
    expect(maxInFlight).toBeLessThanOrEqual(2);
    expect(maxInFlight).toBeGreaterThan(1);
  });
});
