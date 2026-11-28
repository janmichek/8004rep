/* oxlint-disable react-hooks/exhaustive-deps -- a chain change intentionally restarts the window */
/* oxlint-disable react/exhaustive-effect-dependencies -- a chain change intentionally restarts the window */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchFeedbacks, fetchNetworkStats } from '../../../shared/api';
import {
  errorMessage,
  isChainIndexedFresh,
  loadFeedWindow,
  sourceFor,
  useAsync,
  useNetworksStatus,
} from '../../../shared/lib/explorer';
import type { ChainInfo, FeedWindow } from '../../../shared/lib/explorer';
import { computeNetworkStats } from '../../../shared/lib/explorer';

type FeedOptions = { minRows: number; maxSteps: number; from?: FeedWindow };

export function useNetworkFeed(chain: ChainInfo) {
  const [feed, setFeed] = useState<FeedWindow | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const networks = useNetworksStatus();
  const fresh = isChainIndexedFresh(networks.data?.find((item) => item.chainId === chain.chainId));
  const source = networkSource(networks.isSuccess, fresh);

  const load = useCallback(
    async (extend = false) => {
      setLoading(true);
      setError(undefined);

      try {
        if (fresh && !extend) {
          const page = await fetchFeedbacks({ chain: chain.chainId, page: 0, pageSize: 250 });
          const oldest = page.items.at(-1)?.createdAt;
          const next: FeedWindow = { items: page.items };

          if (oldest !== undefined) next.since = oldest;

          setFeed(next);

          return;
        }

        const resolved = await sourceFor(chain);

        const options: FeedOptions = {
          minRows: 250,
          maxSteps: 12,
        };

        if (extend && feed) options.from = feed;

        const next = await loadFeedWindow(resolved.source, {}, options);

        setFeed(next);
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [chain, feed, fresh]
  );

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- a new chain must clear the old window
    setFeed(undefined);
    void load(false);
  }, [chain.chainId, fresh]);

  const network = useAsync(() => fetchNetworkStats(chain.chainId), [chain.chainId]);
  const stats = useMemo(() => (feed ? computeNetworkStats(feed.items) : undefined), [feed]);

  return { chain, feed, stats, error, loading, load, network, source };
}

function networkSource(ready: boolean, fresh: boolean): 'pending' | 'indexed' | 'live' {
  if (!ready) return 'pending';

  if (fresh) return 'indexed';

  return 'live';
}
