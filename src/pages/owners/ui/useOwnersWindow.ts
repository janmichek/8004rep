import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchOwners, type OwnerDirectoryPage, type OwnerListQuery } from '../../../shared/api';
import type { Network } from '@shared/schemas';
import {
  errorMessage,
  isChainIndexedFresh,
  loadAgentWindow,
  ownerDirectory,
  sourceFor,
  useChainLoad,
  useNetworkEnv,
  useNetworksStatus,
  useScope,
  type NetworkEnv,
} from '../../../shared/lib/explorer';
import type { AgentSummary, ChainFailure } from '../../../shared/lib/explorer';
import type { PageFact } from '../../../shared/ui';

/** Newest agents read per chain before owners are counted. */
const OWNER_WINDOW = 300;

function ownerQuery(env: NetworkEnv, chain: number | undefined): OwnerListQuery {
  const query: OwnerListQuery = { env, window: OWNER_WINDOW };

  if (chain !== undefined) query.chain = chain;

  return query;
}

type OwnerView = { facts: PageFact[]; note: string | undefined };

function ownerView(
  data: OwnerDirectoryPage | undefined,
  all: boolean,
  chainCount: number
): OwnerView {
  if (!data) {
    const empty: PageFact[] = [];

    return { facts: empty, note: undefined };
  }

  const facts: PageFact[] = [
    { value: data.items.length.toLocaleString(), label: 'owners' },
    { value: data.scanned.toLocaleString(), label: 'agents scanned' },
  ];

  if (all) facts.push({ value: String(chainCount), label: 'networks' });

  const where = all ? 'across these networks' : 'on this network';
  const cap = data.hasMore ? ' The list is capped; narrow the network to see the rest.' : '';

  return {
    facts,
    note: `Built from the ${data.scanned.toLocaleString()} newest agents ${where}. An owner may hold more agents in the registry than shown here; open the owner page for the full count.${cap}`,
  };
}

function scopeIsStale(
  success: boolean,
  networks: Network[] | undefined,
  chainIds: readonly number[]
): boolean {
  if (!success || !networks) return false;

  return !networks.some((item) => chainIds.includes(item.chainId) && isChainIndexedFresh(item));
}

function liveOwnerPage(
  loaded: boolean,
  values: Record<string, AgentSummary[]>
): OwnerDirectoryPage | undefined {
  if (!loaded) return undefined;

  const items = ownerDirectory(Object.values(values).flat());
  let scanned = 0;

  for (const agents of Object.values(values)) scanned += agents.length;

  return { items, total: items.length, scanned, hasMore: false };
}

function windowError(
  stale: boolean,
  liveError: string | undefined,
  queryError: Error | null
): string | undefined {
  if (stale) return liveError;

  if (queryError) return errorMessage(queryError);

  return undefined;
}

function windowLoading(
  fetched: boolean,
  stale: boolean,
  liveLoading: boolean,
  fetching: boolean
): boolean {
  if (!fetched) return true;

  if (stale) return liveLoading;

  return fetching;
}

export function useOwnersWindow(slug: string) {
  const scope = useScope(slug);
  const [env] = useNetworkEnv();
  const chain = scope.all ? undefined : scope.chains[0]?.chainId;

  const networks = useNetworksStatus();

  const knownStale = scopeIsStale(
    networks.isSuccess,
    networks.data,
    scope.chains.map((entry) => entry.chainId)
  );

  const liveScope = knownStale ? scope : { ...scope, chains: [], key: `${scope.key}:api` };

  const live = useChainLoad(liveScope, async (chainInfo) => {
    const { source } = await sourceFor(chainInfo);

    return loadAgentWindow(source);
  });

  const query = useQuery({
    queryKey: ['owners', env, scope.key, OWNER_WINDOW],
    queryFn: () => fetchOwners(ownerQuery(env, chain)),
    enabled: networks.isFetched && !knownStale,
  });

  const livePage = useMemo(
    () => liveOwnerPage(live.loaded, live.values),
    [live.loaded, live.values]
  );

  const data = knownStale ? livePage : query.data;
  const view = ownerView(data, scope.all, scope.chains.length);
  const headers = ownerHeaders(scope.all);
  const failed: ChainFailure[] = knownStale ? live.failed : [];

  async function load() {
    if (knownStale) {
      await live.load();

      return;
    }

    await query.refetch();
  }

  return {
    scope,
    owners: data?.items,
    facts: view.facts,
    note: coverageNote(
      view.note,
      indexedInScope(
        networks.data,
        scope.chains.map((entry) => entry.chainId)
      ),
      scope.chains.length,
      scope.all && networks.isSuccess
    ),
    headers,
    failed,
    error: windowError(knownStale, live.error, query.error),
    loading: windowLoading(networks.isFetched, knownStale, live.loading, query.isFetching),
    load,
  };
}

function indexedInScope(networks: Network[] | undefined, chainIds: readonly number[]): number {
  if (!networks) return 0;

  return networks.filter((item) => chainIds.includes(item.chainId) && isChainIndexedFresh(item))
    .length;
}

function coverageNote(
  note: string | undefined,
  indexed: number,
  total: number,
  ready: boolean
): string | undefined {
  if (!ready || indexed >= total) return note;

  const extra = `${indexed} of ${total} networks indexed.`;

  return note ? `${note} ${extra}` : extra;
}

function ownerHeaders(all: boolean): string[] {
  if (all) return ['Owner', 'Agents', 'Scale', 'Networks', 'Newest agent'];

  return ['Owner', 'Agents', 'Scale', 'Newest agent'];
}
