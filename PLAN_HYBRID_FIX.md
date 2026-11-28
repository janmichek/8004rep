# Hybrid Indexer, Supabase & Frontend Fallback Fix Plan

## Executive Summary

The backend is slow and inaccurate due to concrete structural defects across the indexer loop, database mutations/queries, and frontend wiring—not because Postgres/Supabase cannot be fast. Because you are already running **Supabase**, the highest-leverage architecture is a **Hybrid model**:

1. **Fix the indexer and Supabase query layer** so indexed chains stay fast (sub-200ms reads), accurate, and complete (names, metadata, `rep-1.0` scores, and feedback counts).
2. **Add an explicit chain-freshness contract and automatic fallback** so unindexed, backfilling, errored, or lagging chains (or a temporarily unavailable DB) fall back to the proven live frontend `sourceFor(chain)` path (The Graph subgraphs + viem Multicall3 RPC) instead of showing empty tables, `0` feedback, or `503` errors.
3. **Eliminate split-brain and race conditions** across detail and list views so totals, feeds, and scores always agree.

```mermaid
flowchart LR
  subgraph worker [Indexer Worker]
    Scheduler["Bounded Concurrent Chain Sync"]
    MetaPool["Concurrent Metadata Pool (batch + concurrency)"]
    BatchScorer["Incremental Batch rep-1.0 Scorer"]
  end

  subgraph supa [Supabase PostgreSQL]
    Raw["agents / feedbacks / responses / cursors"]
    Scores["tag_scales / agent_scores"]
  end

  subgraph api [Vercel Node API]
    NetApi["GET /api/networks (freshness + headBlock)"]
    ReadApi["GET /api/agents, /feedbacks, /owners, /reputation"]
  end

  subgraph ui [React SPA Hybrid Router]
    FreshCheck{"Chain synced and fresh?"}
    FastPath["Read Supabase API"]
    LiveFallback["Fallback: sourceFor(chain) Subgraph / RPC"]
  end

  Scheduler --> Raw
  Raw --> MetaPool
  MetaPool --> Raw
  Raw --> BatchScorer
  BatchScorer --> Scores
  Raw --> NetApi
  Raw --> ReadApi
  Scores --> ReadApi
  NetApi --> FreshCheck
  FreshCheck -->|"yes"| FastPath
  FreshCheck -->|"no or 503"| LiveFallback
  ReadApi --> FastPath
```

---

## Root Causes Diagnosed

- **Sequential 35-chain starvation (`server/indexer/run.ts:95-126`)**: One `for (const chain of chains)` loop walks all 29 mainnets + 6 testnets serially; `runMetadataBatch()` and `runScorer()` never execute until every chain completes.
- **Genesis backfill traps (`shared/chainRows/mainnetsB.ts`, `mainnetsC.ts`, `testnets.ts`)**: Six chains have `startBlock: 0n` (SKALE Base, Plasma, Arbitrum Sepolia, Polygon Amoy, Monad Testnet, Mantle Sepolia) with `logRange` as low as `1_000n`, stalling the loop for tens of thousands of RPC calls.
- **RPC throttling on block timestamps (`server/indexer/decodeLogs.ts:6,19-24`)**: Fires up to 32 concurrent `getBlock` calls per chunk without cross-chunk cache persistence or using `log.blockTimestamp` when returned by the RPC, triggering 429s and chunk failures.
- **Metadata starvation (`server/indexer/metadataWorker.ts:150-176`)**: Processes only `20` URIs sequentially per poll with a 15s sleep between polls; agents stay unnamed and unsearchable for hours/days.
- **Scorer memory & N+1 bottleneck (`server/indexer/scorer.ts:84-141`, `server/db/scorerStore.ts:8-35`)**: `rebuildScales` loads every feedback row on the entire chain into memory whenever any agent is dirty, and `scoreAgent` runs 4 sequential SQL round-trips per agent.
- **Data accuracy bugs**:
  - `server/db/mutations.ts:135-171` (`applyFeedback`) omits `ensureAgent(...)`, so feedback for agents registered before `startBlock` is orphaned and dropped by `JOIN agents` in scoring.
  - `server/db/mutations.ts:51-75` (`applyRegistered`) does not mark `score_dirty = TRUE` when `owner` changes or reset `metadata_fetched_at` when `agent_uri` changes.
  - `server/db/agentStore.ts:26-37` reads `feedback_count` only from `LEFT JOIN agent_scores`, showing `0` feedback / `Unrated` and breaking `ratedOnly=true` until scoring completes.
- **Supabase & Vercel bottlenecks**:
  - `server/db/client.ts:39` sets `SERVERLESS_POOL = 1`, serializing `Promise.all([COUNT(*), SELECT ...])` in `server/db/agentStore.ts:90-100` under Vercel's `maxDuration: 10` (`scripts/build-vercel.ts:29`).
  - `server/db/ownerStore.ts:28-66` computes `ROW_NUMBER() OVER (PARTITION BY chain_id ORDER BY registered_at DESC NULLS LAST, token_id DESC)` across all agents on every `/api/owners` request.
  - `server/db/agentStore.ts:91-95` runs a full `COUNT(*)` with `LEFT JOIN agent_scores` on every `/api/agents` page request.
- **Frontend race & split-brain**:
  - `src/pages/agent/ui/useAgentDetail.ts:13-33` does not wait for `indexedQuery.loading`, firing BOTH `/api/agents/:chainId/:tokenId` and slow `sourceFor(chain).getAgent(tokenId)` on every load, then discarding DB metadata in `indexToAgent` (`src/shared/lib/explorer/data/indexed.ts:89-106`) and re-fetching `agentURI` from the browser.
  - `AgentsPage.tsx:11` only detects `unindexed` for a single selected chain, never for `all`, and `NetworkPage` mixes DB totals with a live RPC feed (`src/pages/network/ui/useNetworkFeed.ts:16-50`).

---

## Repo Guardrails

Every code change must continue to pass `bun run validate` (`typecheck`, `lint`, `fmt:check`, `fsd`, `dead-code`, `duplicates`, `api:check`, `build`, `test:coverage`):

- `server/**` and `shared/**`: max 250 lines/file, max 80 lines/function, cyclomatic complexity <= 10, max nesting depth 3, max 4 params per function.
- No `as T` assertions, no `!` non-null assertions, no `.filter().map()` chains, no conditional empty spreads `...(c ? { k } : {})`, no `vi.mock`.
- Maintain 100% line coverage floor on `server/`, `shared/`, and `api/` (`config/coverage-floors.json`).
- After editing `shared/schemas.ts`, run `bun run api:generate` to sync `shared/openapi.json` and `src/shared/api/schema.d.ts`.

---

## Phase 1: Fix Data Accuracy & Ingestion Correctness

Fix every mutation and schema gap that causes missing agents, wrong feedback counts, or stale self-review/metadata state.

### Changes

- **`server/db/mutations.ts`**:
  - Call `await ensureAgent(tx, chainId, mutation.tokenId, mutation.blockNumber)` at the start of `applyFeedback` (matching `applyRevoked`, `applyMetadataSet`, and `applyResponse`).
  - In `applyRegistered`, set `score_dirty = TRUE` when `agents.owner IS DISTINCT FROM EXCLUDED.owner`, and reset `metadata_fetched_at = NULL, metadata_attempts = 0, metadata_retry_after = NULL, metadata_error = NULL` when `agents.agent_uri IS DISTINCT FROM EXCLUDED.agent_uri`.
  - Track a lightweight `feedback_count` counter (or sync it in `applyFeedback` / `applyRevoked` + `unwind`) or compute via indexed aggregate so agents never show `0` feedback before the scorer finishes.
- **New migration `server/db/migrations/0003_accuracy_and_perf.sql`**:
  - Add `raw_feedback_count INTEGER NOT NULL DEFAULT 0` on `agents` (backfilled in the migration from `feedbacks WHERE NOT revoked`) or ensure `agent_scores` gets a baseline row on insert/update, and update `LIST_SELECT` / `DETAIL_SELECT` in `server/db/agentStore.ts` to use `COALESCE(s.feedback_count, a.raw_feedback_count)` so feedback counts and `ratedOnly` are immediately accurate even before scoring finishes.
  - Add missing composite indexes for Supabase query patterns:
    - `agents (burned, registered_at DESC NULLS LAST, chain_id DESC, token_id DESC) WHERE burned = FALSE` (speeds up unfiltered `env=mainnet` default sort).
    - `agents (chain_id, burned, registered_at DESC NULLS LAST, token_id DESC) WHERE burned = FALSE` (single-chain default sort).
    - `feedbacks (chain_id, created_at DESC, block_number DESC, log_index DESC)` (single-chain feed without full sort).
    - `agent_scores (chain_id, score DESC NULLS LAST, token_id DESC)` and `(score DESC NULLS LAST, chain_id DESC, token_id DESC)`.
- **Fix `startBlock: 0n` chains (`shared/chainRows/mainnetsB.ts`, `shared/chainRows/mainnetsC.ts`, `shared/chainRows/testnets.ts`)**:
  - Probe actual ERC-8004 deployment blocks for SKALE Base (`1187947933`), Plasma (`9745`), Arbitrum Sepolia (`421614`), Polygon Amoy (`80002`), Monad Testnet (`10143`), and Mantle Sepolia (`5003`) using `scripts/verify-erc8004-events.ts` (extended with binary search over `eth_getCode`), and replace `0n` with real deployment blocks.
  - Add a unit test in `shared/chains.test.ts` asserting no active chain has `startBlock === 0n` unless explicitly opted out.

### Verification

- Unit tests in `server/db/stores.test.ts`, `server/db/agentStore.test.ts`, and `server/db/migrations.test.ts` covering orphan feedback (`applyFeedback` before `Transfer`), `applyRegistered` URI/owner updates, and immediate `feedback_count` visibility.

---

## Phase 2: Decouple & Speed Up the Indexer Worker

Eliminate single-threaded chain starvation, RPC rate-limit storms, metadata backlog, and scorer N+1 queries.

### Changes

- **Independent concurrent workers (`server/indexer/run.ts` + new `server/indexer/runner.ts`)**:
  - Extract testable scheduling logic into `server/indexer/runner.ts` (keeping `run.ts` thin).
  - Run **chain syncing**, **metadata fetching**, and **scoring** as **decoupled concurrent loops** (never block metadata or scoring behind slow chain backfills!).
  - Sync chains with bounded concurrency (e.g., `INDEXER_CHAIN_CONCURRENCY`, default `4`) and per-chain **chunk budgets per pass** (e.g., `MAX_CHUNKS_PER_PASS = 25`) so one giant backfill yields regularly and cannot starve already-synced chains from staying fresh.
  - Support `INDEXER_PRIMARY_CHAINS` (or default `INDEXER_CHAINS` to high-value chains first: Ethereum `1`, Base `8453`, Polygon `137`, Arbitrum `42161`, Optimism `10`, BSC `56`, Base Sepolia `84532`, Sepolia `11155111`) so primary networks stay continuously fresh while secondary chains backfill in the background.
- **RPC-friendly log timestamp resolution (`server/indexer/decodeLogs.ts`, `server/indexer/run.ts`, `server/indexer/types.ts`)**:
  - Preserve `blockTimestamp` directly from `getLogs` when the RPC includes it (many EVM nodes return `blockTimestamp` on logs), falling back to `getBlock` only for unique missing block numbers.
  - Deduplicate `blockNumber` within a batch before calling `cachedBlock` and reduce `BLOCK_BATCH` from `32` to `6–8` (configurable via `INDEXER_BLOCK_CONCURRENCY`) so public RPCs stop returning 429s.
  - Reuse a bounded LRU `BlockCache` across chunks within a chain sync.
  - Expand `server/indexer/chunker.ts` error classification for common public RPC rate/range responses (HTTP 502/503/504, `429`, `-32000` limit/pruned history messages) and record a clear `status = 'error'` with backoff retry instead of permanent failure.
- **Concurrent metadata worker (`server/indexer/metadataWorker.ts`)**:
  - Increase default batch size (`limit = 100`) and run fetches with bounded concurrency (e.g., `concurrency = 10`) instead of a serial `for...of` loop.
  - Fast-path `data:` URIs locally in batches without waiting on HTTP/IPFS fetches.
  - Prioritize newest / rated agents (`ORDER BY metadata_attempts, (raw_feedback_count > 0) DESC, registered_at DESC NULLS LAST` in `server/db/metadataStore.ts`).
- **Incremental, batched scorer (`server/indexer/scorer.ts`, `server/db/scorerStore.ts`)**:
  - Replace full-chain `CHAIN_FEEDBACK` load with a **SQL aggregation** or lightweight query selecting only `(tag1, value_scaled)` for non-revoked, non-self feedback (`WHERE NOT f.revoked AND lower(f.client_address) NOT IN (lower(COALESCE(a.owner,'')), lower(COALESCE(a.agent_wallet,'')))`), plus skip rebuilding `tag_scales` if no new feedback arrived on that chain since the last scale rebuild.
  - Batch-fetch `feedbackForAgents(chainId, tokenIds[])` and `responsesForAgents(chainId, tokenIds[])` in **2 SQL queries per batch of 50 agents** (instead of 100+ sequential queries), and upsert scores + clear `score_dirty` in a single batched transaction per batch.

### Verification

- Unit tests in `server/indexer/indexer.test.ts`, `server/indexer/metadataWorker.test.ts`, and `server/indexer/scorer.test.ts` verifying bounded concurrency, per-pass chunk budget, deduplicated `getBlock` calls, and batched scorer queries.

---

## Phase 3: Supabase & Vercel API Performance Hardening

Ensure every API route completes well within Vercel's 10-second `maxDuration` even on Supabase transaction pooler cold starts.

### Changes

- **Database pool & query efficiency (`server/db/client.ts`, `server/db/agentStore.ts`, `server/db/ownerStore.ts`, `server/db/networkStore.ts`)**:
  - Increase `SERVERLESS_POOL` from `1` to `3` in `server/db/client.ts` (safe on Supabase Supavisor transaction pooler, allows `Promise.all` queries to actually run concurrently instead of queuing on 1 socket), and add a sensible statement/query timeout (e.g., `5_000ms` via `connect_timeout: 5` + query timeout) so hung connections fail fast into fallback instead of hitting Vercel's 10s wall.
  - In `server/db/agentStore.ts`:
    - Avoid scanning `LEFT JOIN agent_scores` inside `SELECT COUNT(*)` when `ratedOnly` is false (count from `agents a` alone!).
    - For unfiltered queries (no `q`, no `ids`), optionally read or cache chain/env counts from a fast summary query / short TTL cache rather than repeating `COUNT(*)` on every pagination click.
  - In `server/db/ownerStore.ts`:
    - Replace the expensive full-table `ROW_NUMBER() OVER (PARTITION BY chain_id ...)` window scan across all 29 chains with a `LATERAL` per-chain top-N query (`FROM unnest($1::int[]) c(chain_id) CROSS JOIN LATERAL (SELECT ... FROM agents WHERE chain_id = c.chain_id AND burned = FALSE AND owner IS NOT NULL ORDER BY registered_at DESC NULLS LAST, token_id DESC LIMIT $window)`) which uses `agents_window_idx` directly via index-only/index scan per chain instead of sorting the entire table!
- **Expose true chain freshness in `GET /api/networks` (`shared/schemas.ts`, `server/db/networkStore.ts`)**:
  - Extend `networkSchema` with:
    - `headBlock: z.number().int().nullable()` (from `chain_cursors.head_block`)
    - `indexed: z.boolean()` (true when `lastIndexedBlock !== null && syncStatus === 'ok'` and synced within lag threshold)
    - `lagBlocks: z.number().int().nullable()` (`headBlock - lastIndexedBlock` when both are present)
  - Run `bun run api:generate` to regenerate `shared/openapi.json` and `src/shared/api/schema.d.ts`.

### Verification

- Postgres integration tests in `server/db/integration.test.ts` + `EXPLAIN ANALYZE` check on `listAgents`, `listOwners` (`LATERAL`), and `listFeedback` confirming index scans.
- `bun run api:check` passes cleanly.

---

## Phase 4: Hybrid Frontend Routing, Automatic Fallback & Race Fixes

Make the UI fast where Supabase is fresh, and accurate everywhere else via automatic fallback to the live frontend `sourceFor(chain)` (Subgraph / RPC) layer.

### Freshness Helper (`src/shared/lib/explorer/data/freshness.ts`)

- Define a single shared predicate `isChainIndexedFresh(network: Network | undefined, nowSeconds?: number): boolean`:
  - Returns `true` only when `network.lastIndexedBlock !== null`, `network.syncStatus === 'ok'`, `network.syncedAt` is within the freshness window (e.g., 15 minutes or configurable threshold), and `(network.lagBlocks ?? 0) <= maxLagForChain`.
- Expose a React Query hook `useNetworksStatus()` (shared cache for `['networks']` with `staleTime: 30_000`) so all pages agree on which chains are currently backed by fresh Supabase data vs live fallback.

### Page-by-Page Hybrid Fixes

- **Agent Detail (`src/pages/agent/ui/useAgentDetail.ts`, `src/shared/lib/explorer/data/indexed.ts`)**:
  - **Fix the double-fetch race**: wait for `indexedQuery` to settle (or skip `/api/agents/:chainId/:tokenId` immediately if `isChainIndexedFresh(chain)` is `false`) before invoking `sourceFor(chain).getAgent(tokenId)`.
  - **Preserve DB metadata in `indexToAgent`**: map `detail.name`, `detail.description`, `detail.imageUrl`, `detail.active`, `detail.x402`, `detail.services`, `detail.supportedTrust` into `agent.file` when present so `useAgentDetail` skips redundant browser `resolveAgentURI` calls when Supabase already has parsed metadata (only falling back to `resolveAgentURI` if DB metadata is null).
  - If the indexed API returns `404`, `503`, or times out, transparently fall back to live `sourceFor(chain).getAgent(tokenId)`.
- **Feedbacks & Reviewers (`src/shared/lib/explorer/hooks/useFeedRows.ts`)**:
  - For a single chain: if `isChainIndexedFresh(chain)` is `true`, query `/api/feedbacks` (fast path); if not fresh or if `/api/feedbacks` fails (`503`/timeout), automatically fall back to `useChainLoad` + `sourceFor(chain)` (`loadFeedWindow`).
  - For `all` scope: query `/api/feedbacks` for fresh indexed chains, and surface an explicit non-blocking banner showing how many networks are indexed vs live/syncing (with an option or automatic fallback when 0 chains in the env are indexed, e.g., DB unavailable).
- **Owners (`src/pages/owners/ui/useOwnersWindow.ts`)**:
  - Same hybrid rule: use `/api/owners` when the target chain (or active environment) has fresh indexed data; automatically fall back to `loadAgentWindow(source)` + `ownerDirectory(...)` when unindexed, stale, or when `/api/owners` returns `503`.
- **Network Health (`src/pages/network/ui/useNetworkFeed.ts`, `src/pages/network/ui/NetworkPage.tsx`)**:
  - Eliminate split-brain: when `isChainIndexedFresh(chain)` is `true`, load BOTH `fetchNetworkStats(chainId)` and the feedback window from `/api/feedbacks?chain=...` (fast and 100% consistent!). When not fresh or on error, fall back cleanly to live `sourceFor(chain)` for the feed and mark DB-only aggregate tiles as "indexing / live window only" instead of showing stale `0`s.
- **Agents Directory (`src/pages/agents/ui/useAgentsFeed.ts`, `src/pages/agents/ui/AgentsPage.tsx`, `src/pages/agents/ui/AgentsToolbar.tsx`, `src/pages/agents/ui/AgentsResults.tsx`)**:
  - For a **single unindexed/stale chain** (or when `/api/agents` returns `503`): automatically fall back to live `sourceFor(chain).listAgents(...)` (Subgraph or RPC) so browsing any of the 35 chains immediately shows real agents (with a clear `"Live RPC/Subgraph · indexing in progress"` status pill and on-demand scores via `getScores`) instead of a dead `"not indexed yet"` empty screen.
  - For **`all` networks**: show an honest coverage note in `AgentsToolbar` (e.g., `"Showing 6 of 29 indexed mainnets"`) whenever `indexedCount < envChains.length`, and if `indexedCount === 0` or `/api/agents` returns `503`, degrade gracefully instead of a hard error screen.
- **Owner & Reviewer Detail Pages (`src/pages/owner/ui/useOwnerList.ts`, `src/pages/reviewer/ui/useReviewerFeed.ts`)**:
  - Keep `sourceFor(chain)` as fallback, and optionally add fast indexed query support once `owner` / `client` filter params are added to `/api/agents` and `/api/feedbacks` (optional Phase 4b).

---

## Phase 5: Verification, Rollout & Operations

- **Automated checks**:
  - Run `bun run api:generate` and `bun run validate` (typecheck, oxlint, oxfmt, steiger FSD, fallow dead-code & duplicates, OpenAPI sync, Vite build, Vitest coverage floors).
  - Run Postgres integration tests (`server/db/integration.test.ts`) against a test DB.
  - Run Playwright E2E specs (`AgentsPage.spec.ts`, `FeedbacksPage.spec.ts`, `OwnersPage.spec.ts`) covering both **indexed-fresh** responses and **503 / unindexed fallback** paths.
- **Supabase & Worker Rollout**:
  1. Apply `0003_accuracy_and_perf.sql` to Supabase (`bun run db:migrate`).
  2. Configure `DATABASE_URL` on Vercel to use Supabase's **Transaction Pooler** URL (port `6543`, `?pgbouncer=true` / `prepare: false` already set) and the worker's `DATABASE_URL` to Supabase's **Session / Direct** connection for long-running migrations & indexer writes.
  3. Set `INDEXER_CHAINS` on the worker to start with primary active chains (`1,8453,137,42161,10,56,84532,11155111`) with dedicated/reliable RPC URLs (`INDEXER_RPC_URL_<chainId>`), verify cursors hit `status = 'ok'` and metadata/scores catch up, then gradually expand to remaining chains while unindexed chains continue working live via hybrid fallback.
