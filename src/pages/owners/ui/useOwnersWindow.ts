import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchOwners, type OwnerListQuery } from '../../../shared/api';
import {
  isChainIndexedFresh,
  loadAgentWindow,
  ownerDirectory,
  sourceFor,
  useChainLoad,
  useNetworksStatus,
  useScope,
  type ChainFailure,
} from '../../../shared/lib/explorer';
import type { Network } from '@shared/schemas';
import type { PageFact } from '../../../shared/ui';

export function useOwnersWindow(slug: string) {
  const scope = useScope(slug);
  const indexedOwners = useIndexedOwners(scope);
  const { status, indexed } = indexedOwners;

  const live = useChainLoad(
    scope,
    async (chainInfo) => {
      const { source } = await sourceFor(chainInfo);

      return loadAgentWindow(source);
    },
    status.isFetched && !indexed.isFetching && indexed.data == null,
    'owners'
  );

  const owners = useMemo(
    () =>
      indexed.data?.items ??
      (live.loaded ? ownerDirectory(Object.values(live.values).flat()) : undefined),
    [indexed.data, live.loaded, live.values]
  );

  const scanned =
    indexed.data?.scanned ??
    Object.values(live.values).reduce((sum, agents) => sum + agents.length, 0);

  const view = ownerView({
    count: owners?.length,
    scanned,
    all: scope.all,
    chainCount: scope.chains.length,
    loaded: indexed.data !== undefined && indexed.data !== null ? true : live.loaded,
  });

  const headers = ownerHeaders(scope.all);
  const failed: ChainFailure[] = live.failed;

  return {
    scope,
    owners,
    facts: view.facts,
    note: view.note,
    headers,
    failed,
    error: indexed.data ? undefined : live.error,
    loading: indexed.isFetching || live.loading,
    load: live.load,
  };
}

function useIndexedOwners(scope: ReturnType<typeof useScope>) {
  const status = useNetworksStatus();
  const fresh = ownersFresh(scope.chains, scope.all, status.data);

  const indexed = useQuery({
    queryKey: ['owners', 'indexed', scope.key],
    enabled: status.isFetched && fresh,
    queryFn: async () => {
      try {
        return await fetchOwners(ownerQuery(scope.chains, scope.all));
      } catch {
        return null;
      }
    },
  });

  return { status, indexed };
}

function ownerQuery(chains: { chainId: number; testnet: boolean }[], all: boolean): OwnerListQuery {
  const params: OwnerListQuery = { window: 100 };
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
}) {
  const { count, scanned, all, chainCount, loaded } = input;

  if (!loaded || count === undefined) {
    const facts: PageFact[] = [];

    return { facts, note: undefined };
  }

  const facts: PageFact[] = [
    { value: count.toLocaleString(), label: 'owners' },
    { value: scanned.toLocaleString(), label: 'agents scanned' },
  ];

  if (all) facts.push({ value: String(chainCount), label: 'networks' });

  const where = all ? 'across these networks' : 'on this network';

  return {
    facts,
    note: `Built from the ${scanned.toLocaleString()} newest agents ${where}. An owner may hold more agents in the registry than shown here; open the owner page for the full count.`,
  };
}

function ownerHeaders(all: boolean): string[] {
  if (all) return ['Owner', 'Agents', 'Scale', 'Networks', 'Newest agent'];

  return ['Owner', 'Agents', 'Scale', 'Newest agent'];
}
