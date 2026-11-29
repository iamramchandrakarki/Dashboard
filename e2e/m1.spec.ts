import { mkdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const capture = process.env.CAPTURE_SCREENSHOTS === '1';
if (capture) mkdirSync('docs/screenshots', { recursive: true });

test('overview shell renders live data and no runtime errors', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Security overview' })).toBeVisible();
  await expect(page.getByRole('note', { name: 'Demonstration data notice' })).toContainText(
    'Vendor ratings and assessment results are simulated',
  );
  await expect(page.getByRole('heading', { name: 'Priority vendors' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Assessment queue' })).toBeVisible();
  await expect(page.getByText('Review overdue').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Vendors', exact: true })).toHaveAttribute('href', '/vendors');

  if (capture) {
    await page.screenshot({ path: 'docs/screenshots/overview-desktop.png', fullPage: true });
  }

  expect(pageErrors).toEqual([]);
});

test('direct routes resolve and unknown routes show the not-found page', async ({ page }) => {
  await page.goto('/vendors');
  await expect(page.getByRole('heading', { level: 1, name: 'Vendors' })).toBeVisible();
  await expect(page.getByRole('table')).toBeVisible();

  if (capture) {
    await page.screenshot({ path: 'docs/screenshots/vendors-desktop.png', fullPage: true });
  }

  await page.goto('/assessments');
  await expect(page.getByRole('heading', { level: 1, name: 'Assessments' })).toBeVisible();

  await page.goto('/reports');
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible();

  if (capture) {
    await page.screenshot({ path: 'docs/screenshots/reports-desktop.png', fullPage: true });
  }

  await page.goto('/settings');
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  await expect(page.getByText('Saved locally', { exact: true })).toBeVisible();

  if (capture) {
    await page.screenshot({ path: 'docs/screenshots/settings-desktop.png', fullPage: true });
  }

  await page.goto('/missing-page');
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
});

test('desktop sidebar collapses to the icon rail', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Security overview' })).toBeVisible();
  const sidebar = page.locator('[data-slot="sidebar"][data-state]').first();
  await expect(sidebar).toHaveAttribute('data-state', 'expanded');

  await page.locator('header').getByRole('button', { name: 'Toggle Sidebar' }).click();
  await expect(sidebar).toHaveAttribute('data-state', 'collapsed');
  await page.waitForTimeout(300);

  if (capture) {
    await page.screenshot({ path: 'docs/screenshots/overview-desktop-collapsed.png' });
  }

  await page.locator('header').getByRole('button', { name: 'Toggle Sidebar' }).click();
  await expect(sidebar).toHaveAttribute('data-state', 'expanded');
});

test('theme selection persists across a reload', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: /^Dark/ }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);

  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: /^Dark/ })).toHaveAttribute('aria-pressed', 'true');
});

test('data reset requires inline confirmation', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Reset demonstration data' }).click();
  await expect(page.getByRole('group', { name: 'Confirm demonstration data reset' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Reset demonstration data' })).toBeVisible();

  await page.getByRole('button', { name: 'Reset demonstration data' }).click();
  await page.getByRole('button', { name: 'Yes, reset data' }).click();
  await expect(page.getByRole('status')).toContainText(
    'Demonstration data and workspace preferences were restored.',
  );
});

for (const width of [375, 768, 1024, 1440]) {
  test(`layout is stable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/vendors');
    await expect(page.getByRole('heading', { level: 1, name: 'Vendors' })).toBeVisible();

    const fitsViewport = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    );
    expect(fitsViewport).toBe(true);

    const sidebar = page.locator('[data-slot="sidebar"][data-state]').first();
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });

    if (width < 768) {
      await expect(sidebar).toBeHidden();
      await expect(breadcrumb).toBeHidden();
    } else {
      await expect(sidebar).toBeVisible();
      await expect(breadcrumb).toBeVisible();
    }
  });
}

test.describe('mobile navigation', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('opens the sidebar sheet and closes after navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Security overview' })).toBeVisible();

    if (capture) {
      await page.screenshot({ path: 'docs/screenshots/overview-mobile.png', fullPage: true });
    }

    await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await page.waitForTimeout(350);

    if (capture) {
      await page.screenshot({ path: 'docs/screenshots/overview-mobile-nav.png' });
    }

    await dialog.getByRole('link', { name: 'Vendors', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Vendors' })).toBeVisible();
    await expect(dialog).not.toBeVisible();

    if (capture) {
      await page.screenshot({
        path: 'docs/screenshots/vendors-mobile.png',
        fullPage: true,
      });
    }
  });

  test('profile menu navigation closes the sheet', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: /^Open workspace menu/ }).click();
    await page.getByRole('menuitem', { name: 'Workspace settings' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await expect(dialog).not.toBeVisible();
  });
});
