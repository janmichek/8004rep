import { expect, test } from '@playwright/test';

test('shows a chain failure instead of an empty indexed feed', async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = route.request().url();

    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return route.continue();
    }

    return route.abort();
  });

  await page.goto('/feedbacks/all');

  // The index is down, so the page walks every chain. Viem retries each
  // aborted RPC call, and the failure notice appears only after that walk.
  await expect(page.getByText(/Could not load feedback/)).toBeVisible({ timeout: 20_000 });
});
