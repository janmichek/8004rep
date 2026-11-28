import type { ChainColor, ChainRecord } from '../chainTypes';

// ERC-8004 registries share one address per chain family.
const TESTNET_ADDRESSES = {
  identity: '0x8004A818BFB912233c491871b3d84c89A494BD9e',
  reputation: '0x8004B663056A597Dffe9eCcC1965A193B7388713',
} as const;

const MAINNET_ADDRESSES = {
  identity: '0x8004A169FB4a3325136EB29fA0ceB6D2e539a432',
  reputation: '0x8004BAa17C55a88189AE136b182e5fdA19dE9b63',
} as const;

const TESTNET = {
  testnet: true,
  scanUrl: 'https://testnet.8004scan.io',
  ...TESTNET_ADDRESSES,
} as const;

const MAINNET = {
  testnet: false,
  scanUrl: 'https://8004scan.io',
  ...MAINNET_ADDRESSES,
} as const;

/** Row: id, code, name, shortName, slug, symbol, color, explorer, RPC, startBlock, logRange, confirmations, logsRpc?, logsLogRange? */
export type Row = readonly [
  number,
  string,
  string,
  string,
  string,
  string,
  ChainColor,
  string,
  string,
  bigint,
  bigint,
  number,
  string?,
  bigint?,
];

export function chainFromRow(row: Row, testnet: boolean): ChainRecord {
  const [
    chainId,
    code,
    name,
    shortName,
    slug,
    symbol,
    color,
    explorerUrl,
    rpcUrl,
    startBlock,
    logRange,
    confirmations,
    logsRpcUrl,
    logsLogRange,
  ] = row;

  const chain: ChainRecord = {
    ...(testnet ? TESTNET : MAINNET),
    chainId,
    code,
    name,
    shortName,
    slug,
    symbol,
    color,
    explorerUrl,
    defaultRpcUrl: rpcUrl,
    logRange,
    startBlock,
    confirmations,
  };

  if (logsRpcUrl) chain.defaultLogsRpcUrl = logsRpcUrl;

  if (logsLogRange) chain.logsLogRange = logsLogRange;

  return chain;
}
