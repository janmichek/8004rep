import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchFeedbacks, type FeedbackListQuery } from '../../../api';
import { sourceFor } from '../data';
import { loadFeedWindow, type FeedWindow } from '../data/feed';
import { isChainIndexedFresh } from '../data/freshness';
import type { FeedbackEvent } from '../data/types';
import type { Network } from '@shared/schemas';
import { useChainLoad } from './useChainLoad';
import { useNetworksStatus } from './useNetworksStatus';
import type { Scope } from './useScope';

function feedbackQuery(scope: Scope): FeedbackListQuery {
  const params: FeedbackListQuery = { pageSize: 100 };
  const first = scope.chains[0];

  if (first) params.env = first.testnet ? 'testnet' : 'mainnet';

  if (!scope.all && first) params.chain = first.chainId;

  return params;
}

export function scopeIsFresh(scope: Scope, networks: Network[] | undefined): boolean {
  if (!networks || scope.chains.length === 0) return false;

  const count = scope.chains.filter((chain) =>
    isChainIndexedFresh(networks.find((network) => network.chainId === chain.chainId))
  ).length;

  return scope.all ? count > 0 : count === scope.chains.length;
}

/**
 * Newest feedback in the scope. A fresh index is read from the API; anything
 * else falls back to the subgraph or RPC. `load(true)` extends a live window.
 */
export function useFeedRows(
  scope: Scope,
  window: { minRows: number; maxSteps?: number },
  { useIndex = true, enabled = true }: { useIndex?: boolean; enabled?: boolean } = {}
) {
  const status = useNetworksStatus();
  const scopeFresh = scopeIsFresh(scope, status.data);
  const fresh = useIndex && scopeFresh;
  const indexed = useQuery({
    queryKey: ['feedbacks', 'indexed', scope.key],
    enabled: enabled && status.isFetched && fresh,
    queryFn: async () => {
      try {
        return await fetchFeedbacks(feedbackQuery(scope));
      } catch {
        return null;
      }
    },
  });
  const liveEnabled =
    enabled && status.isFetched && (useIndex ? !indexed.isFetching && indexed.data == null : true);
  const chainLoad = useChainLoad<FeedWindow>(
    scope,
    async (chain, previous) => {
      const { source } = await sourceFor(chain);

      const options: { minRows: number; maxSteps?: number; from?: FeedWindow } = {
        minRows: window.minRows,
      };

      if (window.maxSteps !== undefined) options.maxSteps = window.maxSteps;

      if (previous) options.from = previous;

      return loadFeedWindow(source, {}, options);
    },
    liveEnabled,
    'feed'
  );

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

  if (indexed.data) {
    return {
      ...chainLoad,
      rows: indexed.data.items,
      hasMore: indexed.data.hasMore,
      since: undefined,
      loaded: true,
      loading: false,
      error: undefined,
      failed: [],
      load: async () => {
        await indexed.refetch();
      },
    };
  }

  if (fresh && (indexed.isFetching || !status.isFetched)) {
    return {
      ...chainLoad,
      rows: [],
      hasMore: false,
      since: undefined,
      loaded: false,
      loading: true,
      error: undefined,
      failed: [],
    };
  }

  return { ...chainLoad, rows, hasMore, since };
}
