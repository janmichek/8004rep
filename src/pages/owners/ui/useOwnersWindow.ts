import { useMemo } from 'react';
import {
  loadAgentWindow,
  ownerDirectory,
  sourceFor,
  useChainLoad,
  useScope,
  type ChainFailure,
} from '../../../shared/lib/explorer';
import type { PageFact } from '../../../shared/ui';

export function useOwnersWindow(slug: string) {
  const scope = useScope(slug);

  const live = useChainLoad(scope, async (chainInfo) => {
    const { source } = await sourceFor(chainInfo);

    return loadAgentWindow(source);
  });

  const owners = useMemo(
    () => (live.loaded ? ownerDirectory(Object.values(live.values).flat()) : undefined),
    [live.loaded, live.values]
  );

  const scanned = Object.values(live.values).reduce((sum, agents) => sum + agents.length, 0);

  const view = ownerView({
    count: owners?.length,
    scanned,
    all: scope.all,
    chainCount: scope.chains.length,
    loaded: live.loaded,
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
    error: live.error,
    loading: live.loading,
    load: live.load,
  };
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
