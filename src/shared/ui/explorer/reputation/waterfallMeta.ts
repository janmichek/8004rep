import type { LadderId } from '../../../lib/explorer/data/trustReport';

export const STEP_DOCS = new Map<string, string>([
  ['all', 'raw-onchain'],
  ['revoked', 'revoked'],
  ['ratings', 'rating-only'],
  ['self', 'rating-only'],
  ['units', 'rating-unit'],
  ['cap', 'wallet-vote'],
  ['prior', 'prior'],
]);

/** Evidence rungs run dim → bright as the evidence gets stronger. */
export const LADDER_COLOR: Record<LadderId, string> = {
  bare: 'var(--cyan-600)',
  context: 'var(--cyan-400)',
  file: 'var(--cyan-300)',
};

export function barWidth(value: number | null): string {
  if (value === null) return '0%';

  return `${Math.max(0, Math.min(100, value))}%`;
}

export function deltaClass(delta: number | null | undefined): string {
  if ((delta ?? 0) < -0.05) return 'bar-delta down';

  if ((delta ?? 0) > 0.05) return 'bar-delta up';

  return 'bar-delta';
}
