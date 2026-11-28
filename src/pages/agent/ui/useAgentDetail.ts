import { useEffect, useState } from 'react';
import { useParams } from '@tanstack/react-router';
import {
  findChainBySlug,
  indexToAgent,
  isChainIndexedFresh,
  resolveAgentURI,
  sourceFor,
  useAsync,
  useNetworksStatus,
} from '../../../shared/lib/explorer';
import type { AgentDetail, RegistrationFile } from '../../../shared/lib/explorer';
import { fetchAgentDetail } from '../../../shared/api';

export function useAgentDetail() {
  const { slug, id } = useParams({ from: '/agents/$slug/$id' });
  const chain = findChainBySlug(slug);
  const tokenId = /^\d+$/.test(id) ? BigInt(id) : undefined;
  const networks = useNetworksStatus();
  const fresh = Boolean(
    chain && isChainIndexedFresh(networks.data?.find((item) => item.chainId === chain.chainId))
  );
  const indexedQuery = useAsync(
    async () => {
      if (!chain || tokenId === undefined || !fresh) return null;

      try {
        return indexToAgent(await fetchAgentDetail(chain.chainId, tokenId.toString()));
      } catch {
        return null;
      }
    },
    [chain?.chainId, tokenId?.toString(), fresh]
  );
  const agentQuery = useAsync(async (): Promise<AgentDetail | null> => {
    if (!chain || tokenId === undefined) return null;

    if (networks.isPending || indexedQuery.loading) return new Promise<AgentDetail | null>(() => undefined);

    if (indexedQuery.data) return indexedQuery.data.agent;

    const { source } = await sourceFor(chain);

    return source.getAgent(tokenId);
  }, [chain?.chainId, tokenId?.toString(), networks.isPending, indexedQuery.loading, indexedQuery.data]);
  const [file, setFile] = useState<RegistrationFile | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    setFile(undefined);
    const current = agentQuery.data;
    if (!current) return;

    if (current.file) {
      setFile(current.file);

      return;
    }

    void resolveAgentURI(current.agentURI).then((resolved) => {
      if (live) setFile(resolved ?? current.file ?? null);
    });

    return () => {
      live = false;
    };
  }, [agentQuery.data]);

  return {
    slug,
    id,
    chain,
    tokenId,
    agentQuery,
    file,
    setFile,
    tagScales: indexedQuery.data?.tagScales,
  };
}
