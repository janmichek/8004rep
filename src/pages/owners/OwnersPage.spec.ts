import { expect, test } from '@playwright/test';

const directory = {
  items: [
    {
      owner: '0x1111111111111111111111111111111111111111',
      agents: 2,
      chainIds: [8453],
      latest: { chainId: 8453, tokenId: '9' },
    },
  ],
  total: 1,
  scanned: 2,
  hasMore: false,
};

test('renders the indexed owner directory', async ({ page }) => {
  const requested: URL[] = [];

  await page.route(/\/api\/owners(\?|$)/, (route) => {
    requested.push(new URL(route.request().url()));

    return route.fulfill({ json: directory });
  });

  await page.goto('/owners/all');

  await expect(page.locator('.table-wrap tbody tr')).toHaveCount(1);
  await expect(page.locator('.table-wrap')).toContainText('0x1111…1111');
  await expect(page.locator('.table-wrap')).toContainText('#9');
  await expect(page.getByText('1 owners')).toBeVisible();
  await expect(page.getByText('2 agents scanned')).toBeVisible();

  const first = requested[0];
  expect(first?.searchParams.get('env')).toBe('mainnet');
  expect(first?.searchParams.get('window')).toBe('300');
  expect(first?.searchParams.get('chain')).toBeNull();
});
