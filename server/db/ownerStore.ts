import { z } from 'zod';
import { catalogChainsOfEnv, CHAIN_CATALOG } from '../../shared/chains';
import {
  ownerDirectorySchema,
  type OwnerDirectory,
  type OwnerDirectoryQuery,
  type OwnerQuery,
} from '../../shared/schemas';
import type { QueryParam, Sql } from './client';

/** Newest agents read per chain before owners are counted. */
const DEFAULT_WINDOW = 300;

/** A window can hold at most one owner per agent; this keeps the page bounded. */
const OWNER_LIMIT = 10_000;

/** Owners per page when the client does not ask for a size. */
const DEFAULT_PAGE_SIZE = 25;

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

const SELECT = `WITH windowed AS (
    SELECT w.chain_id, w.token_id, w.owner
    FROM unnest($1::int[]) AS c(chain_id)
    CROSS JOIN LATERAL (
      SELECT chain_id, token_id, owner
      FROM agents
      WHERE chain_id = c.chain_id AND burned = FALSE AND owner IS NOT NULL
      ORDER BY registered_at DESC NULLS LAST, token_id DESC
      LIMIT $%WINDOW%
    ) w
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

const DIRECTORY_SELECT = `WITH scoped AS (
    SELECT owner, chain_id, COUNT(*)::int AS chain_agents, MAX(token_id) AS latest
    FROM agents
    WHERE chain_id = ANY($1::int[]) AND burned = FALSE AND owner IS NOT NULL
    GROUP BY owner, chain_id
  ),
  per_owner AS (
    SELECT owner, SUM(chain_agents)::int AS agents
    FROM scoped
    GROUP BY owner
  ),
  page_owners AS (
    SELECT owner, agents FROM per_owner
    ORDER BY agents DESC, owner ASC
    LIMIT $2 OFFSET $3
  )
  SELECT
    (SELECT COUNT(*)::int FROM per_owner) AS total,
    (SELECT COALESCE(SUM(chain_agents), 0)::int FROM scoped) AS scanned,
    COALESCE((
      SELECT json_agg(entry ORDER BY entry.agents DESC, entry.owner ASC,
          entry.chain_agents DESC, entry.chain_id ASC)
      FROM (
        SELECT p.owner, p.agents, s.chain_id, s.chain_agents, s.latest::text AS latest
        FROM page_owners p
        JOIN scoped s ON s.owner = p.owner
      ) entry
    ), '[]'::json) AS items`;

function scopeIds(query: OwnerQuery | OwnerDirectoryQuery): number[] {
  const envIds =
    query.env === undefined
      ? CHAIN_CATALOG.map((chain) => chain.chainId)
      : catalogChainsOfEnv(query.env === 'testnet').map((chain) => chain.chainId);

  if (query.chain === undefined) return envIds;

  return envIds.filter((id) => id === query.chain);
}

function emptyDirectory(): OwnerDirectory {
  return ownerDirectorySchema.parse({ items: [], total: 0, scanned: 0, hasMore: false });
}

function toDirectory(
  rows: OwnerRow[],
  total: number,
  scanned: number,
  hasMore: boolean
): OwnerDirectory {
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
    hasMore,
  });
}

export type OwnerStore = {
  listOwners(query: OwnerQuery): Promise<OwnerDirectory>;
  listOwnerDirectory(query: OwnerDirectoryQuery): Promise<OwnerDirectory>;
};

export function createOwnerStore(db: Sql): OwnerStore {
  return {
    async listOwners(query: OwnerQuery): Promise<OwnerDirectory> {
      const ids = scopeIds(query);

      if (ids.length === 0) return emptyDirectory();

      const params: QueryParam[] = [ids];
      const windowAt = params.length + 1;
      params.push(query.window ?? DEFAULT_WINDOW);
      const limitAt = params.length + 1;
      params.push(OWNER_LIMIT);

      const sql = SELECT.replace('%WINDOW%', String(windowAt)).replace('%LIMIT%', String(limitAt));

      const rows = await db.query(sql, params);
      const result = resultSchema.parse(rows[0] ?? { scanned: 0, total: 0, items: [] });

      return toDirectory(result.items, result.total, result.scanned, result.total > OWNER_LIMIT);
    },
    async listOwnerDirectory(query: OwnerDirectoryQuery): Promise<OwnerDirectory> {
      const ids = scopeIds(query);

      if (ids.length === 0) return emptyDirectory();

      const page = query.page ?? 0;
      const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
      const rows = await db.query(DIRECTORY_SELECT, [ids, pageSize, page * pageSize]);
      const result = resultSchema.parse(rows[0] ?? { scanned: 0, total: 0, items: [] });
      const seen = (page + 1) * pageSize;

      return toDirectory(result.items, result.total, result.scanned, seen < result.total);
    },
  };
}
