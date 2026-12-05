import { expect, test } from '@playwright/test';

const ethereum = {
  code: 'ETH',
  name: 'Ethereum',
  shortName: 'Ethereum',
  slug: 'ethereum',
  symbol: 'ETH',
  color: 'blue',
  chainId: 1,
  testnet: false,
  lastIndexedBlock: 20_000_000,
  syncStatus: 'ok',
  syncedAt: 2_000_000_000,
  headBlock: 20_000_100,
  lagBlocks: 100,
  indexed: true,
};

const owner = (address: string) => ({
  owner: address,
  agents: 2,
  chainIds: [1],
  latest: { chainId: 1, tokenId: '42' },
});

test('pages the full owner directory through the URL', async ({ page }) => {
  const requested: URL[] = [];

  await page.route(/\/api\/networks$/, (route) => route.fulfill({ json: [ethereum] }));
  await page.route(/\/api\/owners\/directory(\?|$)/, (route) => {
    const url = new URL(route.request().url());
    requested.push(url);
    const index = Number(url.searchParams.get('page') ?? 0);

    return route.fulfill({
      json: {
        items: [owner(`0x${String(index + 1).repeat(40)}`)],
        total: 60,
        scanned: 900,
        hasMore: index < 2,
      },
    });
  });

  await page.goto('/owners/ethereum');

  await expect(page.locator('.page-fact').filter({ hasText: 'owners' })).toContainText('60');
  await expect(page.locator('.page-fact').filter({ hasText: 'agents indexed' })).toContainText(
    '900'
  );
  await expect(page.locator('table tbody tr')).toHaveCount(1);
  await expect(page.getByText('1–25 of 60')).toBeVisible();

  await page.getByRole('button', { name: 'Next page' }).click();

  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText('26–50 of 60')).toBeVisible();
  await expect(page.getByText('0x2222222222222222222222222222222222222222')).toBeVisible();
  await expect.poll(() => requested.some((url) => url.searchParams.get('page') === '1')).toBe(true);
});

test('shows a chain failure instead of an empty indexed directory', async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = route.request().url();

    // Idle status keeps the owned index out of the path so the page must fall back live.
    if (url.includes('/api/networks')) {
      return route.fulfill({
        json: [
          {
            code: 'BASE',
            name: 'Base',
            shortName: 'Base',
            slug: 'base',
            symbol: 'B',
            color: 'blue',
            chainId: 8453,
            testnet: false,
            lastIndexedBlock: null,
            syncStatus: 'idle',
            syncedAt: null,
            headBlock: null,
            lagBlocks: null,
            indexed: false,
          },
        ],
      });
    }

    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return route.continue();
    }

    // Immediate 500s beat viem's per-request hang; `abort()` can sit until CHAIN_TIMEOUT_MS.
    return route.fulfill({
      status: 500,
      contentType: 'application/json',
      body: JSON.stringify({ error: 'rpc down' }),
    });
  });

  // One chain keeps the live fallback under the assertion; `/owners/all` walks every
  // mainnet in waves of 8 and can outlast a short timeout after retries.
  await page.goto('/owners/base');

  await expect(page.getByText(/Could not load agents/)).toBeVisible({ timeout: 35_000 });
});
