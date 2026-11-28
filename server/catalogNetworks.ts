import { CHAIN_CATALOG } from '../shared/chains';
import { networkSchema, type Network } from '../shared/schemas';

/** Every catalog chain, with no indexer cursor. The picker does not need Postgres. */
export function catalogNetworks(): Network[] {
  return CHAIN_CATALOG.map((chain) =>
    networkSchema.parse({
      code: chain.code,
      name: chain.name,
      shortName: chain.shortName,
      slug: chain.slug,
      symbol: chain.symbol,
      color: chain.color,
      chainId: chain.chainId,
      testnet: chain.testnet,
      lastIndexedBlock: null,
      syncStatus: 'idle',
      syncedAt: null,
    })
  );
}
