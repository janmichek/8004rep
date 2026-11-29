import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchAgents, type AgentListQuery } from '../../../shared/api';
import {
  isChainIndexedFresh,
  useNetworksStatus,
  type NetworkEnv,
} from '../../../shared/lib/explorer';
import type { IndexedAgentPage } from '../../../shared/lib/explorer';
import { liveAgentPage } from './liveAgents';

const RATED_SIZE = 50;

export function useAgentsFeed(args: {
  env: NetworkEnv;
  page: number;
  pageSize: number;
  rated: boolean;
  q: string;
  chainQuery: number | undefined;
  sort: 'registered' | 'score' | 'feedback' | null;
  order: 'asc' | 'desc';
}) {
  const { env, page, pageSize, rated, q, chainQuery, sort, order } = args;

  const chainsQuery = useNetworksStatus();

  const envChains = useMemo(
    () => (chainsQuery.data ?? []).filter((chain) => chain.testnet === (env === 'testnet')),
    [chainsQuery.data, env]
  );

  const selectedChain = envChains.find((chain) => chain.chainId === chainQuery);

  const chainMap = useMemo(
    () => new Map((chainsQuery.data ?? []).map((chain) => [chain.chainId, chain])),
    [chainsQuery.data]
  );

  const indexedCount = envChains.filter((chain) => isChainIndexedFresh(chain)).length;
  const selectedFresh = selectedChain ? isChainIndexedFresh(selectedChain) : indexedCount > 0;

  const agentsQuery = useQuery({
    queryKey: [
      'agents',
      env,
      page,
      pageSize,
      rated,
      q,
      selectedChain?.chainId,
      sort,
      order,
      selectedFresh,
      indexedCount,
    ],
    queryFn: () =>
      readPage({
        env,
        page,
        pageSize,
        rated,
        q,
        sort,
        order,
        chainId: selectedChain?.chainId,
        fresh: selectedFresh,
      }),
  });

  return {
    envChains,
    chains: chainsQuery.data,
    selectedChain,
    chainMap,
    agentsQuery,
    indexedCount,
    readingLive: agentsQuery.data?.live === true,
  };
}

type ReadInput = {
  env: NetworkEnv;
  page: number;
  pageSize: number;
  rated: boolean;
  q: string;
  sort: 'registered' | 'score' | 'feedback' | null;
  order: 'asc' | 'desc';
  chainId: number | undefined;
  fresh: boolean;
};

function unavailable(error: Error): boolean {
  return error.message.includes('503');
}

function listParams(input: ReadInput): AgentListQuery {
  const params: AgentListQuery = {
    page: input.page,
    pageSize: input.rated ? RATED_SIZE : input.pageSize,
    env: input.env,
  };

  if (input.q) params.q = input.q;

  if (input.chainId !== undefined) params.chain = input.chainId;

  if (input.rated) {
    params.ratedOnly = true;
    params.sort = 'feedback';
    params.order = 'desc';
  } else if (input.sort) {
    params.sort = input.sort;
    params.order = input.order;
  }

  return params;
}

async function readPage(input: ReadInput): Promise<IndexedAgentPage & { live: boolean }> {
  if (input.chainId !== undefined && !input.fresh) return livePage(input);

  try {
    return { ...(await fetchAgents(listParams(input))), live: false };
  } catch (error) {
    if (!(error instanceof Error)) throw error;

    return fallbackPage(input, error);
  }
}

function livePage(input: ReadInput): Promise<IndexedAgentPage & { live: boolean }> {
  if (input.chainId === undefined)
    return Promise.resolve({ items: [], total: 0, hasMore: false, live: false });

  return liveAgentPage({ ...input, chainId: input.chainId }).then((page) => ({
    ...page,
    live: true,
  }));
}

function fallbackPage(
  input: ReadInput,
  error: Error
): (IndexedAgentPage & { live: boolean }) | Promise<IndexedAgentPage & { live: boolean }> {
  if (input.chainId !== undefined && unavailable(error)) return livePage(input);

  if (input.chainId === undefined && !input.fresh && unavailable(error)) {
    return { items: [], total: 0, hasMore: false, live: false };
  }

  throw error;
}
