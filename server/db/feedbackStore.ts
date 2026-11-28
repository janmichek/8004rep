import { z } from 'zod';
import {
  feedbackPageSchema,
  type FeedbackEventRow,
  type FeedbackPagePayload,
  type FeedbackQueryParams,
} from '../../shared/schemas';
import type { QueryParam, Sql } from './client';
import { chainScope } from './queryScope';

const rowSchema = z.object({
  chain_id: z.coerce.number().int(),
  token_id: z.union([z.string(), z.number()]).transform(String),
  client_address: z.string(),
  feedback_index: z.coerce.number().int().min(0),
  value_scaled: z.coerce.number(),
  tag1: z.string().nullable(),
  tag2: z.string().nullable(),
  endpoint: z.string().nullable(),
  feedback_uri: z.string().nullable(),
  revoked: z.boolean(),
  created_at: z.coerce.number().int(),
  tx_hash: z.string(),
  agent_name: z.string().nullable(),
  owner: z.string().nullable(),
  agent_wallet: z.string().nullable(),
});

type Row = z.infer<typeof rowSchema>;

const SELECT = `SELECT f.chain_id, f.token_id, f.client_address, f.feedback_index, f.value_scaled,
    f.tag1, f.tag2, f.endpoint, f.feedback_uri, f.revoked, f.created_at, f.tx_hash,
    a.name AS agent_name, a.owner, a.agent_wallet
  FROM feedbacks f
  LEFT JOIN agents a ON a.chain_id = f.chain_id AND a.token_id = f.token_id`;

const ORDER = 'ORDER BY f.created_at DESC, f.block_number DESC, f.log_index DESC, f.chain_id DESC';

export type FeedbackStore = {
  listFeedback(query: FeedbackQueryParams): Promise<FeedbackPagePayload>;
};

function eventOf(row: Row): FeedbackEventRow {
  const item: FeedbackEventRow = {
    chainId: row.chain_id,
    tokenId: row.token_id,
    client: row.client_address,
    index: row.feedback_index,
    value: row.value_scaled,
    revoked: row.revoked,
    createdAt: row.created_at,
    txHash: row.tx_hash,
  };

  if (row.tag1) item.tag1 = row.tag1;

  if (row.tag2) item.tag2 = row.tag2;

  if (row.endpoint) item.endpoint = row.endpoint;

  if (row.feedback_uri) item.feedbackURI = row.feedback_uri;

  if (row.agent_name) item.agentName = row.agent_name;

  if (row.owner) item.agentOwner = row.owner;

  if (row.agent_wallet) item.agentWallet = row.agent_wallet;

  return item;
}

function whereClause(query: FeedbackQueryParams, params: QueryParam[]): string {
  const clauses = chainScope(query, 'f.chain_id', params);

  return clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
}

export function createFeedbackStore(db: Sql): FeedbackStore {
  return {
    async listFeedback(query: FeedbackQueryParams): Promise<FeedbackPagePayload> {
      const page = query.page ?? 0;
      const pageSize = query.pageSize ?? 100;
      const params: QueryParam[] = [];
      const where = whereClause(query, params);
      const limit = params.length + 1;
      const offset = params.length + 2;

      const rows = await db.query(`${SELECT} ${where} ${ORDER} LIMIT $${limit} OFFSET $${offset}`, [
        ...params,
        pageSize + 1,
        page * pageSize,
      ]);

      const items = rows.slice(0, pageSize).map((row) => eventOf(rowSchema.parse(row)));

      return feedbackPageSchema.parse({ items, hasMore: rows.length > pageSize });
    },
  };
}
