import {
  chainById,
  sourceFor,
  type AgentSummary,
  type ChainInfo,
  type ListOptions,
} from '../../../shared/lib/explorer';
import type { IndexedAgent, IndexedAgentPage } from '../../../shared/lib/explorer';

type LiveQuery = {
  chainId: number;
  page: number;
  pageSize: number;
  rated: boolean;
  q: string;
  sort: 'registered' | 'score' | 'feedback' | null;
  order: 'asc' | 'desc';
};

function toLiveAgent(agent: AgentSummary, testnet: boolean): IndexedAgent {
  const indexed: IndexedAgent = {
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

  return withRegistration(indexed, agent);
}

function withRegistration(indexed: IndexedAgent, agent: AgentSummary): IndexedAgent {
  if (agent.file?.name) indexed.name = agent.file.name;

  if (agent.file?.description) indexed.description = agent.file.description;

  if (agent.file?.image) indexed.imageUrl = agent.file.image;

  if (agent.createdAt !== undefined) indexed.createdAt = agent.createdAt;

  return indexed;
}

type AgentListSource = {
  listAgents(options: ListOptions): Promise<{
    items: AgentSummary[];
    total?: number | undefined;
    hasMore: boolean;
  }>;
};

async function readChain(chain: ChainInfo): Promise<AgentListSource> {
  const { source } = await sourceFor(chain);

  return source;
}

/** One page from the chain's subgraph or RPC, used when the index is not fresh. */
export async function liveAgentPage(
  query: LiveQuery,
  read: (chain: ChainInfo) => Promise<AgentListSource> = readChain
): Promise<IndexedAgentPage> {
  const chain = chainById(query.chainId);

  if (!chain) return { items: [], total: 0, hasMore: false };

  const source = await read(chain);

  const options: ListOptions = {
    page: query.page,
    pageSize: query.pageSize,
    order: query.order,
  };

  if (query.q) options.search = query.q;

  if (query.sort === 'registered') options.sort = 'createdAt';

  const page = await source.listAgents(options);

  const items = page.items.flatMap((agent) => {
    const indexed = toLiveAgent(agent, chain.testnet);

    if (query.rated && indexed.feedbackCount === 0) return [];

    return [indexed];
  });

  return { items, total: query.rated ? undefined : page.total, hasMore: page.hasMore };
}
