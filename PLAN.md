# Independent ERC-8004 Indexer & Published `rep-1.0` Reputation

## Implementation Checklist

- [ ] **Phase 1**: Move `rep-1.0` core into `shared/reputation/` (with `spec.ts`, chain-wide scales support, `oxlint` compliance, 100% unit test coverage) and re-export from `src/shared/lib/explorer/data/reputation/`
- [ ] **Phase 2**: Add `shared/chains.ts`, `shared/erc8004Abi.ts`, PostgreSQL service in `compose.yaml`, `postgres` driver, migration runner, and `0001_initial.sql` schema; verify live ERC-8004 event topic0 hashes
- [ ] **Phase 3**: Implement reorg-safe event indexer (`eventDecoder`, adaptive `chunker`, `reorg` handler, `syncChain`), SSRF-safe `metadataWorker`, `rep-1.0` materializer (`scorer`), and CLI worker entrypoint with unit tests
- [ ] **Phase 4**: Replace `server/scanAgents.ts` proxy with PostgreSQL stores, update `shared/schemas.ts` and OpenAPI, add `/api/reputation/spec`, `/api/agents/:chainId/:tokenId/reputation`, and `/api/networks/:chainId/stats`, switch Vercel output to Node runtime
- [ ] **Phase 5**: Migrate frontend (`AgentsPage`, `NetworkPage`, `Starred`/`Pinned`, `AgentPage`) to owned API + `rep-1.0` scores while keeping 8004scan strictly for the comparison tile and `CompareTab`; prune unused 8004scan fetchers
- [ ] **Phase 6**: Publish `docs/reputation-spec-v1.md`, ADR 0006 superseding ADR 0005, update `/docs` pages and `README.md`
- [ ] **Phase 7**: Run `bun run validate`, Postgres integration tests, Playwright E2E, and verify 8004scan is never called on primary list/network paths

---

## Architecture Overview

Today, `repuscan` computes `rep-1.0` only client-side on single-agent pages while `GET /api/agents` proxies 8004scan (`server/scanAgents.ts`), network totals query 8004scan (`src/shared/lib/explorer/data/scan.ts`), and starred/pinned rows pass 8004scan's `total_score` through. This plan eliminates 8004scan from every primary data and ranking path by introducing a PostgreSQL-backed on-chain event indexer, promoting `rep-1.0` into a shared published specification, materializing scores in PostgreSQL, and keeping 8004scan strictly for side-by-side comparison.

```mermaid
flowchart LR
  subgraph chains [On-Chain ERC-8004 Registries]
    Identity[IdentityRegistry Events]
    Reputation[ReputationRegistry Events]
  end

  subgraph worker [Indexer Worker Process]
    LogSync[Event Sync Loop]
    MetaWorker[SSRF-Safe Metadata Worker]
    Scorer["rep-1.0 Materializer"]
  end

  subgraph db [PostgreSQL]
    RawTables[agents / feedbacks / responses / cursors]
    ScaleTable[tag_scales]
    ScoreTable[agent_scores]
  end

  subgraph api [Hono API]
    AgentsApi["GET /api/agents and /:chainId/:tokenId"]
    RepApi["GET /api/reputation/spec and /:chainId/:tokenId/reputation"]
    NetApi["GET /api/networks and /:chainId/stats"]
  end

  subgraph ui [React SPA]
    AgentsView[Agents Table ranked by rep-1.0]
    AgentDetail[Agent Detail + CompareTab]
    NetworkView[Network Totals from DB]
  end

  Scan8004["8004scan API (comparison only)"]

  Identity --> LogSync
  Reputation --> LogSync
  LogSync --> RawTables
  RawTables --> MetaWorker
  MetaWorker --> RawTables
  RawTables --> Scorer
  Scorer --> ScaleTable
  Scorer --> ScoreTable
  RawTables --> AgentsApi
  ScoreTable --> AgentsApi
  ScaleTable --> RepApi
  ScoreTable --> RepApi
  RawTables --> NetApi
  AgentsApi --> AgentsView
  AgentsApi --> AgentDetail
  RepApi --> AgentDetail
  NetApi --> NetworkView
  Scan8004 -.->|"live comparison tile & tab only"| AgentDetail
```

## Repo Guardrails for Implementation (Read Before Coding)

Every phase must pass `bun run validate` (`typecheck`, `lint`, `fmt:check`, `fsd`, `dead-code`, `duplicates`, `api:check`, `build`, `test:coverage`). Key constraints enforced by [config/oxlintrc.json](config/oxlintrc.json), [config/vite.config.ts](config/vite.config.ts), and [config/coverage-floors.json](config/coverage-floors.json):

- **Strict lint in `shared/**` and `server/**`**: max 250 lines/file, max 80 lines/function, cyclomatic complexity <= 10, max nesting depth 3, max 4 params per function.
- **No type assertions or non-null assertions**: `typescript/consistent-type-assertions: never` (no `as T`) and `typescript/no-non-null-assertion: error` (no `x!`). Parse external JSON/SQL rows with Zod at the I/O boundary and check `undefined` explicitly.
- **Anti-slop rules**: no `unknown` function parameters (except `cause` or type predicates), no `object` parameter type, no `.filter(...).map(...)` chains (use `.flatMap` or `for...of`), no conditional empty object spreads `...(c ? { k } : {})` (mutate a local typed object or assign conditionally), no `vi.mock` module mocking (inject store/RPC/clock dependencies into factories instead).
- **100% line coverage floor**: [config/coverage-floors.json](config/coverage-floors.json) enforces 100% lines / 98.25% statements / 96.42% functions / 86.42% branches across `server/**/*.ts`, `shared/**/*.ts`, and `api/**/*.ts`. Keep thin process entrypoints (`server/indexer/run.ts`) excluded in [config/vite.config.ts](config/vite.config.ts) alongside `server/index.ts`, and unit-test all logic via dependency-injected fakes.
- **OpenAPI sync**: whenever [shared/schemas.ts](shared/schemas.ts) or [scripts/generate-openapi.ts](scripts/generate-openapi.ts) changes, run `bun run api:generate` so `shared/openapi.json` and `src/shared/api/schema.d.ts` stay in sync.
- **FSD boundaries**: frontend (`src/`) must never import `server/`; share types/math only through `@shared/*`. Cross-slice UI imports must be relative through slice `index.ts`.

---

## Phase 1: Promote & Publish `rep-1.0` Core into `shared/reputation/`

Move the pure `rep-1.0` scoring engine out of the lint-ignored `src/shared/lib/explorer/data/reputation/` folder into `shared/reputation/` so the PostgreSQL scorer and the React UI execute the exact same code and produce identical deterministic scores.

### Files to Create / Modify

- Create [shared/reputation/spec.ts](shared/reputation/spec.ts): export `FORMULA_VERSION = 'rep-1.0'`, `REP_SPEC` (parameters `alpha0: 3`, `mu0: 0.5`, `unitWindowDays: 30`, `halfLifeDays: 90`, `fakeTarget: 0.9`, confidence thresholds `thinWeight: 3`, `thinWallets: 3`, `strongWeight: 10`, `strongNeff: 5`, `dominantShare: 0.3`, kind taxonomy & descriptions, and canonical step descriptions).
- Create [shared/reputation/types.ts](shared/reputation/types.ts): runtime-agnostic `FeedbackInput` and `FeedbackResponseInput` (string addresses/hashes, no `viem` dependency in pure math).
- Create [shared/reputation/kinds.ts](shared/reputation/kinds.ts), [shared/reputation/units.ts](shared/reputation/units.ts), [shared/reputation/score.ts](shared/reputation/score.ts), [shared/reputation/report.ts](shared/reputation/report.ts), [shared/reputation/contentHash.ts](shared/reputation/contentHash.ts), and [shared/reputation/index.ts](shared/reputation/index.ts):
  - Port logic from [src/shared/lib/explorer/data/reputation/kinds.ts](src/shared/lib/explorer/data/reputation/kinds.ts), [units.ts](src/shared/lib/explorer/data/reputation/units.ts), [score.ts](src/shared/lib/explorer/data/reputation/score.ts), [report.ts](src/shared/lib/explorer/data/reputation/report.ts), and [src/shared/lib/explorer/data/contentHash.ts](src/shared/lib/explorer/data/contentHash.ts).
  - Refactor to comply with `oxlint` (split `report.ts` into helpers like `shared/reputation/findings.ts` and `shared/reputation/waterfall.ts` so every file stays under 250 lines and complexity <= 10; remove `!`, `as`, `.filter().map()`, and `...(c ? {} : {})`).
  - Add optional `scales?: ReadonlyMap<string, TagScale>` to `RatingLayerOptions` and `ReputationOptions` so callers pass chain-wide tag scales from PostgreSQL (falling back to per-agent inference when omitted).
- Update [src/shared/lib/explorer/data/reputation/kinds.ts](src/shared/lib/explorer/data/reputation/kinds.ts), [units.ts](src/shared/lib/explorer/data/reputation/units.ts), [score.ts](src/shared/lib/explorer/data/reputation/score.ts), [report.ts](src/shared/lib/explorer/data/reputation/report.ts), and [contentHash.ts](src/shared/lib/explorer/data/contentHash.ts) to re-export from `@shared/reputation/*`.
- Add unit tests in `shared/reputation/*.test.ts` reaching 100% line coverage, including parity tests verifying chain-wide `scales` override behavior and SHA-256 canonical hashing.

### Verification

- Run `bun run validate` — all existing reputation tests plus new `shared/reputation/*.test.ts` pass with 100% line coverage.

---

## Phase 2: Shared Chain Registry, ERC-8004 ABI & PostgreSQL Schema

Unify chain metadata for server + client, define all ERC-8004 Identity & Reputation event ABIs, and set up PostgreSQL with versioned migrations.

### Dependencies & Infrastructure

- Add `postgres` (`postgres.js`) to `package.json` dependencies.
- Update [compose.yaml](compose.yaml) to add a `postgres` service (`postgres:17-alpine`, persistent volume `pgdata`, healthcheck via `pg_isready`, port `5432`) and wire `DATABASE_URL=postgres://rep:rep@postgres:5432/rep` to the app service plus a dedicated `indexer` service running `bun server/indexer/run.ts`.
- Update [.env.example](.env.example) with `DATABASE_URL`, `INDEXER_CHAINS` (optional comma-separated chain IDs; defaults to all configured chains), `INDEXER_POLL_MS` (default `15000`), and `INDEXER_RPC_URL_<chainId>` overrides.

### Shared Chain & ABI Modules

- Create [shared/chains.ts](shared/chains.ts): pure data catalog of all 13 chains from [src/shared/lib/explorer/chains.ts](src/shared/lib/explorer/chains.ts) (chainId, code, name, shortName, slug, symbol, color, testnet, explorerUrl, scanUrl, identity, reputation, defaultRpcUrl, defaultLogsRpcUrl, logRange, logsLogRange, startBlock, confirmations).
- Refactor [src/shared/lib/explorer/chains.ts](src/shared/lib/explorer/chains.ts) to map `shared/chains.ts` onto `viemChain` + `import.meta.env` overrides (eliminating duplicate chain metadata and replacing hardcoded 5-chain `server/data.ts`).
- Create [shared/erc8004Abi.ts](shared/erc8004Abi.ts) containing both Identity and Reputation events:
  - Identity (`0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` mainnet / `0x8004A818BFB912233c491871b3d84c89A494BD9e` testnet):
    - `event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)`
    - `event Registered(uint256 indexed agentId, string agentURI, address indexed owner)`
    - `event URIUpdated(uint256 indexed agentId, string newURI, address indexed updatedBy)`
    - `event MetadataSet(uint256 indexed agentId, string indexed indexedMetadataKey, string metadataKey, bytes metadataValue)`
  - Reputation (`0x8004BAa17C55a88189AE136b182e5fdA19dE9b63` mainnet / `0x8004B663056A597Dffe9eCcC1965A193B7388713` testnet):
    - `NewFeedback`, `FeedbackRevoked`, `ResponseAppended` (matching [src/shared/lib/explorer/abi.ts](src/shared/lib/explorer/abi.ts)).
- Create a one-off verification script [scripts/verify-erc8004-events.ts](scripts/verify-erc8004-events.ts) that probes recent live logs on Base (`8453`) and Sepolia (`11155111`) to confirm exact topic0 hashes and deployment start blocks (`startBlock`) before full backfill.

### PostgreSQL Schema (`server/db/migrations/0001_initial.sql`)

- `schema_migrations(version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`
- `chain_cursors`: chain id, last block/hash, head, status, error, updated at.
- `agents`: identity, metadata, owner/wallet, dirty and search columns.
- `agent_transfers`, `agent_metadata_kv`, `feedbacks`, `feedback_responses`, `tag_scales`, `agent_scores`.

### Database Layer (`server/db/`)

- Create [server/db/client.ts](server/db/client.ts): `createSql(databaseUrl)` wrapper around `postgres` with sane pool limits.
- Create [server/db/migrate.ts](server/db/migrate.ts): deterministic migration runner reading `server/db/migrations/*.sql` inside a transaction. Add `"db:migrate": "bun server/db/migrate.ts"` to [package.json](package.json).

---

## Phase 3: Reorg-Safe On-Chain Event Indexer & Metadata Worker

Build a modular, testable indexer in `server/indexer/` where every pure transformation and state transition is unit-testable without real RPCs or Postgres.

### Modules to Build

- [server/indexer/eventDecoder.ts](server/indexer/eventDecoder.ts)
- [server/indexer/chunker.ts](server/indexer/chunker.ts)
- [server/indexer/reorg.ts](server/indexer/reorg.ts)
- [server/indexer/syncChain.ts](server/indexer/syncChain.ts)
- [server/indexer/metadataWorker.ts](server/indexer/metadataWorker.ts)
- [server/indexer/scorer.ts](server/indexer/scorer.ts)
- [server/indexer/run.ts](server/indexer/run.ts)

### Verification

- Unit tests (`server/indexer/*.test.ts`) with injected fake RPC client + in-memory/fake store covering event decoding, adaptive chunk halving, reorg rollback, SSRF blocking in metadata worker, and `rep-1.0` materialization (100% line coverage).
- Local smoke test: `docker compose up postgres`, `bun run db:migrate`, `INDEXER_CHAINS=84532 bun run indexer:once` (Base Sepolia has known `reputationFromBlock: 36_304_146n`), inspect populated rows.

---

## Phase 4: Replace 8004scan Proxy & Publish Reputation API Contracts

Replace `server/scanAgents.ts` with PostgreSQL-backed stores, publish the `rep-1.0` spec and per-agent reputation endpoints, and update Vercel build config to Node.js serverless runtime.

### Contract Updates ([shared/schemas.ts](shared/schemas.ts) & [scripts/generate-openapi.ts](scripts/generate-openapi.ts))

- Update `agentSchema` with owned `rep-1.0` score fields.
- Add `tokenId` to `agentSortSchema` and `ratedOnly`/`ids` query fields.
- Add `networkSchema` cursor fields, `networkStatsSchema`, `reputationSpecSchema`, `agentReputationResponseSchema`, and `agentDetailResponseSchema`.
- Register all new routes in [scripts/generate-openapi.ts](scripts/generate-openapi.ts) and run `bun run api:generate`.

### Server Stores & Routes

- Create [server/db/agentStore.ts](server/db/agentStore.ts) and [server/db/networkStore.ts](server/db/networkStore.ts).
- Update [server/routes/agents.ts](server/routes/agents.ts), [server/routes/networks.ts](server/routes/networks.ts), and add [server/routes/reputation.ts](server/routes/reputation.ts).
- Delete [server/scanAgents.ts](server/scanAgents.ts) and [server/scanAgents.test.ts](server/scanAgents.test.ts).
- Switch [api/index.ts](api/index.ts) and [scripts/build-vercel.ts](scripts/build-vercel.ts) to the Vercel Node.js Serverless runtime.

---

## Phase 5: Migrate Frontend Consumers & Preserve 8004scan Comparison

Switch every primary UI view from 8004scan data/scores to our own API & `rep-1.0` score, while keeping 8004scan strictly as a live comparison value on the agent detail view.

### API Client & Types ([src/shared/api/client.ts](src/shared/api/client.ts))

- Rename `toScanAgent` / `toScanAgentPage` to `toIndexedAgent` / `toIndexedAgentPage`.
- Add typed wrappers `fetchAgentDetail`, `fetchAgentReputation`, `fetchNetworkStats`, `fetchReputationSpec`.

### Agents Directory (`src/pages/agents/`)

- Use `fetchNetworks()` and the owned score fields.
- Rename `ScanAgentRow.tsx` -> `AgentRow.tsx`.
- Update score/feedback tooltips and render `Unrated`/confidence/interval.
- Update pinned/starred rows to the owned API.

### Network Page (`src/pages/network/`)

- Use `fetchNetworkStats(chain.chainId)` and owned copy.

### Agent Detail & 8004scan Comparison

- Try indexed detail first with tag scales; fall back to `sourceFor`.
- Keep 8004scan comparison tile/tab; prune unused 8004scan fetchers.

---

## Phase 6: Publish Formula Specification, Docs & ADR

- Create [docs/reputation-spec-v1.md](docs/reputation-spec-v1.md).
- Create [docs/adr/0006-onchain-indexer-and-independent-reputation.md](docs/adr/0006-onchain-indexer-and-independent-reputation.md) superseding [docs/adr/0005-agent-list-proxy.md](docs/adr/0005-agent-list-proxy.md).
- Update `/docs` pages and `README.md`.

---

## Phase 7: End-to-End Verification & Coverage Ratchet

- Run full `bun run validate`.
- Run Postgres integration tests (migrations, backfill/reorg, parity, sorting, spec, stats).
- Run Playwright E2E.
- Verify 8004scan is only called on the comparison tile/tab and `/scan` fallback.
- Run `bun run coverage:ratchet` if coverage improved.
