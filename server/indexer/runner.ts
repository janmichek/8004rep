import type { ChainRecord } from '../../shared/chains';

/** High-traffic chains stay at the front of each pass so backfills cannot starve them. */
const DEFAULT_PRIMARY_CHAIN_IDS = [1, 8453, 137, 42161, 10, 56, 84532, 11155111];

function parseChainIds(raw: string | undefined): number[] | undefined {
  const trimmed = raw?.trim();

  if (!trimmed) return undefined;

  return trimmed.split(',').flatMap((part) => {
    const id = Number(part.trim());

    return Number.isInteger(id) ? [id] : [];
  });
}

function pick(catalog: readonly ChainRecord[], ids: readonly number[]): ChainRecord[] {
  return ids.flatMap((id) => {
    const chain = catalog.find((item) => item.chainId === id);

    return chain ? [chain] : [];
  });
}

/** Selected chains, with primary networks ordered first. */
export function orderedChains(
  catalog: readonly ChainRecord[],
  selectedRaw: string | undefined,
  primaryRaw: string | undefined
): ChainRecord[] {
  const selectedIds = parseChainIds(selectedRaw);
  const selected = selectedIds ? pick(catalog, selectedIds) : [...catalog];
  const primary = pick(selected, parseChainIds(primaryRaw) ?? DEFAULT_PRIMARY_CHAIN_IDS);
  const primaryIds = new Set(primary.map((chain) => chain.chainId));
  const rest = selected.filter((chain) => !primaryIds.has(chain.chainId));

  return [...primary, ...rest];
}
