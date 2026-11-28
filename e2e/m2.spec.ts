import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const capture = process.env.CAPTURE_SCREENSHOTS === '1';
if (capture) mkdirSync('docs/screenshots', { recursive: true });

function metric(page: import('@playwright/test').Page, label: string) {
  return page.locator('dl').filter({ hasText: label }).first();
}

test('overview metrics and charts derive from the stored portfolio', async ({
  page,
}) => {
  await page.goto('/');

  await expect(metric(page, 'Monitored vendors')).toContainText('23');
  await expect(metric(page, 'Overdue assessments')).toContainText('4');
  await expect(metric(page, 'Monitoring capacity')).toContainText('77%');

  const regional = page.getByRole('figure', {
    name: 'Regional risk by operating region',
  });
  await expect(regional).toBeVisible();
  await expect(regional).toContainText('North America');
  await expect(regional.locator('figcaption')).toContainText(
    'North America: 9 vendors',
  );
  await expect(
    page.getByRole('list', { name: 'Portfolio risk totals' }),
  ).toContainText('Critical');

  const capacity = page.getByRole('figure', { name: 'Monitoring capacity' });
  await expect(capacity.getByRole('img')).toHaveAttribute(
    'aria-label',
    /77 percent\. 23 of 30 slots in use, 7 available/,
  );
  await expect(capacity).toContainText('23');
  await expect(capacity).toContainText('30');

  if (capture) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({
      path: 'docs/screenshots/overview-desktop.png',
      fullPage: true,
    });
  }
});

test('overview charts keep their layout in dark theme', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: /^Dark/ }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.goto('/');
  await expect(
    page.getByRole('figure', { name: 'Regional risk by operating region' }),
  ).toBeVisible();
  await expect(
    page.getByRole('figure', { name: 'Monitoring capacity' }),
  ).toBeVisible();

  if (capture) {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.screenshot({
      path: 'docs/screenshots/overview-dark.png',
      fullPage: true,
    });
  }
});

test('the overview reports an empty portfolio without stale chart values', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      'vrc:data:v1',
      JSON.stringify({ schemaVersion: 1, vendors: [], assessments: [] }),
    );
  });

  await page.goto('/');
  await expect(page.getByRole('status')).toContainText(
    'The vendor portfolio is empty',
  );
  await expect(page.getByText('No regional data')).toBeVisible();
  await expect(metric(page, 'Monitored vendors')).toContainText('0');
  await expect(metric(page, 'Overdue assessments')).toContainText('0');
  await expect(metric(page, 'Monitoring capacity')).toContainText('0%');

  if (capture) {
    await page.screenshot({
      path: 'docs/screenshots/overview-empty.png',
      fullPage: true,
    });
  }
});

test('reduced motion removes chart width transitions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  const figure = page.getByRole('figure', {
    name: 'Regional risk by operating region',
  });
  await expect(figure).toBeVisible();
  const bars = figure.locator('div[style*="width"]');
  await expect(bars.first()).not.toHaveClass(/transition/);
});

test.describe('mobile overview charts', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('charts fit the mobile viewport', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Security overview' }),
    ).toBeVisible();
    await expect(
      page.getByRole('figure', { name: 'Monitoring capacity' }),
    ).toBeVisible();

    const fitsViewport = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    );
    expect(fitsViewport).toBe(true);

    if (capture) {
      await page.screenshot({
        path: 'docs/screenshots/overview-mobile.png',
        fullPage: true,
      });
    }
  });
});
for (const width of [768, 1024]) {
  test(`overview layout is stable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Security overview' }),
    ).toBeVisible();
    await expect(
      page.getByRole('figure', { name: 'Regional risk by operating region' }),
    ).toBeVisible();

    const fitsViewport = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    );
    expect(fitsViewport).toBe(true);

    if (capture) {
      await page.screenshot({
        path: `docs/screenshots/overview-${width}.png`,
        fullPage: true,
      });
    }
  });
}
