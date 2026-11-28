import { cachedBlock, type BlockCache } from './blocks';
import { decodeErc8004Log } from './eventDecoder';
import type { ChainRpc, Mutation, RawLog } from './types';

/** Unique blocks fetched in parallel; public RPCs reject larger bursts. */
const BLOCK_BATCH = 8;

function timestampOf(log: RawLog, cache: BlockCache): bigint {
  if (log.blockTimestamp) return log.blockTimestamp;

  return cache.get(log.blockNumber ?? 0n)?.timestamp ?? 0n;
}

async function warmCache(logs: readonly RawLog[], rpc: ChainRpc, cache: BlockCache): Promise<void> {
  const missing: bigint[] = [];

  for (const log of logs) {
    const number = log.blockNumber ?? 0n;

    if (log.blockTimestamp || cache.has(number) || missing.includes(number)) continue;

    missing.push(number);
  }

  for (let start = 0; start < missing.length; start += BLOCK_BATCH) {
    const batch = missing.slice(start, start + BLOCK_BATCH);

    await Promise.all(batch.map((number) => cachedBlock(rpc, cache, number)));
  }
}

/**
 * Decodes logs in order. Timestamps carried on the log are used as-is;
 * the rest are fetched once per block, in small parallel batches.
 */
export async function decodeLogs(
  logs: readonly RawLog[],
  rpc: ChainRpc,
  cache: BlockCache
): Promise<Mutation[]> {
  await warmCache(logs, rpc, cache);

  const mutations: Mutation[] = [];

  for (const log of logs) {
    const mutation = decodeErc8004Log(log, timestampOf(log, cache));

    if (mutation) mutations.push(mutation);
  }

  return mutations;
}
