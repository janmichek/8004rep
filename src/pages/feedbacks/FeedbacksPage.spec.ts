import { expect, test } from '@playwright/test';

test('shows a chain failure instead of an empty indexed feed', async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = route.request().url();

    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return route.continue();
    }

    return route.abort();
  });

  // One chain keeps the live fallback under the 20s assertion; `/feedbacks/all` walks
  // every mainnet in waves of 8 and can outlast the timeout after viem retries.
  await page.goto('/feedbacks/base');

  await expect(page.getByText(/Could not load feedback/)).toBeVisible({ timeout: 20_000 });
});
