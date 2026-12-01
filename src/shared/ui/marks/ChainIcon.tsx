import { useMemo } from 'react';
import { Hint } from '../explorer/Hint';
import { hashText } from './hash';

type Props = {
  chainId?: number | undefined;
  name?: string | undefined;
  size?: number | undefined;
};

type Mark = {
  file: string;
  label: string;
};

/**
 * Officially supplied chain logos, served from /chains. Testnets reuse the
 * parent logo; the testnet context is carried by the surrounding label.
 */
const LOGO_ROWS = [
  [1, 'ethereum.svg', 'Ethereum'],
  [10, 'optimism.svg', 'Optimism'],
  [42, 'lukso.svg', 'LUKSO'],
  [56, 'bsc.svg', 'BSC'],
  [100, 'gnosis.svg', 'Gnosis'],
  [137, 'polygon.svg', 'Polygon'],
  [143, 'monad.svg', 'Monad'],
  [196, 'xlayer.svg', 'X Layer'],
  [360, 'shape.svg', 'Shape'],
  [1088, 'metis.svg', 'Metis'],
  [1776, 'injective.svg', 'Injective'],
  [1868, 'soneium.webp', 'Soneium'],
  [2345, 'goat.svg', 'GOAT'],
  [4217, 'tempo.svg', 'Tempo'],
  [4326, 'megaeth.svg', 'MegaETH'],
  [4663, 'robinhood.jpg', 'Robinhood Chain'],
  [5000, 'mantle.svg', 'Mantle'],
  [5042, 'arc.png', 'Arc'],
  [8453, 'base.svg', 'Base'],
  [9745, 'plasma.svg', 'Plasma'],
  [10088, 'gate-layer.png', 'Gate Layer'],
  [42161, 'arbitrum.svg', 'Arbitrum'],
  [42220, 'celo.svg', 'Celo'],
  [43114, 'avalanche.svg', 'Avalanche'],
  [45056, 'billions.svg', 'Billions'],
  [59144, 'linea.svg', 'Linea'],
  [167000, 'taiko.svg', 'Taiko'],
  [534352, 'scroll.svg', 'Scroll'],
  [1187947933, 'skale.svg', 'SKALE Base'],
  // Testnets
  [11155111, 'ethereum.svg', 'Ethereum Sepolia'],
  [84532, 'base.svg', 'Base Sepolia'],
  [421614, 'arbitrum.svg', 'Arbitrum Sepolia'],
  [80002, 'polygon.svg', 'Polygon Amoy'],
  [10143, 'monad.svg', 'Monad Testnet'],
  [5003, 'mantle.svg', 'Mantle Sepolia'],
] satisfies ReadonlyArray<readonly [number, string, string]>;

const LOGOS = new Map<number, Mark>(
  LOGO_ROWS.map(([chainId, file, label]) => [chainId, { file, label }])
);

const NAMED: Array<{ needle: string; file: string }> = [
  { needle: 'ethereum', file: 'ethereum.svg' },
  { needle: 'optimism', file: 'optimism.svg' },
  { needle: 'arbitrum', file: 'arbitrum.svg' },
  { needle: 'polygon', file: 'polygon.svg' },
  { needle: 'base', file: 'base.svg' },
  { needle: 'bsc', file: 'bsc.svg' },
  { needle: 'monad', file: 'monad.svg' },
  { needle: 'celo', file: 'celo.svg' },
  { needle: 'gnosis', file: 'gnosis.svg' },
  { needle: 'linea', file: 'linea.svg' },
  { needle: 'scroll', file: 'scroll.svg' },
  { needle: 'mantle', file: 'mantle.svg' },
  { needle: 'avalanche', file: 'avalanche.svg' },
  { needle: 'taiko', file: 'taiko.svg' },
  { needle: 'metis', file: 'metis.svg' },
  { needle: 'soneium', file: 'soneium.webp' },
  { needle: 'shape', file: 'shape.svg' },
  { needle: 'injective', file: 'injective.svg' },
  { needle: 'tempo', file: 'tempo.svg' },
  { needle: 'lukso', file: 'lukso.svg' },
  { needle: 'goat', file: 'goat.svg' },
  { needle: 'megaeth', file: 'megaeth.svg' },
  { needle: 'robinhood', file: 'robinhood.jpg' },
  { needle: 'arc', file: 'arc.png' },
  { needle: 'plasma', file: 'plasma.svg' },
  { needle: 'gate', file: 'gate-layer.png' },
  { needle: 'billions', file: 'billions.svg' },
  { needle: 'skale', file: 'skale.svg' },
  { needle: 'xlayer', file: 'xlayer.svg' },
];

function resolveLogo(chainId: number | undefined, name: string | undefined): string | undefined {
  if (chainId !== undefined) {
    const known = LOGOS.get(chainId);

    if (known) return known.file;
  }

  const lower = (name ?? '').toLowerCase();

  for (const entry of NAMED) {
    if (lower.includes(entry.needle)) return entry.file;
  }

  return undefined;
}

export function ChainIcon({ chainId, name, size = 16 }: Props) {
  const file = useMemo(() => resolveLogo(chainId, name), [chainId, name]);
  const known = chainId === undefined ? undefined : LOGOS.get(chainId);
  const label = known?.label ?? name ?? 'Chain';
  const hue = ((chainId ?? hashText(name || 'chain')) * 47) % 360;

  if (!file) {
    return (
      <Hint text={label} plain>
        <span
          className="chain-icon chain-icon-fallback"
          style={{ width: size, height: size, background: `hsl(${hue} 62% 42%)` }}
          aria-hidden="true"
        >
          {label.trim().charAt(0).toUpperCase() || '?'}
        </span>
      </Hint>
    );
  }

  return (
    <Hint text={label} plain>
      <span className="chain-icon" style={{ width: size, height: size }} aria-hidden="true">
        <img src={`/chains/${file}`} alt="" loading="lazy" decoding="async" />
      </span>
    </Hint>
  );
}
