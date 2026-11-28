import { ChainName, SelectMenu, Skeleton } from '../../../shared/ui';

type Props = {
  envLabel: string;
  network: { id: number; name: string } | undefined;
  total?: number | undefined;
  loading: boolean;
  rated: boolean;
  networkValue: string;
  networks: { id: number; name: string; slug: string }[];
  onToggleRated: () => void;
  onNetworkChange: (value: string) => void;
};

export function AgentsToolbar({
  envLabel,
  network,
  total,
  loading,
  rated,
  networkValue,
  networks,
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

  return (
    <div className="agents-toolbar">
      <p className="agents-meta">
        <span className="agents-meta-scope">
          {envLabel} ·{' '}
          {network ? <ChainName chainId={network.id} name={network.name} /> : 'All networks'}
        </span>
        {loading || total === undefined ? (
          <Skeleton width="7em" height="0.8em" />
        ) : (
          <span className="agents-count">{total.toLocaleString()} registered</span>
        )}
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
