import { catalogChainsOfEnv } from '../../shared/chains';
import type { QueryParam } from './client';

export type ChainScopeQuery = {
  env?: 'mainnet' | 'testnet' | undefined;
  chain?: number | undefined;
};

/**
 * Adds the chain filters a list endpoint accepts to `params` and returns the
 * SQL clauses that reference them. Both filters may be present; they AND.
 */
export function chainScope(query: ChainScopeQuery, column: string, params: QueryParam[]): string[] {
  const clauses: string[] = [];

  if (query.env !== undefined) {
    clauses.push(`${column} = ANY($${params.length + 1})`);
    params.push(catalogChainsOfEnv(query.env === 'testnet').map((chain) => chain.chainId));
  }

  if (query.chain !== undefined) {
    clauses.push(`${column} = $${params.length + 1}`);
    params.push(query.chain);
  }

  return clauses;
}
