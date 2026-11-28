import { describe, expect, it } from 'vitest';
import type { QueryParam, Sql } from './client';
import { createFeedbackStore } from './feedbackStore';

type Call = { query: string; params: readonly QueryParam[] };

function fakeSql(handler: (query: string, params: readonly QueryParam[]) => object[]) {
  const calls: Call[] = [];

  const db: Sql = {
    async query(query, params = []) {
      calls.push({ query, params });

      return handler(query, params);
    },
    async transaction<T>(run: (tx: Sql) => Promise<T>) {
      return run(db);
    },
    async close() {},
  };

  return { db, calls };
}

const ROW = {
  chain_id: 8453,
  token_id: '7',
  client_address: '0x2222222222222222222222222222222222222222',
  feedback_index: '1',
  value_scaled: 4,
  tag1: 'starred',
  tag2: 'quality',
  endpoint: 'https://endpoint.example',
  feedback_uri: 'ipfs://feedback.json',
  revoked: false,
  created_at: '1700000000',
  tx_hash: '0xabc',
  agent_name: 'Atlas',
  owner: '0x1111111111111111111111111111111111111111',
  agent_wallet: '0x3333333333333333333333333333333333333333',
};

const BARE = {
  ...ROW,
  token_id: '8',
  feedback_index: '2',
  tag1: null,
  tag2: null,
  endpoint: null,
  feedback_uri: null,
  agent_name: null,
  owner: null,
  agent_wallet: null,
};

describe('feedbackStore', () => {
  it('lists a page with agent metadata and an extra row for more', async () => {
    const { db, calls } = fakeSql(() => [ROW, BARE]);

    const page = await createFeedbackStore(db).listFeedback({
      chain: 8453,
      page: 1,
      pageSize: 1,
    });

    expect(page.hasMore).toBe(true);
    expect(page.items).toEqual([
      {
        chainId: 8453,
        tokenId: '7',
        client: ROW.client_address,
        index: 1,
        value: 4,
        tag1: 'starred',
        tag2: 'quality',
        endpoint: ROW.endpoint,
        feedbackURI: ROW.feedback_uri,
        revoked: false,
        createdAt: 1_700_000_000,
        txHash: ROW.tx_hash,
        agentName: 'Atlas',
        agentOwner: ROW.owner,
        agentWallet: ROW.agent_wallet,
      },
    ]);
    expect(calls[0]?.query).toContain('WHERE f.chain_id = $1');
    expect(calls[0]?.query).toContain('LIMIT $2 OFFSET $3');
    expect(calls[0]?.params).toEqual([8453, 2, 1]);
  });

  it('drops empty optional fields instead of sending nulls', async () => {
    const { db } = fakeSql(() => [BARE]);
    const page = await createFeedbackStore(db).listFeedback({ pageSize: 2 });

    const item = page.items[0];

    expect(page.hasMore).toBe(false);
    expect(item).not.toHaveProperty('tag1');
    expect(item).not.toHaveProperty('agentOwner');
    expect(item).not.toHaveProperty('agentWallet');
  });

  it('filters an environment with an array parameter and keeps paging defaults', async () => {
    const { db, calls } = fakeSql(() => []);
    const page = await createFeedbackStore(db).listFeedback({ env: 'testnet' });

    expect(page).toEqual({ items: [], hasMore: false });
    expect(calls[0]?.query).toContain('WHERE f.chain_id = ANY($1)');
    expect(calls[0]?.query).toContain('LIMIT $2 OFFSET $3');
    expect(Array.isArray(calls[0]?.params[0])).toBe(true);
    expect(calls[0]?.params).toEqual([expect.any(Array), 101, 0]);
  });

  it('combines an environment with a single chain', async () => {
    const { db, calls } = fakeSql(() => []);
    await createFeedbackStore(db).listFeedback({ env: 'mainnet', chain: 8453 });

    expect(calls[0]?.query).toContain('f.chain_id = ANY($1)');
    expect(calls[0]?.query).toContain('f.chain_id = $2');
    expect(calls[0]?.query).toContain('LIMIT $3 OFFSET $4');
    expect(calls[0]?.params.slice(1)).toEqual([8453, 101, 0]);
  });

  it('reads an unfiltered page with no where clause', async () => {
    const { db, calls } = fakeSql(() => []);
    await createFeedbackStore(db).listFeedback({ page: 2, pageSize: 10 });

    expect(calls[0]?.query).not.toContain('WHERE');
    expect(calls[0]?.query).toContain('LIMIT $1 OFFSET $2');
    expect(calls[0]?.params).toEqual([11, 20]);
  });
});
