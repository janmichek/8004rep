/** A cursor older than this is too stale to prefer over a live chain read. */
export const INDEX_FRESH_SECONDS = 15 * 60;

/** Blocks of lag past which the index should not be treated as caught up. */
export const INDEX_MAX_LAG_BLOCKS = 5_000;

/** True when a successful cursor is close enough to the chain head to serve. */
export function cursorIndexed(
  status: string,
  lastIndexedBlock: number | null,
  lagBlocks: number | null
): boolean {
  if (status !== 'ok' || lastIndexedBlock === null) return false;

  return lagBlocks === null || lagBlocks <= INDEX_MAX_LAG_BLOCKS;
}
