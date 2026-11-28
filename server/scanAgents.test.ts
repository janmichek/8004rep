import { afterEach, describe, expect, test, vi } from 'vitest';
import { fetchAgentPage, ScanUpstreamError, toAgent } from './scanAgents';

afterEach(() => {
  vi.unstubAllGlobals();
});

const row = {
  chain_id: 8453,
  token_id: '7',
  owner_address: '0x1111111111111111111111111111111111111111',
  name: 'Atlas',
  description: 'broker',
  image_url: 'https://img.example/a.png',
  supported_protocols: ['MCP'],
  x402_supported: true,
  total_score: 80,
  average_score: 4,
  total_feedbacks: 3,
  is_testnet: false,
  created_at: '2026-01-02T00:00:00.000Z',
};

describe('toAgent', () => {
  test('maps a scored row and leaves an empty name off the contract', () => {
    const agent = toAgent({ ...row, name: '' });

    expect(agent.score).toBe(80);
    expect(agent.feedbackCount).toBe(3);
    expect(agent.unrated).toBe(false);
    expect(agent.name).toBeUndefined();
    expect(agent.createdAt).toBe(Math.floor(Date.parse(row.created_at) / 1000));
  });

  test('treats a row with no score and no feedback as unrated', () => {
    const agent = toAgent({
      chain_id: 1,
      token_id: 1,
      total_score: null,
    });

    expect(agent.unrated).toBe(true);
    expect(agent.score).toBeNull();
    expect(agent.createdAt).toBeUndefined();
  });
});

describe('fetchAgentPage', () => {
  test('requests a sorted page and skips a malformed row', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        Response.json({
          success: true,
          data: [row, { chain_id: 'nope' }],
          meta: { pagination: { total: 2, hasMore: true } },
        })
      )
    );

    const page = await fetchAgentPage({
      q: 'atlas',
      chain: 8453,
      env: 'mainnet',
      sort: 'score',
      order: 'asc',
      page: 1,
      pageSize: 10,
    });

    expect(page.items).toHaveLength(1);
    expect(page.total).toBe(2);
    expect(page.hasMore).toBe(true);
  });

  test('loads starred ids and drops an unexpected detail', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url.endsWith('/8453/7')) return Response.json({ success: true, data: row });

        return Response.json({ success: true, data: { nope: true } });
      })
    );

    const page = await fetchAgentPage({ ids: '8453:7,nope,1:abc' });

    expect(page.items.map((item) => item.tokenId)).toEqual(['7']);
    expect(page.hasMore).toBe(false);
  });

  test('drops a detail that is not an agent and a list with no pagination', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ success: true, data: { nope: true } }))
    );

    const byId = await fetchAgentPage({ ids: '8453:7' });

    expect(byId.items).toEqual([]);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('nope', { status: 200 }))
    );

    const broken = await fetchAgentPage({ ids: '1:2' });

    expect(broken.items).toEqual([]);

    await expect(fetchAgentPage({ env: 'testnet', sort: 'feedback' })).rejects.toThrow(
      'unexpected agent list'
    );

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json({ success: true, data: [row] }))
    );

    const page = await fetchAgentPage({});

    expect(page.total).toBe(1);
    expect(page.hasMore).toBe(false);
  });

  test('forwards a rate limit', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 429, headers: { 'retry-after': '12' } }))
    );

    await expect(fetchAgentPage({})).rejects.toMatchObject({ status: 429, retryAfter: '12' });
  });

  test('rejects an unexpected envelope and a date-shaped retry header', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"success":false}', { status: 200 }))
    );

    await expect(fetchAgentPage({})).rejects.toThrow('unexpected agent list');

    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(null, { status: 502, headers: { 'retry-after': 'Wed, 21 Oct 2015' } })
      )
    );

    const error = await fetchAgentPage({}).catch((cause: unknown) => cause);

    expect(error).toBeInstanceOf(ScanUpstreamError);
    expect(error).toMatchObject({ retryAfter: undefined });
  });
});
