import { defineChain, type Chain } from 'viem';
import {
  arbitrum,
  arbitrumSepolia,
  arc,
  avalanche,
  base,
  baseSepolia,
  bsc,
  celo,
  gnosis,
  goat,
  injective,
  linea,
  lukso,
  mainnet,
  mantle,
  mantleSepoliaTestnet,
  megaeth,
  metis,
  monad,
  monadTestnet,
  optimism,
  plasma,
  polygon,
  polygonAmoy,
  robinhood,
  scroll,
  sepolia,
  skaleBase,
  soneium,
  taiko,
  tempo,
  xLayer,
} from 'viem/chains';

/** Chains viem does not ship yet; defined from the public chain-list records. */
const gateLayer = defineChain({
  id: 10088,
  name: 'Gate Layer',
  nativeCurrency: { name: 'GT', symbol: 'GT', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://gatelayer-mainnet.gatenode.cc'] },
  },
  blockExplorers: {
    default: { name: 'GateScan', url: 'https://www.gatescan.org/gatelayer' },
  },
});

const billions = defineChain({
  id: 45056,
  name: 'Billions',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://rpc-mainnet.billions.network'] },
  },
  blockExplorers: {
    default: { name: 'Billions Explorer', url: 'https://explorer.billions.network' },
  },
});

/** Chain 360; imported as its own definition because of the symbol-name lint rule. */
const layer360 = defineChain({
  id: 360,
  name: 'Shape',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://mainnet.shape.network'] },
  },
  blockExplorers: {
    default: { name: 'ShapeScan', url: 'https://shapescan.xyz' },
  },
});

/** viem chain object per catalog id, shared by the browser clients and the indexer. */
const VIEM_CHAINS = new Map<number, Chain>([
  [421614, arbitrumSepolia],
  [42161, arbitrum],
  [42, lukso],
  [360, layer360],
  [196, xLayer],
  [10, optimism],
  [100, gnosis],
  [1088, metis],
  [1776, injective],
  [1868, soneium],
  [2345, goat],
  [4217, tempo],
  [4326, megaeth],
  [4663, robinhood],
  [5042, arc],
  [9745, plasma],
  [10088, gateLayer],
  [45056, billions],
  [42220, celo],
  [43114, avalanche],
  [59144, linea],
  [167000, taiko],
  [534352, scroll],
  [1187947933, skaleBase],
  [8453, base],
  [56, bsc],
  [1, mainnet],
  [137, polygon],
  [143, monad],
  [5000, mantle],
  [11155111, sepolia],
  [84532, baseSepolia],
  [80002, polygonAmoy],
  [10143, monadTestnet],
  [5003, mantleSepoliaTestnet],
]);

export function viemChainFor(chainId: number): Chain {
  const chain = VIEM_CHAINS.get(chainId);

  if (!chain) throw new Error(`No viem chain for ${chainId}`);

  return chain;
}
