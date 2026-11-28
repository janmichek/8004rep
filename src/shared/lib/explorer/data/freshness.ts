import type { Network } from '@shared/schemas';

/** A cursor older than this is treated as stale and the page reads the chain live. */
export const INDEX_FRESH_SECONDS = 15 * 60;

/** Blocks of lag past which the index is too far behind to prefer over a live read. */
export const INDEX_MAX_LAG_BLOCKS = 5_000;

/** True when this chain's Supabase rows are synced and recent enough to show. */
export function isChainIndexedFresh(
  network: Network | undefined,
  nowSeconds = Date.now() / 1000
): boolean {
  if (!network?.indexed || network.syncStatus !== 'ok' || network.lastIndexedBlock === null) {
    return false;
  }

  if (network.syncedAt === null || nowSeconds - network.syncedAt > INDEX_FRESH_SECONDS)
    return false;

  return network.lagBlocks === null || network.lagBlocks <= INDEX_MAX_LAG_BLOCKS;
}
