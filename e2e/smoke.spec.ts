import { expect, test } from '@playwright/test';

test('loads the application without page errors', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');

  await expect(page.locator('#root')).not.toBeEmpty();
  expect(pageErrors).toEqual([]);
});
