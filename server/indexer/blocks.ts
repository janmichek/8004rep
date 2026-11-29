import type { BlockRef, ChainRpc } from './types';

/** Enough blocks for one chunk plus the cursor check, without growing without bound. */
const BLOCK_CACHE_LIMIT = 256;

export type BlockCache = {
  has(number: bigint): boolean;
  get(number: bigint): BlockRef | null | undefined;
  set(number: bigint, block: BlockRef | null): void;
};

/** Bounded LRU. A long backfill must not retain every block it has ever seen. */
export function createBlockCache(limit = BLOCK_CACHE_LIMIT): BlockCache {
  const entries = new Map<bigint, BlockRef | null>();

  return {
    has(number) {
      return entries.has(number);
    },
    get(number) {
      if (!entries.has(number)) return undefined;

      const value = entries.get(number) ?? null;
      entries.delete(number);
      entries.set(number, value);

      return value;
    },
    set(number, value) {
      if (entries.has(number)) entries.delete(number);

      entries.set(number, value);

      while (entries.size > limit) {
        for (const oldest of entries.keys()) {
          entries.delete(oldest);
          break;
        }
      }
    },
  };
}

/** Per-chunk block cache: timestamps and hashes are fetched once per block. */
export async function cachedBlock(
  rpc: ChainRpc,
  cache: BlockCache,
  number: bigint
): Promise<BlockRef | null> {
  const cached = cache.get(number);

  if (cached !== undefined) return cached;

  const block = await rpc.getBlock(number);
  cache.set(number, block);

  return block;
}
