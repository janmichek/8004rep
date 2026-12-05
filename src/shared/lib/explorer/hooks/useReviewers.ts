import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo } from 'react';
import { fetchReviewers, type ReviewerListQuery } from '../../../api';
import { errorMessage } from '../format';
import { reviewerDirectory } from '../data/directory';
import type { ReviewerSummary } from '../data/reviewerProfile';
import { scopeIsFresh, useFeedRows } from './useFeedRows';
import { useNetworksStatus } from './useNetworksStatus';
import type { Scope } from './useScope';

function clampedPage(page: number): number {
  if (!Number.isFinite(page)) return 0;

  return Math.min(10_000, Math.max(0, Math.trunc(page)));
}

function reviewerQuery(scope: Scope, page: number, pageSize: number): ReviewerListQuery {
  const params: ReviewerListQuery = { page: clampedPage(page), pageSize };
  const first = scope.chains[0];

  if (first) params.env = first.testnet ? 'testnet' : 'mainnet';

  if (!scope.all && first) params.chain = first.chainId;

  return params;
}

export type ReviewerDirectory = {
  items: ReviewerSummary[];
  /** Known reviewer total; absent on the live fallback. */
  total?: number | undefined;
  /** Feedback rows in scope. */
  reviews: number;
  hasMore: boolean;
  loaded: boolean;
  loading: boolean;
  error: string | undefined;
  failed: ReturnType<typeof useFeedRows>['failed'];
  load: (extend?: boolean) => Promise<void>;
};

function pageOf(reviewers: ReviewerSummary[], page: number, pageSize: number): ReviewerSummary[] {
  const start = page * pageSize;

  return reviewers.slice(start, start + pageSize);
}

/** Derives reviewers from the live feed when the owned index cannot serve them. */
function useLiveDirectory(
  scope: Scope,
  page: number,
  pageSize: number,
  enabled: boolean
): ReviewerDirectory {
  const live = useFeedRows(scope, { minRows: 250, maxSteps: 12 }, { useIndex: false, enabled });
  const derived = useMemo(() => reviewerDirectory(live.rows), [live.rows]);
  const start = page * pageSize;
  const needMore = enabled && live.loaded && !live.loading && start >= derived.length;
  const { hasMore, load } = live;

  useEffect(() => {
    if (!needMore || !hasMore) return;

    void load(true);
  }, [needMore, hasMore, load]);

  return {
    items: pageOf(derived, page, pageSize),
    total: undefined,
    reviews: live.rows.length,
    hasMore: start + pageSize < derived.length || hasMore,
    loaded: live.loaded,
    loading: live.loading,
    error: live.error,
    failed: live.failed,
    load,
  };
}

/**
 * Reviewer directory: the owned index pages with a real total, and the live
 * feed falls back to deriving reviewers from the loaded window.
 */
export function useReviewers(scope: Scope, page: number, pageSize = 25): ReviewerDirectory {
  const status = useNetworksStatus();
  const indexed = scopeIsFresh(scope, status.data);
  const query = useQuery({
    queryKey: ['reviewers', 'indexed', scope.key, page, pageSize],
    enabled: status.isFetched && indexed,
    queryFn: async () => {
      try {
        return await fetchReviewers(reviewerQuery(scope, page, pageSize));
      } catch {
        return null;
      }
    },
  });
  const needLive = !indexed || (!query.isFetching && query.data == null);
  const live = useLiveDirectory(scope, page, pageSize, needLive);

  if (query.data) {
    return {
      items: query.data.items,
      total: query.data.total,
      reviews: query.data.reviews,
      hasMore: query.data.hasMore,
      loaded: true,
      loading: query.isFetching,
      error: undefined,
      failed: [],
      load: async () => {
        await query.refetch();
      },
    };
  }

  if (indexed && (query.isFetching || !status.isFetched)) {
    return {
      items: [],
      total: undefined,
      reviews: 0,
      hasMore: false,
      loaded: false,
      loading: true,
      error: undefined,
      failed: [],
      load: async () => {
        await query.refetch();
      },
    };
  }

  return live;
}
