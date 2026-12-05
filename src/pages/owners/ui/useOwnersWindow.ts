import { useQuery } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import {
  fetchOwnerDirectory,
  type OwnerDirectoryListQuery,
  type OwnerDirectoryPage,
} from '../../../shared/api';
import {
  isChainIndexedFresh,
  loadAgentWindow,
  ownerDirectory,
  sourceFor,
  useChainLoad,
  useNetworksStatus,
  useScope,
  type AgentSummary,
  type ChainFailure,
} from '../../../shared/lib/explorer';
import type { Network } from '@shared/schemas';
import type { PageFact } from '../../../shared/ui';
import { ownersPage, ownersPageSize } from './ownersSearch';

export function useOwnersWindow(slug: string) {
  const search = useSearch({ from: '/owners/$slug' });
  const page = ownersPage(search.page);
  const pageSize = ownersPageSize(search.pageSize);
  const scope = useScope(slug);
  const indexedOwners = useIndexedOwners(scope, page, pageSize);
  const { status, indexed } = indexedOwners;
  const indexedPage = indexed.data ?? undefined;

  const live = useChainLoad(
    scope,
    async (chainInfo) => {
      const { source } = await sourceFor(chainInfo);

      return loadAgentWindow(source);
    },
    status.isFetched && !indexed.isFetching && indexed.data == null,
    'owners'
  );

  const state = ownersState(indexedPage, live);

  const view = ownerView({
    count: state.total,
    scanned: state.scanned,
    all: scope.all,
    chainCount: scope.chains.length,
    loaded: state.loaded,
    indexed: state.indexed,
  });

  const headers = ownerHeaders(scope.all);
  const failed: ChainFailure[] = live.failed;

  return {
    scope,
    owners: state.owners,
    facts: view.facts,
    note: view.note,
    headers,
    failed,
    error: state.indexed ? undefined : live.error,
    loading: indexed.isFetching || live.loading,
    load: live.load,
    page,
    pageSize,
    total: state.total,
    hasMore: state.hasMore,
    indexed: state.indexed,
  };
}

function ownersState(
  indexedPage: OwnerDirectoryPage | undefined,
  live: { loaded: boolean; values: Record<number, AgentSummary[]> }
) {
  if (indexedPage) {
    return {
      owners: indexedPage.items,
      scanned: indexedPage.scanned,
      total: indexedPage.total,
      hasMore: indexedPage.hasMore,
      indexed: true,
      loaded: true,
    };
  }

  const owners = live.loaded ? ownerDirectory(Object.values(live.values).flat()) : undefined;

  return {
    owners,
    scanned: Object.values(live.values).reduce((sum, agents) => sum + agents.length, 0),
    total: owners?.length,
    hasMore: false,
    indexed: false,
    loaded: live.loaded,
  };
}

function useIndexedOwners(scope: ReturnType<typeof useScope>, page: number, pageSize: number) {
  const status = useNetworksStatus();
  const fresh = ownersFresh(scope.chains, scope.all, status.data);

  const indexed = useQuery({
    queryKey: ['owners', 'directory', scope.key, page, pageSize],
    enabled: status.isFetched && fresh,
    queryFn: async () => {
      try {
        return await fetchOwnerDirectory(
          ownerDirectoryQuery(scope.chains, scope.all, page, pageSize)
        );
      } catch {
        return null;
      }
    },
  });

  return { status, indexed };
}

function ownerDirectoryQuery(
  chains: { chainId: number; testnet: boolean }[],
  all: boolean,
  page: number,
  pageSize: number
): OwnerDirectoryListQuery {
  const params: OwnerDirectoryListQuery = { page, pageSize };
  const first = chains[0];

  if (first) params.env = first.testnet ? 'testnet' : 'mainnet';

  if (!all && first) params.chain = first.chainId;

  return params;
}

function ownersFresh(
  chains: { chainId: number }[],
  all: boolean,
  networks: Network[] | undefined
): boolean {
  if (!networks || chains.length === 0) return false;

  const count = chains.filter((chain) =>
    isChainIndexedFresh(networks.find((network) => network.chainId === chain.chainId))
  ).length;

  return all ? count > 0 : count === chains.length;
}

function ownerView(input: {
  count: number | undefined;
  scanned: number;
  all: boolean;
  chainCount: number;
  loaded: boolean;
  indexed: boolean;
}) {
  const { count, scanned, all, chainCount, loaded, indexed } = input;

  if (!loaded || count === undefined) {
    const facts: PageFact[] = [];

    return { facts, note: undefined };
  }

  const facts: PageFact[] = [
    { value: count.toLocaleString(), label: 'owners' },
    { value: scanned.toLocaleString(), label: indexed ? 'agents indexed' : 'agents scanned' },
  ];

  if (all) facts.push({ value: String(chainCount), label: 'networks' });

  const where = all ? 'across these networks' : 'on this network';

  return {
    facts,
    note: indexed
      ? `Built from every indexed agent ${where}, one row per owner address.`
      : `Built from the ${scanned.toLocaleString()} newest agents ${where}. An owner may hold more agents in the registry than shown here; open the owner page for the full count.`,
  };
}

function ownerHeaders(all: boolean): string[] {
  if (all) return ['Owner', 'Agents', 'Scale', 'Networks', 'Newest agent'];

  return ['Owner', 'Agents', 'Scale', 'Newest agent'];
}
