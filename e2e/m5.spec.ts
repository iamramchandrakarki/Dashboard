import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

test('reports filter current state and export matching CSV records', async ({ page }) => {
  await page.goto('/reports');
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible();
  await expect(page.getByText(/24 vendors and \d+ assessments in scope/)).toBeVisible();

  await page.getByLabel('Region').selectOption('Europe');
  await expect(page.getByText(/8 vendors and \d+ assessments in scope/)).toBeVisible();
  await expect(page.getByText('1 active')).toBeVisible();

  const vendorDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export vendor CSV' }).click();
  const vendorDownload = await vendorDownloadPromise;
  const vendorPath = await vendorDownload.path();
  const vendorCsv = await readFile(vendorPath, 'utf8');
  expect(vendorDownload.suggestedFilename()).toMatch(/^vendors-\d{4}-\d{2}-\d{2}\.csv$/);
  expect(vendorCsv).toContain('Northstar Payments');
  expect(vendorCsv).toContain('Vendor,Website,Category,Region');
  expect(vendorCsv).not.toContain('Aster Cloud');
  await expect(page.getByRole('status')).toContainText('Exported 8 filtered vendors to CSV.');

  await page.getByLabel('Assessment outcome').selectOption('follow-up');
  const assessmentDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export assessment CSV' }).click();
  const assessmentDownload = await assessmentDownloadPromise;
  const assessmentPath = await assessmentDownload.path();
  const assessmentCsv = await readFile(assessmentPath, 'utf8');
  expect(assessmentDownload.suggestedFilename()).toMatch(/^assessments-\d{4}-\d{2}-\d{2}\.csv$/);
  expect(assessmentCsv).toContain('Vendor,Review date,Assessor,Status');
  expect(assessmentCsv).toContain('Follow-up required');
  expect(assessmentCsv).toContain('Europe');
  expect(assessmentCsv).not.toContain('Aster Cloud');

  await page.getByLabel('Period from').fill('2026-01-01');
  await page.getByLabel('Period to').fill('2026-03-31');
  await expect(page.getByText(/vendors and \d+ assessment/)).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByText(/24 vendors and \d+ assessments in scope/)).toBeVisible();
});

test('settings persist across reloads and apply to directories', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();

  await page.getByRole('button', { name: /Compact/ }).click();
  await page.getByLabel('Default vendor region').selectOption('Europe');
  await page.getByLabel('Default vendor criticality').selectOption('tier-1');
  await page.getByLabel('Default assessment outcome').selectOption('completed');
  await page.getByLabel('Rows per page').selectOption('25');
  const capacity = page.getByLabel('Monitoring capacity');
  await capacity.fill('40');
  await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');

  await page.reload();
  await expect(page.getByLabel('Default vendor region')).toHaveValue('Europe');
  await expect(page.getByLabel('Default vendor criticality')).toHaveValue('tier-1');
  await expect(page.getByLabel('Default assessment outcome')).toHaveValue('completed');
  await expect(page.getByLabel('Rows per page')).toHaveValue('25');
  await expect(page.getByLabel('Monitoring capacity')).toHaveValue('40');
  await expect(page.getByRole('button', { name: /Compact/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('html')).toHaveAttribute('data-density', 'compact');

  await page.goto('/vendors');
  await expect(page.getByLabel('Region', { exact: true })).toHaveValue('Europe');
  await expect(page.getByLabel('Criticality', { exact: true })).toHaveValue('tier-1');
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(3);

  await page.goto('/assessments');
  await expect(page.getByLabel('Status', { exact: true })).toHaveValue('completed');
  const assessmentRows = page.getByRole('table').locator('tbody tr');
  expect(await assessmentRows.count()).toBeGreaterThan(10);
  expect(await assessmentRows.count()).toBeLessThanOrEqual(25);

  await page.goto('/settings');
  await page.getByRole('button', { name: /Dark/ }).click();
  await page.getByRole('button', { name: 'Reset demonstration data' }).click();
  await page.getByRole('button', { name: 'Yes, reset data' }).click();
  await expect(page.getByLabel('Default vendor region')).toHaveValue('all');
  await expect(page.getByLabel('Rows per page')).toHaveValue('10');
  await expect(page.getByLabel('Monitoring capacity')).toHaveValue('30');
  await expect(page.locator('html')).toHaveAttribute('data-density', 'comfortable');
  await expect(page.getByRole('button', { name: /System/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('status')).toContainText(
    'Demonstration data and workspace preferences were restored.',
  );

  await page.goto('/vendors');
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(10);
});

test('settings surface local persistence failures', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key.startsWith('vrc:')) {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      }
      return original.call(this, key, value);
    };
  });
  await page.goto('/settings');
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Changes could not be saved in this browser.');
  await expect(page.getByText('Storage unavailable')).toBeVisible();
});

test('reports and settings do not overflow on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/reports');
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(1);

  await page.goto('/settings');
  await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
});
