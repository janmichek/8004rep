import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CHAINS } from '../chains';
import { useChainLoad } from './useChainLoad';

const [fastChain, slowChain] = CHAINS;
const scope = { all: true, chains: [fastChain!, slowChain!], key: 'test-scope' };

function deferred<T>() {
  let resolve: ((value: T) => void) | undefined;
  const promise = new Promise<T>((settle) => {
    resolve = settle;
  });

  return { promise, resolve: (value: T) => resolve?.(value) };
}

describe('useChainLoad', () => {
  it('publishes the first chain before the slow one answers', async () => {
    const first = deferred<number>();
    const second = deferred<number>();
    const { result } = renderHook(() =>
      useChainLoad(scope, (chain) =>
        chain.chainId === fastChain!.chainId ? first.promise : second.promise
      )
    );

    await waitFor(() => expect(result.current.loading).toBe(true));
    first.resolve(1);
    await waitFor(() => expect(result.current.values[fastChain!.chainId]).toBe(1));
    expect(result.current.loaded).toBe(true);
    expect(result.current.loading).toBe(true);

    second.resolve(2);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.values[slowChain!.chainId]).toBe(2);
  });

  it('keeps good chains when one fails', async () => {
    const { result } = renderHook(() =>
      useChainLoad(scope, async (chain) => {
        if (chain.chainId === fastChain!.chainId) throw new Error('RPC down');

        return 2;
      })
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.values[slowChain!.chainId]).toBe(2);
    expect(result.current.failed).toEqual([{ chain: fastChain, message: 'RPC down' }]);
    expect(result.current.error).toBeUndefined();
  });

  it('surfaces an error only when every chain failed', async () => {
    const { result } = renderHook(() =>
      useChainLoad({ ...scope, key: 'all-failed' }, async () => {
        throw new Error('RPC down');
      })
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(`${fastChain!.name}: RPC down`);
    expect(result.current.failed).toHaveLength(2);
  });

  it('starts a bounded number of chains at once', async () => {
    let active = 0;
    let peak = 0;
    const chains = CHAINS.slice(0, 12);
    const { result } = renderHook(() =>
      useChainLoad({ all: true, chains, key: 'bounded' }, async (chain) => {
        active++;
        peak = Math.max(peak, active);
        await new Promise((resolve) => setTimeout(resolve, 5));
        active--;

        return chain.chainId;
      })
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(peak).toBe(8);
    expect(Object.keys(result.current.values)).toHaveLength(12);
  });

  it('extends from the previous value of each chain', async () => {
    const seen: (number | undefined)[] = [];
    const { result } = renderHook(() =>
      useChainLoad<number>(scope, async (_chain, previous) => {
        seen.push(previous);

        return previous === undefined ? 1 : previous + 1;
      })
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await result.current.load(true);
    });
    expect(seen).toEqual([undefined, undefined, 1, 1]);
    expect(result.current.values[fastChain!.chainId]).toBe(2);
    expect(result.current.values[slowChain!.chainId]).toBe(2);
  });

  it('does not publish another namespace from the chain cache', async () => {
    const shared = { all: true, chains: [fastChain!], key: 'namespace-shared' };
    const owners = renderHook(() =>
      useChainLoad(shared, async () => ['owner-row'], true, 'owners')
    );

    await waitFor(() => expect(owners.result.current.loading).toBe(false));
    expect(owners.result.current.values[fastChain!.chainId]).toEqual(['owner-row']);

    const pending = deferred<{ items: number[] }>();
    const feed = renderHook(() => useChainLoad(shared, () => pending.promise, true, 'feed'));

    await waitFor(() => expect(feed.result.current.loading).toBe(true));
    expect(feed.result.current.values[fastChain!.chainId]).toBeUndefined();

    pending.resolve({ items: [1] });
    await waitFor(() => expect(feed.result.current.loading).toBe(false));
    expect(feed.result.current.values[fastChain!.chainId]).toEqual({ items: [1] });
  });
});
