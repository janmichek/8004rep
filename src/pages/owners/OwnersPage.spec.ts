import { expect, test } from '@playwright/test';

test('shows a chain failure instead of an empty indexed directory', async ({ page }) => {
  await page.route('**/*', (route) => {
    const url = route.request().url();

    if (url.startsWith('http://127.0.0.1') || url.startsWith('http://localhost')) {
      return route.continue();
    }

    return route.abort();
  });

  await page.goto('/owners/all');

  await expect(page.getByText(/Could not load agents/)).toBeVisible();
});
