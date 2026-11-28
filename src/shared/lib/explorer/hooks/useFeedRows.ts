import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchFeedbacks } from '../../../api';
import type { FeedbackEvent } from '../data/types';
import { errorMessage } from '../format';
import { useNetworkEnv } from '../useNetworkEnv';
import type { ChainFailure } from './useChainLoad';
import type { Scope } from './useScope';

/** The API caps a feedback page at 250 rows. */
const MAX_PAGE_SIZE = 250;

/**
 * The newest feedback of the scope, read from the index. Pages are cached by
 * React Query, so returning to the same list reuses the rows.
 */
export function useFeedRows(scope: Scope, window: { minRows: number; maxSteps?: number }) {
  const [env] = useNetworkEnv();
  const pageSize = Math.min(Math.max(window.minRows, 1), MAX_PAGE_SIZE);
  const chain = scope.all ? undefined : scope.chains[0]?.chainId;
  const query = useInfiniteQuery({
    queryKey: ['feedbacks', env, scope.key, pageSize],
    initialPageParam: 0,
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

  const rows = useMemo<FeedbackEvent[]>(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data]
  );
  const failed: ChainFailure[] = [];

  async function load(extend = false) {
    if (extend) {
      if (query.hasNextPage && !query.isFetchingNextPage) await query.fetchNextPage();

      return;
    }

    await query.refetch();
  }

  return {
    rows,
    hasMore: query.hasNextPage,
    since: rows.at(-1)?.createdAt,
    loaded: query.isSuccess,
    failed,
    error: query.error ? errorMessage(query.error) : undefined,
    loading: query.isFetching,
    load,
  };
}
