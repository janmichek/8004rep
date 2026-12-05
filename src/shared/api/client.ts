import createClient from 'openapi-fetch';
import { getAddress } from 'viem';
import { z } from 'zod';
import {
  agentDetailResponseSchema,
  agentPageSchema,
  agentReputationResponseSchema,
  feedbackPageSchema,
  networkSchema,
  networkStatsSchema,
  ownerDirectorySchema,
  reputationSpecSchema,
  type Agent,
  type AgentDetailResponse,
  type AgentPage,
  type AgentReputationResponse,
  type AgentsQuery,
  type FeedbackEventRow,
  type FeedbackPagePayload,
  type Network,
  type NetworkStats,
  type OwnerDirectory as OwnerDirectoryPayload,
  type OwnerEntryRow,
  type ReputationSpec,
} from '@shared/schemas';
import type { OwnerEntry } from '../lib/explorer/data/directory';
import type { IndexedAgent, IndexedAgentPage } from '../lib/explorer/data/indexed';
import type { FeedbackEvent } from '../lib/explorer/data/types';
import type { operations, paths } from './schema';

// Paths come from the generated OpenAPI types. Response bodies are still parsed
// with the shared Zod schemas, so a payload that doesn't match the contract throws.
// fetch is read at call time so Vitest's stubGlobal replaces it after import.
const client = createClient<paths>({
  baseUrl: '',
  fetch: (input: Request) => globalThis.fetch(input),
});

export { client };

/** The generated query type; it omits the `| undefined` that Zod's inference adds. */
export type AgentListQuery = NonNullable<operations['listAgents']['parameters']['query']>;

export type FeedbackListQuery = NonNullable<operations['listFeedbacks']['parameters']['query']>;

export type OwnerListQuery = NonNullable<operations['listOwners']['parameters']['query']>;

export type OwnerDirectoryListQuery = NonNullable<
  operations['listOwnerDirectory']['parameters']['query']
>;

export type FeedbackFeedPage = { items: FeedbackEvent[]; hasMore: boolean };

export type OwnerDirectoryPage = {
  items: OwnerEntry[];
  total: number;
  scanned: number;
  hasMore: boolean;
};

function requestFailed(response: Response): Error {
  return new Error(`Request failed: ${response.status}`);
}

export { requestFailed };

/** The wire keeps `tokenId` a string; rows in the explorer compare it as a bigint. */
function toIndexedAgent(agent: Agent): IndexedAgent {
  const indexed: IndexedAgent = {
    chainId: agent.chainId,
    tokenId: BigInt(agent.tokenId),
    owner: agent.owner,
    protocols: agent.protocols,
    x402: agent.x402,
    score: agent.score,
    ciLow: agent.ciLow,
    ciHigh: agent.ciHigh,
    confidence: agent.confidence,
    unrated: agent.unrated,
    rawAverage: agent.rawAverage,
    ratedRows: agent.ratedRows,
    uniqueWallets: agent.uniqueWallets,
    feedbackCount: agent.feedbackCount,
    formulaVersion: agent.formulaVersion,
    testnet: agent.testnet,
  };

  if (agent.name) indexed.name = agent.name;

  if (agent.description) indexed.description = agent.description;

  if (agent.imageUrl) indexed.imageUrl = agent.imageUrl;

  if (agent.createdAt !== undefined) indexed.createdAt = agent.createdAt;

  return indexed;
}

function toIndexedAgentPage(page: AgentPage): IndexedAgentPage {
  return {
    items: page.items.map(toIndexedAgent),
    total: page.total,
    hasMore: page.hasMore,
  };
}

function toFeedbackEvent(row: FeedbackEventRow): FeedbackEvent {
  const event: FeedbackEvent = {
    chainId: row.chainId,
    tokenId: BigInt(row.tokenId),
    client: getAddress(row.client),
    index: row.index,
    value: row.value,
    revoked: row.revoked,
    createdAt: row.createdAt,
  };

  if (row.tag1) event.tag1 = row.tag1;

  if (row.tag2) event.tag2 = row.tag2;

  if (row.endpoint) event.endpoint = row.endpoint;

  if (row.feedbackURI) event.feedbackURI = row.feedbackURI;

  if (row.agentName) event.agentName = row.agentName;

  if (row.agentOwner) event.agentOwner = getAddress(row.agentOwner);

  if (row.agentWallet) event.agentWallet = getAddress(row.agentWallet);

  return event;
}

function toOwnerEntry(row: OwnerEntryRow): OwnerEntry {
  return {
    owner: getAddress(row.owner),
    agents: row.agents,
    chainIds: row.chainIds,
    latest: { chainId: row.latest.chainId, tokenId: BigInt(row.latest.tokenId) },
  };
}

export async function fetchAgents(query: AgentListQuery = {}): Promise<IndexedAgentPage> {
  const { data, response } = await client.GET('/api/agents', { params: { query } });

  if (!response.ok) throw requestFailed(response);

  return toIndexedAgentPage(agentPageSchema.parse(data));
}

export async function fetchFeedbacks(query: FeedbackListQuery = {}): Promise<FeedbackFeedPage> {
  const { data, response } = await client.GET('/api/feedbacks', { params: { query } });

  if (!response.ok) throw requestFailed(response);

  const page: FeedbackPagePayload = feedbackPageSchema.parse(data);

  return { items: page.items.map(toFeedbackEvent), hasMore: page.hasMore };
}

function toOwnerDirectoryPage(directory: OwnerDirectoryPayload): OwnerDirectoryPage {
  return {
    items: directory.items.map(toOwnerEntry),
    total: directory.total,
    scanned: directory.scanned,
    hasMore: directory.hasMore,
  };
}

export async function fetchOwners(query: OwnerListQuery = {}): Promise<OwnerDirectoryPage> {
  const { data, response } = await client.GET('/api/owners', { params: { query } });

  if (!response.ok) throw requestFailed(response);

  return toOwnerDirectoryPage(ownerDirectorySchema.parse(data));
}

export async function fetchOwnerDirectory(
  query: OwnerDirectoryListQuery = {}
): Promise<OwnerDirectoryPage> {
  const { data, response } = await client.GET('/api/owners/directory', { params: { query } });

  if (!response.ok) throw requestFailed(response);

  return toOwnerDirectoryPage(ownerDirectorySchema.parse(data));
}

export async function fetchNetworks(): Promise<Network[]> {
  const { data, response } = await client.GET('/api/networks');

  if (!response.ok) throw requestFailed(response);

  return z.array(networkSchema).parse(data);
}

export async function fetchAgentDetail(
  chainId: number,
  tokenId: string
): Promise<AgentDetailResponse> {
  const { data, response } = await client.GET('/api/agents/{chainId}/{tokenId}', {
    params: { path: { chainId: String(chainId), tokenId } },
  });

  if (!response.ok) throw requestFailed(response);

  return agentDetailResponseSchema.parse(data);
}

export async function fetchAgentReputation(
  chainId: number,
  tokenId: string
): Promise<AgentReputationResponse> {
  const { data, response } = await client.GET('/api/agents/{chainId}/{tokenId}/reputation', {
    params: { path: { chainId: String(chainId), tokenId } },
  });

  if (!response.ok) throw requestFailed(response);

  return agentReputationResponseSchema.parse(data);
}

export async function fetchNetworkStats(chainId: number): Promise<NetworkStats> {
  const { data, response } = await client.GET('/api/networks/{chainId}/stats', {
    params: { path: { chainId: String(chainId) } },
  });

  if (!response.ok) throw requestFailed(response);

  return networkStatsSchema.parse(data);
}

export async function fetchReputationSpec(): Promise<ReputationSpec> {
  const { data, response } = await client.GET('/api/reputation/spec');

  if (!response.ok) throw requestFailed(response);

  return reputationSpecSchema.parse(data);
}

export type { AgentsQuery };
