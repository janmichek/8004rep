import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchFeedbacks } from '../../../api';
import { isChainIndexedFresh } from '../data/freshness';
import { useNetworksStatus } from './useNetworksStatus';
import { loadFeedWindow, type FeedWindow } from '../data/feed';
import { sourceFor } from '../data';
import type { FeedbackEvent } from '../data/types';
import { errorMessage } from '../format';
import { chainById } from '../chains';
import { useNetworkEnv } from '../useNetworkEnv';
import { useChainLoad, type ChainFailure } from './useChainLoad';
import type { Scope } from './useScope';

/** The API caps a feedback page at 250 rows. */
const MAX_PAGE_SIZE = 250;

function idleScope(scope: Scope): Scope {
  return { ...scope, chains: [], key: `${scope.key}:indexed` };
}

/**
 * The newest feedback of the scope. A fresh index is one request; a chain that
 * is still backfilling is read live from its subgraph or RPC.
 */
export function useFeedRows(scope: Scope, window: { minRows: number; maxSteps?: number }) {
  const [env] = useNetworkEnv();
  const pageSize = Math.min(Math.max(window.minRows, 1), MAX_PAGE_SIZE);
  const chain = scope.all ? undefined : scope.chains[0]?.chainId;
  const networks = useNetworksStatus();
  const inScope = (networks.data ?? []).filter((item) =>
    scope.chains.some((entry) => entry.chainId === item.chainId)
  );
  const knownStale = networks.isSuccess && !inScope.some((item) => isChainIndexedFresh(item));
  const live = useChainLoad<FeedWindow>(
    knownStale ? scope : idleScope(scope),
    async (chainInfo, previous) => {
      const { source } = await sourceFor(chainInfo);
      const options: { minRows: number; maxSteps?: number; from?: FeedWindow } = {
        minRows: window.minRows,
      };

      if (window.maxSteps !== undefined) options.maxSteps = window.maxSteps;

      if (previous) options.from = previous;

      return loadFeedWindow(source, {}, options);
    }
  );
  const query = useInfiniteQuery({
    queryKey: ['feedbacks', env, scope.key, pageSize],
    initialPageParam: 0,
    enabled: networks.isFetched && !knownStale,
    queryFn: ({ pageParam }) => {
      const params: {
        env: typeof env;
        page: number;
        pageSize: number;
        chain?: number;
      } = { env, page: pageParam, pageSize };

      if (chain !== undefined) params.chain = chain;

      return fetchFeedbacks(params);
    },
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length : undefined),
  });
  const apiRows = useMemo<FeedbackEvent[]>(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  );
  const liveRows = useMemo<FeedbackEvent[]>(
    () =>
      Object.entries(live.values).flatMap(([id, feed]) =>
        feed.items.map((row) => ({ ...row, chainId: row.chainId ?? Number(id) }))
      ),
    [live.values]
  );
  const usingLive = knownStale;

  async function load(extend = false) {
    if (!usingLive) {
      if (extend) {
        if (query.hasNextPage && !query.isFetchingNextPage) await query.fetchNextPage();

        return;
      }

      await query.refetch();

      return;
    }

    await live.load(extend);
  }

  const failed: ChainFailure[] = usingLive ? live.failed : [];
  const rows = usingLive ? liveRows : apiRows;
  const known = chain === undefined ? undefined : chainById(chain);

  return {
    rows,
    hasMore: usingLive ? Object.values(live.values).some((feed) => feed.cursor) : query.hasNextPage,
    since: usingLive
      ? known
        ? live.values[known.chainId]?.since
        : undefined
      : rows.at(-1)?.createdAt,
    loaded: usingLive ? live.loaded : query.isSuccess,
    failed,
    error: usingLive ? live.error : query.error ? errorMessage(query.error) : undefined,
    loading: !networks.isFetched || (usingLive ? live.loading : query.isFetching),
    load,
    coverage:
      networks.isSuccess && scope.all
        ? {
            indexed: inScope.filter((item) => isChainIndexedFresh(item)).length,
            total: scope.chains.length,
          }
        : undefined,
  };
}
