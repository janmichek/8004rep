import { z } from 'zod';
import { agentPageSchema, type Agent, type AgentPage, type AgentsQuery } from '../shared/schemas';

/**
 * The list proxy's upstream: 8004scan's public API. It is CORS-open and
 * keyless, but the browser should not be the one spending its rate limit.
 */
const SCAN_API = 'https://8004scan.io/api/v1/public/agents';
const TIMEOUT_MS = 10_000;
const DEFAULT_PAGE_SIZE = 25;
const ID_BATCH = 8;

const SORT_BY = {
  registered: 'created_at',
  score: 'total_score',
  feedback: 'total_feedbacks',
  tokenId: 'created_at',
} as const;

/** The slice of one 8004scan row the list needs; unknown fields are ignored. */
const scanAgentRowSchema = z.object({
  chain_id: z.number().int(),
  token_id: z.union([
    z.string().regex(/^\d+$/),
    z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  ]),
  owner_address: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  supported_protocols: z.array(z.string()).nullable().optional(),
  x402_supported: z.boolean().nullable().optional(),
  total_score: z.number().nullable().optional(),
  average_score: z.number().nullable().optional(),
  total_feedbacks: z.number().nullable().optional(),
  is_testnet: z.boolean().nullable().optional(),
  created_at: z.string().nullable().optional(),
});

const scanPageSchema = z.object({
  success: z.literal(true),
  data: z.array(z.unknown()),
  meta: z
    .object({
      pagination: z
        .object({
          total: z.number().nullable().optional(),
          hasMore: z.boolean().nullable().optional(),
        })
        .nullable()
        .optional(),
    })
    .nullable()
    .optional(),
});

const scanDetailSchema = z.object({
  success: z.literal(true),
  data: z.unknown(),
});

type ScanAgentRow = z.infer<typeof scanAgentRowSchema>;

/** An upstream failure the route can map back to a status and Retry-After header. */
export class ScanUpstreamError extends Error {
  readonly status: number;
  readonly retryAfter: string | undefined;

  constructor(message: string, status: number, retryAfter?: string) {
    super(message);
    this.name = 'ScanUpstreamError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function addText(agent: Agent, key: 'name' | 'description' | 'imageUrl', value?: string | null) {
  if (value) agent[key] = value;
}

/** Maps a parsed upstream row onto the list contract. The score is 8004scan's, not rep-1.0. */
export function toAgent(row: ScanAgentRow): Agent {
  const created = row.created_at ? Date.parse(row.created_at) : Number.NaN;
  const feedbackCount = row.total_feedbacks ?? 0;
  const score = row.total_score ?? null;

  const agent: Agent = {
    chainId: row.chain_id,
    tokenId: String(row.token_id),
    owner: row.owner_address ?? null,
    protocols: row.supported_protocols ?? [],
    x402: row.x402_supported === true,
    score,
    ciLow: null,
    ciHigh: null,
    confidence: 'low',
    unrated: feedbackCount === 0 && score === null,
    rawAverage: row.average_score ?? null,
    ratedRows: feedbackCount,
    uniqueWallets: 0,
    feedbackCount,
    formulaVersion: 'rep-1.0',
    testnet: row.is_testnet === true,
  };

  addText(agent, 'name', row.name);
  addText(agent, 'description', row.description);
  addText(agent, 'imageUrl', row.image_url);

  if (Number.isFinite(created)) agent.createdAt = Math.floor(created / 1000);

  return agent;
}

function pageFromRows(rows: readonly unknown[], total: number, hasMore: boolean): AgentPage {
  const items = rows.flatMap((row) => {
    const parsed = scanAgentRowSchema.safeParse(row);

    return parsed.success ? [toAgent(parsed.data)] : [];
  });

  return agentPageSchema.parse({ items, total, hasMore });
}

function readRetryAfter(response: Response): string | undefined {
  const value = response.headers.get('retry-after')?.trim();

  return value !== undefined && /^\d{1,6}$/.test(value) ? value : undefined;
}

async function scanGet(url: string): Promise<Response> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });

  if (!response.ok) {
    throw new ScanUpstreamError(
      `8004scan answered ${response.status}`,
      response.status,
      readRetryAfter(response)
    );
  }

  return response;
}

function idPairs(ids: string): { chainId: number; tokenId: string }[] {
  return ids.split(',').flatMap((part) => {
    const [chainRaw, tokenId] = part.split(':');

    if (chainRaw === undefined || tokenId === undefined || !/^\d+$/.test(chainRaw)) return [];

    if (!/^\d+$/.test(tokenId)) return [];

    return [{ chainId: Number(chainRaw), tokenId }];
  });
}

async function fetchOne(chainId: number, tokenId: string): Promise<Agent | undefined> {
  const response = await scanGet(`${SCAN_API}/${chainId}/${tokenId}`);
  const parsed = scanDetailSchema.safeParse(await response.json().catch(() => null));

  if (!parsed.success) return undefined;

  const row = scanAgentRowSchema.safeParse(parsed.data.data);

  return row.success ? toAgent(row.data) : undefined;
}

async function fetchByIds(ids: string): Promise<AgentPage> {
  const pairs = idPairs(ids);
  const items: Agent[] = [];

  for (let start = 0; start < pairs.length; start += ID_BATCH) {
    const batch = pairs.slice(start, start + ID_BATCH);
    const rows = await Promise.all(batch.map((pair) => fetchOne(pair.chainId, pair.tokenId)));

    for (const row of rows) {
      if (row) items.push(row);
    }
  }

  return agentPageSchema.parse({ items, total: items.length, hasMore: false });
}

function listUrl(query: AgentsQuery): string {
  const params = new URLSearchParams({
    page: String((query.page ?? 0) + 1),
    limit: String(query.pageSize ?? DEFAULT_PAGE_SIZE),
    sortBy: SORT_BY[query.sort ?? 'registered'],
    sortOrder: query.order ?? 'desc',
  });

  if (query.q) params.set('search', query.q);

  if (query.chain !== undefined) params.set('chainId', String(query.chain));

  if (query.env) params.set('isTestnet', String(query.env === 'testnet'));

  return `${SCAN_API}?${params.toString()}`;
}

/** Sorted, paginated agents from 8004scan, validated against the shared contract. */
export async function fetchAgentPage(query: AgentsQuery): Promise<AgentPage> {
  if (query.ids) return fetchByIds(query.ids);

  const response = await scanGet(listUrl(query));
  const parsed = scanPageSchema.safeParse(await response.json().catch(() => null));

  if (!parsed.success) throw new Error('8004scan returned an unexpected agent list');

  const pagination = parsed.data.meta?.pagination;

  return pageFromRows(
    parsed.data.data,
    pagination?.total ?? parsed.data.data.length,
    pagination?.hasMore === true
  );
}
