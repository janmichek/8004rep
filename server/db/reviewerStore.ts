import { getAddress } from 'viem';
import { z } from 'zod';
import { buildReviewerProfile, type ReviewerRow } from '../../shared/reviewers';
import {
  reviewerPageSchema,
  type ReviewerPagePayload,
  type ReviewerQueryParams,
} from '../../shared/schemas';
import type { QueryParam, Sql } from './client';
import { chainScope } from './queryScope';

const DEFAULT_PAGE_SIZE = 25;

const pageRowSchema = z.object({
  address: z.string(),
  reviews: z.coerce.number().int().min(0),
  agents: z.coerce.number().int().min(0),
  chain_ids: z.array(z.coerce.number().int()),
});

const totalRowSchema = z.object({
  total: z.coerce.number().int().min(0),
  reviews: z.coerce.number().int().min(0),
});

const feedbackRowSchema = z.object({
  client_address: z.string(),
  chain_id: z.coerce.number().int(),
  token_id: z.union([z.string(), z.number()]).transform(String),
  value_scaled: z.coerce.number(),
  tag1: z.string().nullable(),
  revoked: z.boolean(),
  created_at: z.coerce.number().int(),
});

const PAGE = `SELECT f.client_address AS address,
    COUNT(*)::int AS reviews,
    COUNT(DISTINCT (f.chain_id, f.token_id))::int AS agents,
    array_agg(DISTINCT f.chain_id) AS chain_ids
  FROM feedbacks f
  %WHERE%
  GROUP BY f.client_address
  ORDER BY COUNT(*) DESC, f.client_address ASC
  LIMIT $%LIMIT% OFFSET $%OFFSET%`;

const TOTAL = `SELECT COUNT(DISTINCT f.client_address)::int AS total,
    COUNT(*)::int AS reviews
  FROM feedbacks f
  %WHERE%`;

const ROWS = `SELECT f.client_address, f.chain_id, f.token_id, f.value_scaled, f.tag1,
    f.revoked, f.created_at
  FROM feedbacks f
  %WHERE% %AND% f.client_address = ANY($%CLIENTS%)
  ORDER BY f.client_address ASC, f.chain_id ASC, f.token_id ASC, f.feedback_index ASC`;

function whereClause(query: ReviewerQueryParams, params: QueryParam[]): string {
  const clauses = chainScope(query, 'f.chain_id', params);

  return clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
}

function toReviewerRows(rows: object[]): Map<string, ReviewerRow[]> {
  const grouped = new Map<string, ReviewerRow[]>();

  for (const raw of rows) {
    const row = feedbackRowSchema.parse(raw);
    const key = row.client_address.toLowerCase();
    const list = grouped.get(key) ?? [];

    const reviewerRow: ReviewerRow = {
      client: getAddress(row.client_address),
      tokenId: BigInt(row.token_id),
      chainId: row.chain_id,
      value: row.value_scaled,
      revoked: row.revoked,
      createdAt: row.created_at,
    };

    if (row.tag1) reviewerRow.tag1 = row.tag1;

    list.push(reviewerRow);
    grouped.set(key, list);
  }

  return grouped;
}

export type ReviewerStore = {
  listReviewers(query: ReviewerQueryParams): Promise<ReviewerPagePayload>;
};

export function createReviewerStore(db: Sql): ReviewerStore {
  return {
    async listReviewers(query: ReviewerQueryParams): Promise<ReviewerPagePayload> {
      const page = query.page ?? 0;
      const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
      const pageParams: QueryParam[] = [];
      const pageWhere = whereClause(query, pageParams);
      const limitAt = pageParams.length + 1;
      const offsetAt = pageParams.length + 2;

      const pageSql = PAGE.replace('%WHERE%', pageWhere)
        .replace('%LIMIT%', String(limitAt))
        .replace('%OFFSET%', String(offsetAt));

      const totalParams: QueryParam[] = [];
      const totalWhere = whereClause(query, totalParams);
      const totalSql = TOTAL.replace('%WHERE%', totalWhere);

      const [pageRows, totalRows] = await Promise.all([
        db.query(pageSql, [...pageParams, pageSize, page * pageSize]),
        db.query(totalSql, totalParams),
      ]);

      const total = totalRowSchema.parse(totalRows[0] ?? { total: 0, reviews: 0 });
      const items = pageRows.map((raw) => pageRowSchema.parse(raw));

      if (items.length === 0) {
        return reviewerPageSchema.parse({
          items: [],
          total: total.total,
          reviews: total.reviews,
          hasMore: page * pageSize < total.total,
        });
      }

      const rowParams: QueryParam[] = [];
      const rowWhere = whereClause(query, rowParams);
      const clientsAt = rowParams.length + 1;

      const rowSql = ROWS.replace('%WHERE%', rowWhere)
        .replace('%AND%', rowWhere === '' ? 'WHERE' : 'AND')
        .replace('%CLIENTS%', String(clientsAt));

      const rows = await db.query(rowSql, [...rowParams, items.map((item) => item.address)]);

      const grouped = toReviewerRows(rows);

      const itemsWithFlags = items.map((item) => {
        const address = getAddress(item.address);

        const profile = buildReviewerProfile(
          address,
          grouped.get(item.address.toLowerCase()) ?? []
        );

        return {
          address,
          reviews: item.reviews,
          agents: item.agents,
          ratingAverage: profile.ratingAverage,
          chainIds: item.chain_ids.toSorted((left, right) => left - right),
          flags: profile.labels,
        };
      });

      return reviewerPageSchema.parse({
        items: itemsWithFlags,
        total: total.total,
        reviews: total.reviews,
        hasMore: page * pageSize + items.length < total.total,
      });
    },
  };
}
