import { expect, test } from '@playwright/test';

const networks = [
  {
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
    syncedAt: 2_000_000_000,
    headBlock: 10_100,
    lagBlocks: 100,
    indexed: true,
  },
];

const feed = {
  items: [
    {
      chainId: 8453,
      tokenId: '7',
      client: '0x2222222222222222222222222222222222222222',
      index: 0,
      value: 4,
      tag1: 'starred',
      revoked: false,
      createdAt: 1_700_000_000,
      txHash: '0xabc',
      agentName: 'Atlas Broker',
      agentOwner: '0x1111111111111111111111111111111111111111',
    },
  ],
  hasMore: true,
};

test('renders the indexed feedback feed and requests one older page', async ({ page }) => {
  const requested: URL[] = [];

  await page.route(/\/api\/networks$/, (route) => route.fulfill({ json: networks }));
  await page.route(/\/api\/feedbacks(\?|$)/, (route) => {
    requested.push(new URL(route.request().url()));

    return route.fulfill({ json: feed });
  });

  await page.goto('/feedbacks/all');

  await expect(page.locator('.table-wrap tbody tr')).toHaveCount(1);
  await expect(page.locator('.table-wrap')).toContainText('Atlas Broker');
  await expect(page.locator('.table-wrap')).toContainText('starred');
  await expect(page.getByText('1 feedback rows')).toBeVisible();

  const first = requested[0];
  expect(first?.searchParams.get('env')).toBe('mainnet');
  expect(first?.searchParams.get('page')).toBe('0');
  expect(first?.searchParams.get('pageSize')).toBe('100');

  await page.getByRole('button', { name: 'Load older feedback' }).click();
  await expect.poll(() => requested.some((url) => url.searchParams.get('page') === '1')).toBe(true);
});
