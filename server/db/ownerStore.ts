import { z } from 'zod';
import { ownerDirectorySchema, type OwnerDirectory, type OwnerQuery } from '../../shared/schemas';
import type { QueryParam, Sql } from './client';
import { chainScope } from './queryScope';

/** Newest agents read per chain before owners are counted. */
const DEFAULT_WINDOW = 300;

/** A window can hold at most one owner per agent; this keeps the page bounded. */
const OWNER_LIMIT = 10_000;

const ownerRowSchema = z.object({
  owner: z.string(),
  agents: z.coerce.number().int().min(0),
  chain_id: z.coerce.number().int(),
  chain_agents: z.coerce.number().int().min(0),
  latest: z.string().regex(/^\d+$/),
});

const resultSchema = z.object({
  scanned: z.coerce.number().int().min(0),
  total: z.coerce.number().int().min(0),
  items: z.array(ownerRowSchema),
});

type OwnerRow = z.infer<typeof ownerRowSchema>;

const SELECT = `WITH scoped AS (
    SELECT chain_id, token_id, owner,
           ROW_NUMBER() OVER (
             PARTITION BY chain_id
             ORDER BY registered_at DESC NULLS LAST, token_id DESC
           ) AS recency
    FROM agents
    WHERE %WHERE%
  ),
  windowed AS (
    SELECT chain_id, token_id, owner FROM scoped WHERE recency <= $%WINDOW%
  ),
  per_chain AS (
    SELECT owner, chain_id, COUNT(*)::int AS chain_agents, MAX(token_id) AS latest
    FROM windowed
    GROUP BY owner, chain_id
  ),
  per_owner AS (
    SELECT owner, SUM(chain_agents)::int AS agents
    FROM per_chain
    GROUP BY owner
  ),
  page_owners AS (
    SELECT owner, agents FROM per_owner
    ORDER BY agents DESC, owner ASC
    LIMIT $%LIMIT%
  )
  SELECT
    (SELECT COUNT(*)::int FROM windowed) AS scanned,
    (SELECT COUNT(*)::int FROM per_owner) AS total,
    COALESCE((
      SELECT json_agg(entry ORDER BY entry.agents DESC, entry.owner ASC,
          entry.chain_agents DESC, entry.chain_id ASC)
      FROM (
        SELECT p.owner, p.agents, pc.chain_id, pc.chain_agents, pc.latest::text AS latest
        FROM page_owners p
        JOIN per_chain pc ON pc.owner = p.owner
      ) entry
    ), '[]'::json) AS items`;

function toDirectory(rows: OwnerRow[], total: number, scanned: number): OwnerDirectory {
  const byOwner = new Map<string, OwnerDirectory['items'][number]>();

  for (const row of rows) {
    let entry = byOwner.get(row.owner);

    if (!entry) {
      entry = {
        owner: row.owner,
        agents: row.agents,
        chainIds: [],
        latest: { chainId: row.chain_id, tokenId: row.latest },
      };
      byOwner.set(row.owner, entry);
    }

    entry.chainIds.push(row.chain_id);
  }

  return ownerDirectorySchema.parse({
    items: [...byOwner.values()],
    total,
    scanned,
    hasMore: total > OWNER_LIMIT,
  });
}

export type OwnerStore = {
  listOwners(query: OwnerQuery): Promise<OwnerDirectory>;
};

export function createOwnerStore(db: Sql): OwnerStore {
  return {
    async listOwners(query: OwnerQuery): Promise<OwnerDirectory> {
      const params: QueryParam[] = [];

      const clauses = [
        'burned = FALSE',
        'owner IS NOT NULL',
        ...chainScope(query, 'chain_id', params),
      ];

      const windowAt = params.length + 1;
      params.push(query.window ?? DEFAULT_WINDOW);
      const limitAt = params.length + 1;
      params.push(OWNER_LIMIT);

      const sql = SELECT.replace('%WHERE%', clauses.join(' AND '))
        .replace('%WINDOW%', String(windowAt))
        .replace('%LIMIT%', String(limitAt));

      const rows = await db.query(sql, params);
      const result = resultSchema.parse(rows[0] ?? { scanned: 0, total: 0, items: [] });

      return toDirectory(result.items, result.total, result.scanned);
    },
  };
}
