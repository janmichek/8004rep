import { afterEach, expect, test, vi } from 'vitest';
import { REP_SPEC, buildReputationReport } from '@shared/reputation';
import { reputationSpecSchema } from '@shared/schemas';
import {
  fetchAgentDetail,
  fetchAgentReputation,
  fetchAgents,
  fetchFeedbacks,
  fetchNetworks,
  fetchNetworkStats,
  fetchOwnerDirectory,
  fetchOwners,
  fetchReputationSpec,
} from './client';
import { fetchReviewers } from './reviewers';

afterEach(() => {
  vi.unstubAllGlobals();
});

const agent = {
  chainId: 8453,
  tokenId: '42',
  name: 'Atlas Broker',
  description: 'A test agent',
  imageUrl: 'https://example.com/atlas.png',
  owner: '0x1111111111111111111111111111111111111111',
  protocols: ['MCP'],
  x402: false,
  score: 72,
  ciLow: 64,
  ciHigh: 80,
  confidence: 'medium',
  unrated: false,
  rawAverage: 80,
  ratedRows: 18,
  uniqueWallets: 6,
  feedbackCount: 18,
  formulaVersion: 'rep-1.0',
  createdAt: 1_736_154_840,
  testnet: false,
};

const network = {
  code: 'BASE',
  name: 'Base',
  shortName: 'Base',
  slug: 'base',
  symbol: 'B',
  color: 'blue',
  chainId: 8453,
  testnet: false,
  lastIndexedBlock: 10_000,
  syncStatus: 'ok',
  syncedAt: 1_764_000_000,
  headBlock: null,
  lagBlocks: null,
  indexed: false,
};

const detail = {
  chainId: 8453,
  tokenId: '42',
  name: 'Atlas Broker',
  description: null,
  imageUrl: null,
  owner: null,
  agentWallet: null,
  agentUri: null,
  active: null,
  x402: false,
  protocols: [],
  supportedTrust: [],
  services: [],
  version: null,
  registeredAt: 1_736_154_840,
  feedbackCount: 0,
  testnet: false,
  tagScales: {},
  feedback: [],
};

function reputation() {
  const report = buildReputationReport([], { now: 1_700_000_000 });

  return {
    chainId: 8453,
    tokenId: '42',
    formulaVersion: 'rep-1.0',
    computedAt: 1_700_000_000,
    contentHash: `0x${'ab'.repeat(32)}`,
    tagScales: {},
    report: {
      score: report.score,
      interval: report.interval,
      confidence: report.confidence,
      unrated: report.unrated,
      raw: report.raw,
      rawRatings: report.rawRatings,
      inflation: report.inflation,
      cost: report.cost,
      funnel: report.funnel,
      concentration: report.concentration,
      contributions: report.contributions,
      waterfall: report.waterfall,
      counts: report.counts,
      byKind: report.byKind,
      telemetry: report.telemetry,
      findings: report.findings,
      responsiveness: report.responsiveness,
    },
  };
}

test('fetchAgents throws when the response is not ok', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 503 }))
  );

  await expect(fetchAgents()).rejects.toThrow('Request failed: 503');
});

test('fetchAgents forwards the sort and maps the token id to a bigint', async () => {
  const page = { items: [agent], total: 1, hasMore: false };

  const fetchMock = vi.fn(async (request: Request) => {
    const url = new URL(request.url);

    expect(url.pathname).toBe('/api/agents');
    expect(url.searchParams.get('sort')).toBe('score');
    expect(url.searchParams.get('order')).toBe('asc');
    expect(url.searchParams.get('page')).toBe('1');
    expect(url.searchParams.get('pageSize')).toBe('10');
    expect(url.searchParams.get('chain')).toBe('8453');
    expect(url.searchParams.get('q')).toBe('atlas');
    expect(url.searchParams.get('env')).toBe('mainnet');
    expect(url.searchParams.get('ratedOnly')).toBe('true');

    return Response.json(page);
  });

  vi.stubGlobal('fetch', fetchMock);

  const result = await fetchAgents({
    q: 'atlas',
    chain: 8453,
    env: 'mainnet',
    sort: 'score',
    order: 'asc',
    page: 1,
    pageSize: 10,
    ratedOnly: true,
  });

  expect(result.items[0]).toEqual({ ...agent, owner: agent.owner, tokenId: 42n });
  expect(fetchMock).toHaveBeenCalledOnce();
});

test('fetchNetworks throws when the response is not ok', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 502 }))
  );

  await expect(fetchNetworks()).rejects.toThrow('Request failed: 502');
});

test('fetchNetworks returns parsed networks', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json([network]))
  );

  await expect(fetchNetworks()).resolves.toEqual([network]);
});

test('fetchAgentDetail and fetchAgentReputation call the owned endpoints', async () => {
  const paths: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      const url = new URL(request.url);
      paths.push(url.pathname);

      return url.pathname.endsWith('/reputation')
        ? Response.json(reputation())
        : Response.json(detail);
    })
  );

  await expect(fetchAgentDetail(8453, '42')).resolves.toEqual(detail);
  await expect(fetchAgentReputation(8453, '42')).resolves.toMatchObject({
    formulaVersion: 'rep-1.0',
  });
  expect(paths).toEqual(['/api/agents/8453/42', '/api/agents/8453/42/reputation']);
});

test('fetchAgentDetail throws on a missing agent', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 404 }))
  );

  await expect(fetchAgentDetail(8453, '404')).rejects.toThrow('Request failed: 404');
  await expect(fetchAgentReputation(8453, '404')).rejects.toThrow('Request failed: 404');
});

test('fetchNetworkStats reads the chain totals', async () => {
  const body = {
    chainId: 8453,
    totalAgents: 100,
    ratedAgents: 40,
    totalFeedback: 900,
    feedback30d: 30,
    lastIndexedBlock: 10_000,
    syncedAt: 1_764_000_000,
  };

  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      expect(new URL(request.url).pathname).toBe('/api/networks/8453/stats');

      return Response.json(body);
    })
  );

  await expect(fetchNetworkStats(8453)).resolves.toEqual(body);
});

test('fetchNetworkStats and fetchReputationSpec surface failures', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 503 }))
  );

  await expect(fetchNetworkStats(8453)).rejects.toThrow('Request failed: 503');
  await expect(fetchReputationSpec()).rejects.toThrow('Request failed: 503');
});

test('fetchReputationSpec reads the published spec', async () => {
  const spec = reputationSpecSchema.parse(REP_SPEC);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (request: Request) => {
      expect(new URL(request.url).pathname).toBe('/api/reputation/spec');

      return Response.json(spec);
    })
  );

  await expect(fetchReputationSpec()).resolves.toEqual(spec);
});

test('fetchFeedbacks forwards paging and maps the row for the explorer', async () => {
  const row = {
    chainId: 8453,
    tokenId: '42',
    client: '0x2222222222222222222222222222222222222222',
    index: 0,
    value: 4,
    tag1: 'starred',
    tag2: 'quality',
    endpoint: 'https://endpoint.example',
    feedbackURI: 'ipfs://feedback.json',
    revoked: false,
    createdAt: 1_700_000_000,
    txHash: '0xabc',
    agentName: 'Atlas',
    agentOwner: '0x1111111111111111111111111111111111111111',
    agentWallet: '0x3333333333333333333333333333333333333333',
  };

  const fetchMock = vi.fn(async (request: Request) => {
    const url = new URL(request.url);

    expect(url.pathname).toBe('/api/feedbacks');
    expect(url.searchParams.get('env')).toBe('mainnet');
    expect(url.searchParams.get('chain')).toBe('8453');
    expect(url.searchParams.get('page')).toBe('1');
    expect(url.searchParams.get('pageSize')).toBe('10');

    return Response.json({ items: [row], hasMore: true });
  });

  vi.stubGlobal('fetch', fetchMock);

  const result = await fetchFeedbacks({
    env: 'mainnet',
    chain: 8453,
    page: 1,
    pageSize: 10,
  });

  expect(result.hasMore).toBe(true);
  expect(result.items[0]).toEqual({
    chainId: row.chainId,
    tokenId: 42n,
    client: row.client,
    index: row.index,
    value: row.value,
    tag1: row.tag1,
    tag2: row.tag2,
    endpoint: row.endpoint,
    feedbackURI: row.feedbackURI,
    revoked: row.revoked,
    createdAt: row.createdAt,
    agentName: row.agentName,
    agentOwner: row.agentOwner,
    agentWallet: row.agentWallet,
  });
  expect(fetchMock).toHaveBeenCalledOnce();
});

test('fetchFeedbacks throws when the response is not ok', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 503 }))
  );

  await expect(fetchFeedbacks()).rejects.toThrow('Request failed: 503');
});

test('fetchOwners forwards the window and maps token ids to bigints', async () => {
  const directory = {
    items: [
      {
        owner: '0x1111111111111111111111111111111111111111',
        agents: 2,
        chainIds: [8453, 1],
        latest: { chainId: 8453, tokenId: '9' },
      },
    ],
    total: 1,
    scanned: 2,
    hasMore: false,
  };

  const fetchMock = vi.fn(async (request: Request) => {
    const url = new URL(request.url);

    expect(url.pathname).toBe('/api/owners');
    expect(url.searchParams.get('env')).toBe('mainnet');
    expect(url.searchParams.get('chain')).toBe('8453');
    expect(url.searchParams.get('window')).toBe('100');

    return Response.json(directory);
  });

  vi.stubGlobal('fetch', fetchMock);

  const result = await fetchOwners({ env: 'mainnet', chain: 8453, window: 100 });

  expect(result.items[0]).toMatchObject({
    owner: directory.items[0]?.owner,
    agents: 2,
    chainIds: [8453, 1],
    latest: { chainId: 8453, tokenId: 9n },
  });
  expect(result).toMatchObject({ total: 1, scanned: 2, hasMore: false });
  expect(fetchMock).toHaveBeenCalledOnce();
});

test('fetchOwners throws when the response is not ok', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 502 }))
  );

  await expect(fetchOwners()).rejects.toThrow('Request failed: 502');
});

test('fetchOwnerDirectory forwards the page and maps token ids to bigints', async () => {
  const directory = {
    items: [
      {
        owner: '0x1111111111111111111111111111111111111111',
        agents: 2,
        chainIds: [8453, 1],
        latest: { chainId: 8453, tokenId: '9' },
      },
    ],
    total: 40,
    scanned: 90,
    hasMore: true,
  };

  const fetchMock = vi.fn(async (request: Request) => {
    const url = new URL(request.url);

    expect(url.pathname).toBe('/api/owners/directory');
    expect(url.searchParams.get('env')).toBe('mainnet');
    expect(url.searchParams.get('chain')).toBe('8453');
    expect(url.searchParams.get('page')).toBe('1');
    expect(url.searchParams.get('pageSize')).toBe('25');

    return Response.json(directory);
  });

  vi.stubGlobal('fetch', fetchMock);

  const result = await fetchOwnerDirectory({
    env: 'mainnet',
    chain: 8453,
    page: 1,
    pageSize: 25,
  });

  expect(result.items[0]).toMatchObject({
    owner: directory.items[0]?.owner,
    agents: 2,
    chainIds: [8453, 1],
    latest: { chainId: 8453, tokenId: 9n },
  });
  expect(result).toMatchObject({ total: 40, scanned: 90, hasMore: true });
  expect(fetchMock).toHaveBeenCalledOnce();
});

test('fetchOwnerDirectory throws when the response is not ok', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 502 }))
  );

  await expect(fetchOwnerDirectory()).rejects.toThrow('Request failed: 502');
});

test('fetchReviewers forwards the page and maps the directory', async () => {
  const directory = {
    items: [
      {
        address: '0x2222222222222222222222222222222222222222',
        reviews: 12,
        agents: 3,
        ratingAverage: 74.5,
        chainIds: [8453, 1],
        flags: ['bulk', 'mass'],
      },
    ],
    total: 40,
    reviews: 900,
    hasMore: true,
  };

  const fetchMock = vi.fn(async (request: Request) => {
    const url = new URL(request.url);

    expect(url.pathname).toBe('/api/reviewers');
    expect(url.searchParams.get('env')).toBe('mainnet');
    expect(url.searchParams.get('chain')).toBe('8453');
    expect(url.searchParams.get('page')).toBe('1');
    expect(url.searchParams.get('pageSize')).toBe('25');

    return Response.json(directory);
  });

  vi.stubGlobal('fetch', fetchMock);

  const result = await fetchReviewers({ env: 'mainnet', chain: 8453, page: 1, pageSize: 25 });

  expect(result.items[0]).toEqual({
    address: directory.items[0]?.address,
    rows: 12,
    agents: 3,
    ratingAverage: 74.5,
    labels: ['bulk', 'mass'],
    chainIds: [8453, 1],
  });
  expect(result).toMatchObject({ total: 40, reviews: 900, hasMore: true });
  expect(fetchMock).toHaveBeenCalledOnce();
});

test('fetchReviewers throws when the response is not ok', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 503 }))
  );

  await expect(fetchReviewers()).rejects.toThrow('Request failed: 503');
});
