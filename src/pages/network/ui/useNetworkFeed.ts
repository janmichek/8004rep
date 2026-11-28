/* oxlint-disable react-hooks/exhaustive-deps -- a chain change intentionally restarts the window */
/* oxlint-disable react/exhaustive-effect-dependencies -- a chain change intentionally restarts the window */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { errorMessage, loadFeedWindow, sourceFor } from '../../../shared/lib/explorer';
import type { ChainInfo, FeedWindow } from '../../../shared/lib/explorer';
import { computeNetworkStats } from '../../../shared/lib/explorer';

type FeedOptions = { minRows: number; maxSteps: number; from?: FeedWindow };

export function useNetworkFeed(chain: ChainInfo) {
  const [feed, setFeed] = useState<FeedWindow | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (extend = false) => {
      setLoading(true);
      setError(undefined);

      try {
        const resolved = await sourceFor(chain);
        const options: FeedOptions = { minRows: 250, maxSteps: 12 };

        if (extend && feed) options.from = feed;

        setFeed(await loadFeedWindow(resolved.source, {}, options));
      } catch (err) {
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [chain, feed]
  );

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- a new chain must clear the old window
    setFeed(undefined);
    void load(false);
  }, [chain.chainId]);

  const stats = useMemo(() => (feed ? computeNetworkStats(feed.items) : undefined), [feed]);

  return { chain, feed, stats, error, loading, load };
}
