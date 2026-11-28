/** Chart series shape; mirrors the old Vue palette module. */
export type Series = { key: string; label: string; color: string };

/**
 * Chart colors. Every series is a shade of the brand cyan (#22d3ee); weight
 * classes are ordered states, so they run light → dark (full weight → revoked).
 * A legend and per-column tooltips always carry the meaning alongside the color.
 */
export const WEIGHT_SERIES: Series[] = [
  { key: 'clean', label: 'full weight', color: 'var(--cyan-300)' },
  { key: 'discounted', label: 'discounted', color: 'var(--cyan-400)' },
  { key: 'zero', label: 'weight 0', color: 'var(--cyan-500)' },
  { key: 'revoked', label: 'revoked', color: 'var(--cyan-600)' },
];

/** Single-series magnitude (distributions, volumes). */
export const COUNT_SERIES: Series[] = [
  { key: 'count', label: 'reviews', color: 'var(--cyan-400)' },
];

export type WeightClass = 'clean' | 'discounted' | 'zero' | 'revoked';

export function weightClass(revoked: boolean, weight: number): WeightClass {
  if (revoked) return 'revoked';

  if (weight === 0) return 'zero';

  if (weight < 1) return 'discounted';

  return 'clean';
}

export const WEIGHT_LABELS: Record<string, string> = Object.fromEntries(
  WEIGHT_SERIES.map((series) => [series.key, series.label])
);
