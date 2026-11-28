import { getAddress } from 'viem';
import type { AgentDetailResponse } from '@shared/reputationSchemas';
import type { AgentDetail, Feedback, RegistrationFile } from '../../../shared/lib/explorer';

function serviceOf(service: AgentDetailResponse['services'][number]) {
  if (service.version) {
    return { name: service.name, endpoint: service.endpoint, version: service.version };
  }

  return { name: service.name, endpoint: service.endpoint };
}

function fileOf(detail: AgentDetailResponse): RegistrationFile | null {
  if (detail.name === null && detail.description === null && detail.services.length === 0) {
    return null;
  }

  const file: RegistrationFile = {
    services: detail.services.map(serviceOf),
    supportedTrust: [...detail.supportedTrust],
    raw: {
      name: detail.name,
      description: detail.description,
      image: detail.imageUrl,
      services: detail.services,
    },
  };

  if (detail.name) file.name = detail.name;

  if (detail.description) file.description = detail.description;

  if (detail.imageUrl) file.image = detail.imageUrl;

  if (detail.active !== null) file.active = detail.active;

  if (detail.x402) file.x402Support = true;

  if (detail.version) file.version = detail.version;

  return file;
}

function feedbackOf(row: AgentDetailResponse['feedback'][number]): Feedback {
  const item: Feedback = {
    client: getAddress(row.client),
    index: row.index,
    value: row.value,
    revoked: row.revoked,
    responses: row.responses.map((response) => {
      const mapped: NonNullable<Feedback['responses']>[number] = {
        responder: getAddress(response.responder),
      };

      if (response.uri) mapped.uri = response.uri;

      if (response.createdAt !== null) mapped.createdAt = response.createdAt;

      return mapped;
    }),
  };

  if (row.tag1) item.tag1 = row.tag1;

  if (row.tag2) item.tag2 = row.tag2;

  if (row.endpoint) item.endpoint = row.endpoint;

  if (row.feedbackURI) item.feedbackURI = row.feedbackURI;

  if (row.createdAt !== null) item.createdAt = row.createdAt;

  return item;
}

/** Indexed detail, with registration fields already parsed so the page skips a second fetch. */
export function agentFromIndex(detail: AgentDetailResponse): AgentDetail {
  const agent: AgentDetail = {
    chainId: detail.chainId,
    tokenId: BigInt(detail.tokenId),
    owner: detail.owner ? getAddress(detail.owner) : null,
    agentURI: detail.agentUri,
    agentWallet: detail.agentWallet ? getAddress(detail.agentWallet) : null,
    totalFeedback: detail.feedbackCount,
    file: fileOf(detail),
    reputation: null,
    feedback: detail.feedback.map(feedbackOf),
  };

  if (detail.registeredAt !== null) agent.createdAt = detail.registeredAt;

  return agent;
}
