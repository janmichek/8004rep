import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchAgents, type AgentListQuery } from '../../../shared/api';
import {
  chainById,
  isChainIndexedFresh,
  sourceFor,
  useNetworksStatus,
  type IndexedAgent,
  type IndexedAgentPage,
  type NetworkEnv,
} from '../../../shared/lib/explorer';
import type { AgentSummary } from '../../../shared/lib/explorer';

const RATED_SIZE = 50;

function copyFileFields(row: IndexedAgent, agent: AgentSummary): void {
  if (agent.file?.name) row.name = agent.file.name;

  if (agent.file?.description) row.description = agent.file.description;

  if (agent.file?.image) row.imageUrl = agent.file.image;
}

function indexedFromSummary(agent: AgentSummary, testnet: boolean): IndexedAgent {
  const row: IndexedAgent = {
    chainId: agent.chainId,
    tokenId: agent.tokenId,
    owner: agent.owner,
    protocols: agent.file?.services.map((service) => service.name) ?? [],
    x402: agent.file?.x402Support === true,
    score: null,
    ciLow: null,
    ciHigh: null,
    confidence: 'low',
    unrated: true,
    rawAverage: null,
    ratedRows: 0,
    uniqueWallets: 0,
    feedbackCount: agent.totalFeedback ?? 0,
    formulaVersion: 'rep-1.0',
    testnet,
  };

  copyFileFields(row, agent);

  if (agent.createdAt !== undefined) row.createdAt = agent.createdAt;

  return row;
}

async function liveAgents(query: {
  chainId: number;
  page: number;
  pageSize: number;
  q: string;
  testnet: boolean;
}): Promise<IndexedAgentPage> {
  const chain = chainById(query.chainId);

  if (!chain) return { items: [], total: 0, hasMore: false };

  const { source } = await sourceFor(chain);

  const listed = await source.listAgents(
    query.q
      ? { page: query.page, pageSize: query.pageSize, search: query.q }
      : { page: query.page, pageSize: query.pageSize }
  );

  return {
    items: listed.items.map((item) => indexedFromSummary(item, query.testnet)),
    total: listed.total ?? listed.items.length,
    hasMore: listed.hasMore,
  };
}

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

  const agentsQuery = useQuery({
    queryKey: ['agents', env, page, pageSize, rated, q, selectedChain?.chainId, sort, order],
    queryFn: async () => {
      const params: AgentListQuery = {
        page,
        pageSize: rated ? RATED_SIZE : pageSize,
        env,
      };

      if (q) params.q = q;

      if (selectedChain) params.chain = selectedChain.chainId;

      if (rated) {
        params.ratedOnly = true;
        params.sort = 'feedback';
        params.order = 'desc';
      } else if (sort) {
        params.sort = sort;
        params.order = order;
      }

      const live =
        selectedChain !== undefined && !isChainIndexedFresh(selectedChain)
          ? () =>
              liveAgents({
                chainId: selectedChain.chainId,
                page,
                pageSize: rated ? RATED_SIZE : pageSize,
                q,
                testnet: env === 'testnet',
              })
          : undefined;

      if (live) {
        try {
          return await live();
        } catch {
          return { items: [], total: 0, hasMore: false };
        }
      }

      return fetchAgents(params);
    },
  });

  const readingLive = Boolean(
    selectedChain && chainsQuery.isSuccess && !isChainIndexedFresh(selectedChain)
  );

  return {
    envChains,
    chains: chainsQuery.data,
    selectedChain,
    chainMap,
    agentsQuery,
    indexedCount,
    readingLive,
  };
}
