import { useEffect, useState } from 'react';
import { useParams } from '@tanstack/react-router';
import { fetchAgentDetail } from '../../../shared/api';
import {
  findChainBySlug,
  isChainIndexedFresh,
  resolveAgentURI,
  sourceFor,
  useAsync,
  useNetworksStatus,
} from '../../../shared/lib/explorer';
import type { AgentDetail, RegistrationFile } from '../../../shared/lib/explorer';
import type { AgentDetailResponse } from '@shared/reputationSchemas';
import { agentFromIndex } from './indexedAgent';

type LoadedAgent = {
  agent: AgentDetail | null;
  waiting?: boolean;
  tagScales?: AgentDetailResponse['tagScales'];
};

export function useAgentDetail() {
  const { slug, id } = useParams({ from: '/agents/$slug/$id' });
  const chain = findChainBySlug(slug);
  const tokenId = /^\d+$/.test(id) ? BigInt(id) : undefined;
  const networks = useNetworksStatus();
  const fresh = isChainIndexedFresh(networks.data?.find((item) => item.chainId === chain?.chainId));
  const agentQuery = useAsync(
    () => loadAgent(chain, tokenId, networks.isFetched, fresh),
    [chain?.chainId, tokenId?.toString(), networks.isFetched, fresh]
  );
  const [file, setFile] = useState<RegistrationFile | null | undefined>(undefined);
  const agent = agentQuery.data?.waiting ? undefined : agentQuery.data?.agent;

  useEffect(() => {
    let live = true;
    setFile(undefined);

    if (!agent) return;

    if (agent.file) {
      setFile(agent.file);

      return;
    }

    void resolveAgentURI(agent.agentURI).then((resolved) => {
      if (live) setFile(resolved ?? agent.file ?? null);
    });

    return () => {
      live = false;
    };
  }, [agent]);

  return {
    slug,
    id,
    chain,
    tokenId,
    agentQuery,
    agent,
    file,
    setFile,
    tagScales: agentQuery.data?.tagScales,
    waiting: agentQuery.loading || agentQuery.data?.waiting === true,
  };
}

async function loadAgent(
  chain: ReturnType<typeof findChainBySlug>,
  tokenId: bigint | undefined,
  networksFetched: boolean,
  fresh: boolean
): Promise<LoadedAgent> {
  if (!chain || tokenId === undefined) return { agent: null };

  if (!networksFetched) return { agent: null, waiting: true };

  if (fresh) {
    try {
      const detail = await fetchAgentDetail(chain.chainId, tokenId.toString());

      return { agent: agentFromIndex(detail), tagScales: detail.tagScales };
    } catch {
      // The index missed this agent, or the database is down. Read the chain.
    }
  }

  const { source } = await sourceFor(chain);

  return { agent: await source.getAgent(tokenId) };
}
