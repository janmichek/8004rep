import { createPublicClient, http } from 'viem';
import { CHAIN_CATALOG, type ChainRecord } from '../../shared/chains';
import { viemChainFor } from '../../shared/viemChains';
import { createSql, WORKER_POOL } from '../db/client';
import { createIndexerStore } from '../db/indexerStore';
import { createMetadataStore } from '../db/metadataStore';
import { migrateFromDisk } from '../db/migrations';
import { createScorerStore } from '../db/scorerStore';
import { runMetadataBatch } from './metadataWorker';
import { runBounded } from './pool';
import { orderedChains } from './runner';
import { runScorer } from './scorer';
import { syncChain } from './syncChain';
import type { ChainRpc } from './types';

const databaseUrl = process.env['DATABASE_URL'];

if (!databaseUrl) {
  console.error('DATABASE_URL is required');
  process.exit(1);
}

function rpcFor(record: ChainRecord): ChainRpc {
  const url =
    process.env[`INDEXER_RPC_URL_${record.chainId}`]?.trim() ||
    record.defaultLogsRpcUrl ||
    record.defaultRpcUrl;

  const client = createPublicClient({
    chain: viemChainFor(record.chainId),
    transport: http(url),
  });

  return {
    getBlockNumber: () => client.getBlockNumber(),
    async getBlock(blockNumber) {
      const block = await client.getBlock({ blockNumber });

      return { number: block.number, hash: block.hash, timestamp: block.timestamp };
    },
    async getLogs({ address, fromBlock, toBlock }) {
      const logs = await client.getLogs({ address: [...address], fromBlock, toBlock });

      const mapped = [];

      for (const log of logs) {
        const topic = log.topics[0];

        if (!topic) continue;

        const raw = {
          data: log.data,
          topics: log.topics,
          blockNumber: log.blockNumber,
          logIndex: log.logIndex,
          transactionHash: log.transactionHash,
        };

        if (log.blockTimestamp) mapped.push({ ...raw, blockTimestamp: log.blockTimestamp });
        else mapped.push(raw);
      }

      return mapped;
    },
  };
}

const once = process.argv.includes('--once');
const pollMs = Number(process.env['INDEXER_POLL_MS'] ?? 5_000);
const chainConcurrency = Number(process.env['INDEXER_CHAIN_CONCURRENCY'] ?? 12);
const maxChunks = Number(process.env['INDEXER_MAX_CHUNKS'] ?? 200);

const skipDerived =
  process.env['INDEXER_SKIP_DERIVED'] === '1' || process.env['INDEXER_SKIP_DERIVED'] === 'true';

const chains = orderedChains(
  CHAIN_CATALOG,
  process.env['INDEXER_CHAINS'],
  process.env['INDEXER_PRIMARY_CHAINS']
);

const db = createSql(databaseUrl, WORKER_POOL);

await migrateFromDisk(db);

const indexerStore = createIndexerStore(db);
const metadataStore = createMetadataStore(db);
const scorerStore = createScorerStore(db);
const clients = new Map(chains.map((chain) => [chain.chainId, rpcFor(chain)]));
const lifecycle = { running: true };

function stop(): void {
  lifecycle.running = false;
  console.log('indexer stopping after the current pass');
}

process.on('SIGINT', stop);

process.on('SIGTERM', stop);

async function syncAll(): Promise<void> {
  await runBounded(chains, chainConcurrency, async (chain) => {
    const rpc = clients.get(chain.chainId);

    if (!rpc) return;

    try {
      const result = await syncChain({
        chain,
        rpc,
        store: indexerStore,
        log: console.log,
        maxChunks,
      });

      console.log(
        `${chain.slug}: ${result.indexedTo}/${result.safeHead} in ${result.chunks} chunk(s)${result.rewound ? ' after reorg' : ''}`
      );
    } catch (error) {
      console.error(`${chain.slug}: ${error instanceof Error ? error.message : 'sync failed'}`);
    }
  });
}

async function refreshDerived(): Promise<void> {
  const now = Math.floor(Date.now() / 1000);
  const metadata = await runMetadataBatch({ store: metadataStore, now });
  const scored = await runScorer({ store: scorerStore, now });

  console.log(
    `metadata ${metadata.saved}/${metadata.pending} saved; scores ${scored.agents} dirty + ${scored.stale} stale`
  );
}

while (lifecycle.running) {
  if (skipDerived) await syncAll();
  else await Promise.all([syncAll(), refreshDerived()]);

  if (once) break;
  await new Promise((resolve) => setTimeout(resolve, pollMs));
}

await db.close();
