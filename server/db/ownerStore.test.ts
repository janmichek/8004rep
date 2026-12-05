import { describe, expect, it } from 'vitest';
import type { QueryParam, Sql } from './client';
import { createOwnerStore } from './ownerStore';

type Call = { query: string; params: readonly QueryParam[] };

function fakeSql(rows: object[]) {
  const calls: Call[] = [];

  const db: Sql = {
    async query(query, params = []) {
      calls.push({ query, params });

      return rows;
    },
    async transaction<T>(run: (tx: Sql) => Promise<T>) {
      return run(db);
    },
    async close() {},
  };

  return { db, calls };
}

const OWNER = '0x1111111111111111111111111111111111111111';
const OTHER = '0x2222222222222222222222222222222222222222';

const RESULT = {
  scanned: '3',
  total: '2',
  items: [
    { owner: OWNER, agents: '2', chain_id: '8453', chain_agents: '2', latest: '9' },
    { owner: OWNER, agents: '2', chain_id: '1', chain_agents: '1', latest: '4' },
    { owner: OTHER, agents: '1', chain_id: '8453', chain_agents: '1', latest: '8' },
  ],
};

describe('ownerStore', () => {
  it('folds one owner across chains and keeps the main chain newest agent', async () => {
    const { db, calls } = fakeSql([RESULT]);
    const directory = await createOwnerStore(db).listOwners({ chain: 8453 });

    expect(directory).toEqual({
      items: [
        {
          owner: OWNER,
          agents: 2,
          chainIds: [8453, 1],
          latest: { chainId: 8453, tokenId: '9' },
        },
        {
          owner: OTHER,
          agents: 1,
          chainIds: [8453],
          latest: { chainId: 8453, tokenId: '8' },
        },
      ],
      total: 2,
      scanned: 3,
      hasMore: false,
    });
    expect(calls[0]?.query).toContain('unnest($1::int[])');
    expect(calls[0]?.query).toContain('CROSS JOIN LATERAL');
    expect(calls[0]?.query).toContain('LIMIT $2');
    expect(calls[0]?.query).toContain('LIMIT $3');
    expect(calls[0]?.params).toEqual([[8453], 300, 10_000]);
  });

  it('filters an environment and honors an explicit window', async () => {
    const { db, calls } = fakeSql([{ scanned: 0, total: 0, items: [] }]);
    const directory = await createOwnerStore(db).listOwners({ env: 'mainnet', window: 500 });

    expect(directory.items).toEqual([]);
    expect(calls[0]?.query).toContain('unnest($1::int[])');
    expect(calls[0]?.query).toContain('LIMIT $2');
    expect(calls[0]?.params[1]).toBe(500);
    expect(calls[0]?.params[2]).toBe(10_000);
    expect(calls[0]?.params[0]).toEqual(expect.any(Array));
  });

  it('returns an empty directory when the chain is outside the environment', async () => {
    const { db, calls } = fakeSql([]);
    const directory = await createOwnerStore(db).listOwners({ env: 'mainnet', chain: 84_532 });

    expect(directory).toEqual({ items: [], total: 0, scanned: 0, hasMore: false });
    expect(calls).toHaveLength(0);
  });

  it('flags a capped directory and tolerates an empty result set', async () => {
    const { db } = fakeSql([{ scanned: 20_000, total: 10_001, items: [] }]);
    const directory = await createOwnerStore(db).listOwners({});

    expect(directory).toMatchObject({ items: [], total: 10_001, scanned: 20_000, hasMore: true });
  });

  it('returns an empty directory when the query produced no row', async () => {
    const { db } = fakeSql([]);
    const directory = await createOwnerStore(db).listOwners({});

    expect(directory).toEqual({ items: [], total: 0, scanned: 0, hasMore: false });
  });
});

describe('listOwnerDirectory', () => {
  it('pages the whole directory by owner count', async () => {
    const { db, calls } = fakeSql([RESULT]);

    const directory = await createOwnerStore(db).listOwnerDirectory({
      chain: 8453,
      page: 1,
      pageSize: 25,
    });

    expect(directory).toEqual({
      items: [
        {
          owner: OWNER,
          agents: 2,
          chainIds: [8453, 1],
          latest: { chainId: 8453, tokenId: '9' },
        },
        {
          owner: OTHER,
          agents: 1,
          chainIds: [8453],
          latest: { chainId: 8453, tokenId: '8' },
        },
      ],
      total: 2,
      scanned: 3,
      hasMore: false,
    });
    expect(calls[0]?.query).toContain('ORDER BY agents DESC, owner ASC');
    expect(calls[0]?.query).toContain('LIMIT $2 OFFSET $3');
    expect(calls[0]?.params).toEqual([[8453], 25, 25]);
  });

  it('defaults to the first page of 25 owners', async () => {
    const { db, calls } = fakeSql([{ total: 0, scanned: 0, items: [] }]);

    await createOwnerStore(db).listOwnerDirectory({ env: 'mainnet' });

    expect(calls[0]?.params).toEqual([expect.any(Array), 25, 0]);
  });

  it('flags a page with owners left behind', async () => {
    const { db } = fakeSql([{ total: 60, scanned: 90, items: [] }]);

    const directory = await createOwnerStore(db).listOwnerDirectory({
      chain: 8453,
      pageSize: 25,
    });

    expect(directory).toMatchObject({ total: 60, scanned: 90, hasMore: true });
  });

  it('returns an empty page when the chain is outside the environment', async () => {
    const { db, calls } = fakeSql([]);

    const directory = await createOwnerStore(db).listOwnerDirectory({
      env: 'mainnet',
      chain: 84_532,
    });

    expect(directory).toEqual({ items: [], total: 0, scanned: 0, hasMore: false });
    expect(calls).toHaveLength(0);
  });
});
