import { ChainName, SelectMenu, Skeleton } from '../../../shared/ui';

function agentCountLabel(
  unindexed: boolean,
  loading: boolean,
  total: number | undefined,
  readingLive: boolean
) {
  if (unindexed) return <span className="agents-count">not indexed yet</span>;

  if (loading) return <Skeleton width="7em" height="0.8em" />;

  if (total === undefined) {
    if (readingLive) return null;

    return <Skeleton width="7em" height="0.8em" />;
  }

  return <span className="agents-count">{total.toLocaleString()} registered</span>;
}

type Props = {
  envLabel: string;
  network: { id: number; name: string } | undefined;
  total?: number | undefined;
  loading: boolean;
  rated: boolean;
  unindexed: boolean;
  networkValue: string;
  networks: { id: number; name: string; slug: string }[];
  indexedCount: number;
  readingLive: boolean;
  onToggleRated: () => void;
  onNetworkChange: (value: string) => void;
};

export function AgentsToolbar({
  envLabel,
  network,
  total,
  loading,
  rated,
  unindexed,
  networkValue,
  networks,
  indexedCount,
  readingLive,
  onToggleRated,
  onNetworkChange,
}: Props) {
  const options = [
    { value: 'all', label: 'All networks' },
    ...networks.map((chain) => ({
      value: chain.slug,
      label: chain.name,
      chainId: chain.id,
    })),
  ];

  const countLabel = agentCountLabel(unindexed, loading, total, readingLive);

  return (
    <div className="agents-toolbar">
      <p className="agents-meta">
        <span className="agents-meta-scope">
          {envLabel} ·{' '}
          {network ? <ChainName chainId={network.id} name={network.name} /> : 'All networks'}
        </span>
        {countLabel}
        {network && readingLive && !unindexed ? (
          <span className="agents-count">Live read · indexing</span>
        ) : null}
        {!network && indexedCount < networks.length ? (
          <span className="agents-count">
            {indexedCount} of {networks.length} indexed
          </span>
        ) : null}
      </p>
      <div className="agent-tools">
        <button
          className={`filter-toggle${rated ? ' on' : ''}`}
          type="button"
          aria-pressed={rated}
          onClick={onToggleRated}
        >
          Most rated
        </button>
        <SelectMenu
          compact
          label="Network"
          placeholder="All networks"
          value={networkValue}
          options={options}
          onChange={onNetworkChange}
        />
      </div>
    </div>
  );
}
