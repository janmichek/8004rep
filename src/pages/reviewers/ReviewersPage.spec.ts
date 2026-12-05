import { expect, test } from '@playwright/test';

const now = Math.floor(Date.now() / 1000);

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
    syncedAt: now,
    headBlock: 10_100,
    lagBlocks: 100,
    indexed: true,
  },
];

function reviewer(address: string, reviews: number) {
  return {
    address,
    reviews,
    agents: 5,
    ratingAverage: 80,
    chainIds: [8453],
    flags: ['bulk'],
  };
}

test('pages the reviewer directory through the API', async ({ page }) => {
  const requests: string[] = [];

  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());

    if (url.pathname === '/api/networks') return route.fulfill({ json: networks });

    if (url.pathname === '/api/reviewers') {
      requests.push(url.search);

      const items =
        url.searchParams.get('page') === '0'
          ? [reviewer('0x1111111111111111111111111111111111111111', 12)]
          : [reviewer('0x2222222222222222222222222222222222222222', 8)];

      return route.fulfill({ json: { items, total: 60, reviews: 900, hasMore: true } });
    }

    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost') return route.continue();

    return route.fulfill({ status: 404, json: { error: 'not mocked' } });
  });

  await page.goto('/reviewers/base');

  await expect(page.getByRole('cell', { name: /0x1111/ })).toBeVisible();
  await expect(page.getByText('Load older feedback')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '2' })).toBeVisible();
  await expect(page.getByText('1–25 of 60')).toBeVisible();

  await page.getByRole('button', { name: '2' }).click();

  await expect(page.getByRole('cell', { name: /0x2222/ })).toBeVisible();
  await expect(page.getByText('26–50 of 60')).toBeVisible();
  expect(requests[0]).toContain('page=0');
  expect(requests[1]).toContain('page=1');
});
