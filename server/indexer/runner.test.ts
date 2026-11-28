import { describe, expect, it } from 'vitest';
import { catalogChain } from '../../shared/chains';
import type { ChainRecord } from '../../shared/chains';
import { orderedChains } from './runner';

function must(chainId: number): ChainRecord {
  const chain = catalogChain(chainId);

  if (!chain) throw new Error(`missing chain ${chainId}`);

  return chain;
}

const catalog = [must(56), must(8453), must(1)];

describe('orderedChains', () => {
  it('puts the default primary chains ahead of the rest', () => {
    const ordered = orderedChains(catalog, undefined, undefined);

    expect(ordered.map((item) => item.chainId)).toEqual([1, 8453, 56]);
  });

  it('keeps an explicit chain list and still leads with primaries', () => {
    const ordered = orderedChains(catalog, '56,8453', '8453');

    expect(ordered.map((item) => item.chainId)).toEqual([8453, 56]);
  });

  it('drops chain ids that are not in the catalog', () => {
    expect(orderedChains(catalog, '404', undefined)).toEqual([]);
  });
});
