import { z } from 'zod';
import { scatterResponses } from './agentRows';
import type { ScoreFeedbackRow } from '../indexer/scorer';
import type { Sql } from './client';
import { feedbackRowSchema, selfRowSchema } from './rowSchemas';

const CHAIN_FEEDBACK = `SELECT f.chain_id, f.token_id, f.client_address, f.feedback_index, f.endpoint,
    f.feedback_uri, f.value_scaled, f.tag1, f.tag2, f.revoked, f.created_at, f.tx_hash,
    a.owner, a.agent_wallet
  FROM feedbacks f
  JOIN agents a ON a.chain_id = f.chain_id AND a.token_id = f.token_id
  WHERE f.chain_id = $1`;

const AGENT_FEEDBACK = `${CHAIN_FEEDBACK} AND f.token_id = $2`;

const RESPONSES = `SELECT chain_id, token_id, client_address, feedback_index, responder,
    response_uri, created_at, tx_hash
  FROM feedback_responses
  WHERE chain_id = $1 AND token_id = $2
  ORDER BY block_number, log_index`;

const AGENT_FEEDBACK_MANY = `${CHAIN_FEEDBACK} AND f.token_id::text = ANY($2)`;

const RESPONSES_MANY = `SELECT chain_id, token_id, client_address, feedback_index, responder,
    response_uri, created_at, tx_hash
  FROM feedback_responses
  WHERE chain_id = $1 AND token_id::text = ANY($2)
  ORDER BY block_number, log_index`;

function feedbackRow(parsed: z.infer<typeof feedbackRowSchema>): ScoreFeedbackRow {
  return {
    chainId: parsed.chain_id,
    tokenId: parsed.token_id,
    client: parsed.client_address,
    feedbackIndex: parsed.feedback_index.toString(),
    endpoint: parsed.endpoint,
    feedbackUri: parsed.feedback_uri,
    value: parsed.value_scaled,
    tag1: parsed.tag1,
    tag2: parsed.tag2,
    revoked: parsed.revoked,
    createdAt: Number(parsed.created_at),
    txHash: parsed.tx_hash,
    responses: [],
  };
}

export async function chainFeedback(
  db: Sql,
  chainId: number
): Promise<(ScoreFeedbackRow & { owner: string | null; agentWallet: string | null })[]> {
  const rows = await db.query(CHAIN_FEEDBACK, [chainId]);

  return rows.map((row) => {
    const self = selfRowSchema.parse(row);

    return {
      ...feedbackRow(feedbackRowSchema.parse(row)),
      owner: self.owner,
      agentWallet: self.agent_wallet,
    };
  });
}

function attachResponses(rows: object[], responses: object[]): ScoreFeedbackRow[] {
  const byFeedback = scatterResponses(responses);

  return rows.map((row) => {
    const mapped = feedbackRow(feedbackRowSchema.parse(row));
    const key = `${mapped.tokenId}|${mapped.client}|${mapped.feedbackIndex}`;

    return { ...mapped, responses: byFeedback.get(key) ?? [] };
  });
}

export async function feedbackForAgents(
  db: Sql,
  chainId: number,
  tokenIds: readonly string[]
): Promise<ScoreFeedbackRow[]> {
  if (tokenIds.length === 0) return [];

  const [rows, responses] = await Promise.all([
    db.query(AGENT_FEEDBACK_MANY, [chainId, [...tokenIds]]),
    db.query(RESPONSES_MANY, [chainId, [...tokenIds]]),
  ]);

  return attachResponses(rows, responses);
}

export async function feedbackForAgent(
  db: Sql,
  chainId: number,
  tokenId: string
): Promise<ScoreFeedbackRow[]> {
  const [rows, responses] = await Promise.all([
    db.query(AGENT_FEEDBACK, [chainId, tokenId]),
    db.query(RESPONSES, [chainId, tokenId]),
  ]);

  return attachResponses(rows, responses);
}
