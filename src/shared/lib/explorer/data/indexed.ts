/** One agent as the owned API lists it; the UI compares `tokenId` as a bigint. */
export type IndexedAgent = {
  chainId: number;
  tokenId: bigint;
  name?: string;
  description?: string;
  imageUrl?: string;
  owner: string | null;
  protocols: string[];
  x402: boolean;
  /** 0–100 `rep-1.0` filtered score; null when unrated. */
  score: number | null;
  ciLow: number | null;
  ciHigh: number | null;
  confidence: 'low' | 'medium' | 'high';
  unrated: boolean;
  rawAverage: number | null;
  ratedRows: number;
  uniqueWallets: number;
  feedbackCount: number;
  formulaVersion: 'rep-1.0';
  /** Unix seconds. */
  createdAt?: number;
  testnet: boolean;
};

export type IndexedAgentPage = { items: IndexedAgent[]; total: number; hasMore: boolean };

import { getAddress, type Address } from 'viem';
import type { AgentDetailResponse, AgentReputationResponse } from '@shared/schemas';
import type { Feedback, FeedbackResponse, RegistrationFile, Service } from './types';
import type { AgentDetail } from './types';
import type { TagScale } from '@shared/reputation';

/** A valid address from the index, or null when the stored value is malformed. */
function toAddress(value: string | null): Address | null {
  if (!value) return null;

  try {
    return getAddress(value);
  } catch {
    return null;
  }
}

function toResponse(
  row: AgentDetailResponse['feedback'][number]['responses'][number]
): FeedbackResponse | null {
  const responder = toAddress(row.responder);

  if (!responder) return null;

  return {
    responder,
    ...(row.uri ? { uri: row.uri } : {}),
    ...(row.createdAt !== null ? { createdAt: row.createdAt } : {}),
    ...(row.txHash ? { txHash: row.txHash as `0x${string}` } : {}),
  };
}

function toFeedback(row: AgentDetailResponse['feedback'][number]): Feedback | null {
  const client = toAddress(row.client);

  if (!client) return null;
  const responses = row.responses.flatMap((response) => toResponse(response) ?? []);

  return {
    client,
    index: row.index,
    value: row.value,
    revoked: row.revoked,
    ...(row.tag1 ? { tag1: row.tag1 } : {}),
    ...(row.tag2 ? { tag2: row.tag2 } : {}),
    ...(row.endpoint ? { endpoint: row.endpoint } : {}),
    ...(row.createdAt !== null ? { createdAt: row.createdAt } : {}),
    ...(row.feedbackURI ? { feedbackURI: row.feedbackURI } : {}),
    ...(row.txHash ? { txHash: row.txHash as `0x${string}` } : {}),
    ...(responses.length ? { responses } : {}),
  };
}

function registrationFile(detail: AgentDetailResponse): RegistrationFile | undefined {
  const hasCopy = Boolean(
    detail.name || detail.description || detail.imageUrl || detail.services.length
  );

  if (!hasCopy && detail.active === null && detail.supportedTrust.length === 0) return undefined;

  const file: RegistrationFile = {
    services: detail.services.map((service) => {
      const row: Service = { name: service.name, endpoint: service.endpoint };

      if (service.version) row.version = service.version;

      return row;
    }),
    supportedTrust: detail.supportedTrust,
    x402Support: detail.x402,
    raw: {
      name: detail.name,
      description: detail.description,
      image: detail.imageUrl,
      services: detail.services,
      active: detail.active,
      x402Support: detail.x402,
      supportedTrust: detail.supportedTrust,
    },
  };

  if (detail.name) file.name = detail.name;

  if (detail.description) file.description = detail.description;

  if (detail.imageUrl) file.image = detail.imageUrl;

  if (detail.active !== null) file.active = detail.active;

  if (detail.version) file.version = detail.version;

  return file;
}

type IndexedDetail = {
  agent: AgentDetail;
  tagScales: Record<string, TagScale>;
  report?: AgentReputationResponse;
};

/** Maps the owned detail payload onto the shape the explorer tabs already use. */
export function indexToAgent(detail: AgentDetailResponse): IndexedDetail {
  const feedback = detail.feedback.flatMap((row) => toFeedback(row) ?? []);

  const agent: AgentDetail = {
    chainId: detail.chainId,
    tokenId: BigInt(detail.tokenId),
    owner: toAddress(detail.owner),
    agentWallet: toAddress(detail.agentWallet),
    agentURI: detail.agentUri,
    reputation: null,
    feedback,
    totalFeedback: detail.feedbackCount,
  };

  if (detail.registeredAt !== null) agent.createdAt = detail.registeredAt;

  const file = registrationFile(detail);

  if (file) agent.file = file;

  return { agent, tagScales: detail.tagScales };
}
