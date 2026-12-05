import { z } from 'zod';

import { pageQueryFields } from './pageQuery';

export {
  agentDetailResponseSchema,
  agentReputationResponseSchema,
  reputationSpecSchema,
  type AgentDetailResponse,
  type AgentReputationResponse,
  type ReputationSpec,
} from './reputationSchemas';

export {
  reviewerPageSchema,
  reviewerQueryFields,
  reviewerQuerySchema,
  type ReviewerPagePayload,
  type ReviewerQueryParams,
} from './reviewerSchemas';

// wires what the API sends and frontend can trust.
// types are derived from the schemas, so they can't drift.
// `bun run api:generate` turns these into shared/openapi.json and the typed client.
const avatarColorSchema = z.enum(['gray', 'orange', 'iris', 'blue', 'teal']);
const confidenceSchema = z.enum(['low', 'medium', 'high']);
const addressSchema = z.string().regex(/^0x[0-9a-fA-F]{40}$/);
const hexSchema = z.string().regex(/^0x[0-9a-fA-F]*$/);
const tokenIdSchema = z.string().regex(/^\d+$/);

const agentSchema = z.object({
  chainId: z.number().int(),
  tokenId: z.string().regex(/^\d+$/),
  name: z.string().optional(),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  owner: z.string().nullable(),
  protocols: z.array(z.string()),
  x402: z.boolean(),
  /** 0–100 `rep-1.0` filtered score; null when unrated. */
  score: z.number().nullable(),
  ciLow: z.number().nullable(),
  ciHigh: z.number().nullable(),
  confidence: confidenceSchema,
  unrated: z.boolean(),
  rawAverage: z.number().nullable(),
  ratedRows: z.number().int().min(0),
  uniqueWallets: z.number().int().min(0),
  feedbackCount: z.number().int().min(0),
  formulaVersion: z.literal('rep-1.0'),
  /** Unix seconds. */
  createdAt: z.number().int().optional(),
  testnet: z.boolean(),
});

export const agentPageSchema = z.object({
  items: z.array(agentSchema),
  total: z.number().int().min(0),
  hasMore: z.boolean(),
});

/** Sorts the list endpoint can run; the values are the UI's column names. */
const agentSortSchema = z.enum(['registered', 'score', 'feedback', 'tokenId']);

/** One entry per `/api/agents` query parameter; the OpenAPI generator reads this object. */
export const agentQueryFields = {
  q: z.string().trim().min(1).max(200).optional(),
  chain: z.coerce.number().int().positive().optional(),
  env: z.enum(['mainnet', 'testnet']).optional(),
  sort: agentSortSchema.optional(),
  order: z.enum(['asc', 'desc']).optional(),
  /** Zero-based; the client's page cursor. */
  page: z.coerce.number().int().min(0).max(10_000).optional(),
  pageSize: z.coerce.number().int().min(1).max(100).optional(),
  /** Only agents with a `rep-1.0` score. */
  ratedOnly: z.stringbool().optional(),
  /** Comma-separated `chainId:tokenId` batch lookup for starred/pinned rows. */
  ids: z.string().max(4000).optional(),
};

export const agentsQuerySchema = z.object(agentQueryFields);

/** One feedback row of the cross-agent feed. */
const feedbackEventSchema = z.object({
  chainId: z.number().int(),
  tokenId: tokenIdSchema,
  client: addressSchema,
  index: z.number().int().min(0),
  value: z.number(),
  tag1: z.string().optional(),
  tag2: z.string().optional(),
  endpoint: z.string().optional(),
  feedbackURI: z.string().optional(),
  revoked: z.boolean(),
  createdAt: z.number().int(),
  txHash: hexSchema.optional(),
  agentName: z.string().optional(),
  agentOwner: addressSchema.optional(),
  agentWallet: addressSchema.optional(),
});

export const feedbackPageSchema = z.object({
  items: z.array(feedbackEventSchema),
  hasMore: z.boolean(),
});

/** One entry per `/api/feedbacks` query parameter. */
export const feedbackQueryFields = pageQueryFields(250);

export const feedbackQuerySchema = z.object(feedbackQueryFields);

const ownerEntrySchema = z.object({
  owner: addressSchema,
  agents: z.number().int().min(0),
  chainIds: z.array(z.number().int()),
  latest: z.object({ chainId: z.number().int(), tokenId: tokenIdSchema }),
});

export const ownerDirectorySchema = z.object({
  items: z.array(ownerEntrySchema),
  total: z.number().int().min(0),
  /** Agents counted in scope: the newest window or the whole directory. */
  scanned: z.number().int().min(0),
  hasMore: z.boolean(),
});

/** One entry per `/api/owners` query parameter. */
export const ownerQueryFields = {
  env: z.enum(['mainnet', 'testnet']).optional(),
  chain: z.coerce.number().int().positive().optional(),
  /** Newest agents read per chain before owners are counted. */
  window: z.coerce.number().int().min(1).max(1000).optional(),
};

export const ownerQuerySchema = z.object(ownerQueryFields);

/** One entry per `/api/owners/directory` query parameter. */
export const ownerDirectoryQueryFields = pageQueryFields(100);

export const ownerDirectoryQuerySchema = z.object(ownerDirectoryQueryFields);

export const networkSchema = z.object({
  code: z.string(),
  name: z.string(),
  shortName: z.string(),
  slug: z.string(),
  symbol: z.string(),
  color: avatarColorSchema,
  chainId: z.number(),
  testnet: z.boolean(),
  lastIndexedBlock: z.number().int().nullable(),
  syncStatus: z.enum(['idle', 'syncing', 'ok', 'error']),
  syncedAt: z.number().int().nullable(),
  /** Chain head observed on the last successful indexer pass. */
  headBlock: z.number().int().nullable().default(null),
  /** headBlock − lastIndexedBlock, when both are known. */
  lagBlocks: z.number().int().nullable().default(null),
  /** True when the cursor is ok and lag is inside the catch-up threshold. */
  indexed: z.boolean().default(false),
});

export const networkStatsSchema = z.object({
  chainId: z.number().int(),
  totalAgents: z.number().int().min(0),
  ratedAgents: z.number().int().min(0),
  totalFeedback: z.number().int().min(0),
  feedback30d: z.number().int().min(0),
  lastIndexedBlock: z.number().int().nullable(),
  syncedAt: z.number().int().nullable(),
});

const probeErrorSchema = z.enum([
  'bad-url',
  'url-too-long',
  'blocked-url',
  'unreachable',
  'bad-redirect',
  'too-many-redirects',
]);

/** Result of `GET /api/probe`. Upstream failures stay 200 with `ok: false`. */
export const probeResultSchema = z.object({
  ok: z.boolean(),
  status: z.number().int().nullable(),
  latencyMs: z.number().int().nullable(),
  contentType: z.string().nullable(),
  finalUrl: z.string(),
  checkedAt: z.number().int(),
  error: probeErrorSchema.optional(),
});

/** Query for `GET /api/fetch-json`, which relays one public JSON document. */
export const fetchJsonQueryFields = {
  url: z.string(),
};

export type Agent = z.infer<typeof agentSchema>;

export type AgentPage = z.infer<typeof agentPageSchema>;

export type AgentsQuery = z.infer<typeof agentsQuerySchema>;

export type FeedbackEventRow = z.infer<typeof feedbackEventSchema>;

export type FeedbackPagePayload = z.infer<typeof feedbackPageSchema>;

export type FeedbackQueryParams = z.infer<typeof feedbackQuerySchema>;

export type OwnerEntryRow = z.infer<typeof ownerEntrySchema>;

export type OwnerDirectory = z.infer<typeof ownerDirectorySchema>;

export type OwnerQuery = z.infer<typeof ownerQuerySchema>;

export type OwnerDirectoryQuery = z.infer<typeof ownerDirectoryQuerySchema>;

export type Network = z.infer<typeof networkSchema>;

export type NetworkStats = z.infer<typeof networkStatsSchema>;

export type ProbeResult = z.infer<typeof probeResultSchema>;
