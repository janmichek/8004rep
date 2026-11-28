import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { fetchFeedbacks } from '../../../shared/api';
import {
  computeNetworkStats,
  errorMessage,
  isChainIndexedFresh,
  loadFeedWindow,
  sourceFor,
  useNetworksStatus,
} from '../../../shared/lib/explorer';
import type { ChainInfo, FeedWindow } from '../../../shared/lib/explorer';

type FeedOptions = { minRows: number; maxSteps: number; from?: FeedWindow };

type FeedRead = { feed: FeedWindow; indexed: boolean; page: number };

async function readIndexed(chainId: number, page: number): Promise<FeedWindow> {
  const result = await fetchFeedbacks({ chain: chainId, page, pageSize: 100 });
  const window: FeedWindow = { items: result.items };

  if (result.hasMore) window.cursor = String(page + 1);

  return window;
}

async function readLive(chain: ChainInfo, from: FeedWindow | undefined): Promise<FeedWindow> {
  const resolved = await sourceFor(chain);
  const options: FeedOptions = { minRows: 250, maxSteps: 12 };

  if (from) options.from = from;

  return loadFeedWindow(resolved.source, {}, options);
}

async function readFeed(
  chain: ChainInfo,
  request: { fresh: boolean; extend: boolean; page: number; from: FeedWindow | undefined }
): Promise<FeedRead> {
  if (!request.fresh) {
    return {
      feed: await readLive(chain, request.extend ? request.from : undefined),
      indexed: false,
      page: request.page,
    };
  }

  try {
    const nextPage = request.extend ? request.page + 1 : 0;

    return {
      feed: await readIndexed(chain.chainId, nextPage),
      indexed: true,
      page: nextPage,
    };
  } catch (error) {
    if (request.extend) throw error;

    return { feed: await readLive(chain, undefined), indexed: false, page: 0 };
  }
}

function feedKey(chainId: number) {
  return ['network-feed', chainId] as const;
}

export function useNetworkFeed(chain: ChainInfo) {
  const status = useNetworksStatus();
  const client = useQueryClient();
  const fresh = isChainIndexedFresh(status.data?.find((item) => item.chainId === chain.chainId));

  const query = useQuery({
    queryKey: feedKey(chain.chainId),
    enabled: status.isFetched,
    queryFn: () => readFeed(chain, { fresh, extend: false, page: 0, from: undefined }),
  });

  const [extendError, setExtendError] = useState<string | undefined>(undefined);

  const feed = query.data?.feed;
  const stats = useMemo(() => (feed ? computeNetworkStats(feed.items) : undefined), [feed]);

  async function load(extend = false) {
    setExtendError(undefined);

    try {
      if (!extend || !query.data) {
        await query.refetch();

        return;
      }

      const more = await readFeed(chain, {
        fresh: query.data.indexed,
        extend: true,
        page: query.data.page,
        from: query.data.feed,
      });

      client.setQueryData(feedKey(chain.chainId), {
        indexed: more.indexed,
        page: more.page,
        feed: {
          ...more.feed,
          items: [...query.data.feed.items, ...more.feed.items],
        },
      });
    } catch (err) {
      setExtendError(errorMessage(err));
    }
  }

  const queryError = query.error ? errorMessage(query.error) : undefined;

  return {
    chain,
    feed,
    stats,
    error: extendError ?? queryError,
    loading: query.isFetching,
    load,
    indexed: query.data?.indexed === true,
  };
}
