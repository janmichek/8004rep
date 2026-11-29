import type { Network } from '@shared/schemas';
import { INDEX_FRESH_SECONDS, INDEX_MAX_LAG_BLOCKS } from '@shared/indexPolicy';

export { INDEX_FRESH_SECONDS, INDEX_MAX_LAG_BLOCKS };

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
