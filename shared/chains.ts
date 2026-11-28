import { MAINNET_ROWS_A, MAINNET_ROWS_B, MAINNET_ROWS_C, TESTNET_ROWS } from './chainRows';
import { chainFromRow } from './chainRows/row';

/**
 * Every chain the explorer knows, in picker order. Pure data: the browser
 * maps it onto viem chain objects and the server reads it without a browser.
 *
 * Mainnets mirror 8004scan's EVM catalog. Start blocks are the IdentityRegistry
 * contract creation blocks where the public RPC exposes archive state, and the
 * earliest indexed registration otherwise, so a backfill never starts at genesis.
 */
export type { ChainRecord } from './chainTypes';

const MAINNET_ROWS = [...MAINNET_ROWS_A, ...MAINNET_ROWS_B, ...MAINNET_ROWS_C];

export const CHAIN_CATALOG = [
  ...MAINNET_ROWS.map((row) => chainFromRow(row, false)),
  ...TESTNET_ROWS.map((row) => chainFromRow(row, true)),
];

export function catalogChain(chainId: number): (typeof CHAIN_CATALOG)[number] | undefined {
  return CHAIN_CATALOG.find((chain) => chain.chainId === chainId);
}

/** The chains of one environment, in catalog order. */
export function catalogChainsOfEnv(testnet: boolean): (typeof CHAIN_CATALOG)[number][] {
  return CHAIN_CATALOG.filter((chain) => chain.testnet === testnet);
}
