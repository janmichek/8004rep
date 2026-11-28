import { useMemo } from 'react';
import { sourceFor } from '../data';
import { loadFeedWindow, type FeedWindow } from '../data/feed';
import type { FeedbackEvent } from '../data/types';
import { useChainLoad } from './useChainLoad';
import type { Scope } from './useScope';

/**
 * The newest feedback of every chain in the scope, read live from the subgraph
 * or RPC. `load(true)` extends each chain's own window.
 */
export function useFeedRows(scope: Scope, window: { minRows: number; maxSteps?: number }) {
  const chainLoad = useChainLoad<FeedWindow>(scope, async (chain, previous) => {
    const { source } = await sourceFor(chain);
    const options: { minRows: number; maxSteps?: number; from?: FeedWindow } = {
      minRows: window.minRows,
    };

    if (window.maxSteps !== undefined) options.maxSteps = window.maxSteps;

    if (previous) options.from = previous;

    return loadFeedWindow(source, {}, options);
  });

  const rows = useMemo<FeedbackEvent[]>(
    () =>
      Object.entries(chainLoad.values).flatMap(([id, feed]) =>
        feed.items.map((row) => ({ ...row, chainId: row.chainId ?? Number(id) }))
      ),
    [chainLoad.values]
  );
  const hasMore = useMemo(
    () => Object.values(chainLoad.values).some((feed) => feed.cursor),
    [chainLoad.values]
  );
  const known = scope.all ? undefined : scope.chains[0];
  const since = known ? chainLoad.values[known.chainId]?.since : undefined;

  return { ...chainLoad, rows, hasMore, since };
}
