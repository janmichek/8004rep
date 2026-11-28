import { expect, test } from '@playwright/test';

test('shows a chain failure instead of an empty indexed feed', async ({ page }) => {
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

  // One chain keeps the live fallback under the assertion; `/feedbacks/all` walks every
  // mainnet in waves of 8 and can outlast a short timeout after retries.
  await page.goto('/feedbacks/base');

  await expect(page.getByText(/Could not load feedback/)).toBeVisible({ timeout: 35_000 });
});
