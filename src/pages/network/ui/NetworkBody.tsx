import type { ChainInfo, FeedWindow } from '../../../shared/lib/explorer';
import type { NetworkStats } from '../../../shared/lib/explorer';
import { NetworkLoading } from './NetworkLoading';
import { NetworkWindow } from './NetworkWindow';

type Props = {
  chain: ChainInfo;
  error: string | undefined;
  stats: NetworkStats | undefined;
  feed: FeedWindow | undefined;
  loading: boolean;
  indexed: boolean;
  load: (extend?: boolean) => Promise<void>;
};

export function NetworkBody({ chain, error, stats, feed, loading, indexed, load }: Props) {
  return (
    <>
      <p className="lede">
        Recent feedback on this chain, {indexed ? 'from the index' : 'read live'}. Load older rows
        to widen the window.
      </p>
      {error ? (
        <p className="notice">
          Could not load the feed: {error}{' '}
          <button type="button" onClick={() => void load()}>
            Retry
          </button>
        </p>
      ) : null}
      {!error && !stats ? <NetworkLoading /> : null}
      {!error && stats && feed ? (
        <NetworkWindow chain={chain} feed={feed} stats={stats} loading={loading} load={load} />
      ) : null}
    </>
  );
}
