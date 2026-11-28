import { useQuery } from '@tanstack/react-query';
import { fetchOwners, type OwnerDirectoryPage, type OwnerListQuery } from '../../../shared/api';
import {
  errorMessage,
  useNetworkEnv,
  useScope,
  type ChainFailure,
  type NetworkEnv,
} from '../../../shared/lib/explorer';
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

export function useOwnersWindow(slug: string) {
  const scope = useScope(slug);
  const [env] = useNetworkEnv();
  const chain = scope.all ? undefined : scope.chains[0]?.chainId;

  const query = useQuery({
    queryKey: ['owners', env, scope.key, OWNER_WINDOW],
    queryFn: () => fetchOwners(ownerQuery(env, chain)),
  });

  const view = ownerView(query.data, scope.all, scope.chains.length);

  const headers = scope.all
    ? ['Owner', 'Agents', 'Scale', 'Networks', 'Newest agent']
    : ['Owner', 'Agents', 'Scale', 'Newest agent'];

  const failed: ChainFailure[] = [];

  async function load() {
    await query.refetch();
  }

  return {
    scope,
    owners: query.data?.items,
    facts: view.facts,
    note: view.note,
    headers,
    failed,
    error: query.error ? errorMessage(query.error) : undefined,
    loading: query.isFetching,
    load,
  };
}
