import { expect, test } from '@playwright/test';

test('vendor detail survives direct navigation, reload and history', async ({ page }) => {
  await page.goto('/vendors?q=aster');
  await page.getByRole('link', { name: 'Aster Cloud' }).click();
  await expect(page).toHaveURL(/\/vendors\/ven-001$/);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Aster Cloud' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Assessment history' }),
  ).toBeVisible();
  await expect(page.getByTestId('vendor-rating')).toHaveText('68 / 100');

  await page.reload();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Aster Cloud' }),
  ).toBeVisible();
  await page.getByRole('link', { name: /Back to vendors/i }).click();
  await expect(page).toHaveURL(/\/vendors\?q=aster$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/vendors\/ven-001$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/vendors\?q=aster$/);

  await page.goto('/vendors/ven-missing');
  await expect(
    page.getByRole('heading', { name: 'Vendor not found' }),
  ).toBeVisible();
  await page.getByRole('link', { name: /Back to vendors/i }).click();
  await expect(page).toHaveURL(/\/vendors$/);
});

test('records, edits and deletes an assessment from vendor detail', async ({ page }) => {
  await page.goto('/vendors/ven-001');
  const date = '2026-11-20';

  await page.getByRole('button', { name: 'Record assessment' }).click();
  let dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Vendor')).toHaveValue('ven-001');
  await dialog.getByLabel('Review date').fill(date);
  await dialog.getByLabel('Assessor').fill('Morgan Lee');
  await dialog.getByLabel('Simulated rating').fill('33');
  await dialog
    .getByLabel('Findings')
    .fill('Encryption evidence confirmed and access review completed.');
  await dialog.getByRole('button', { name: 'Record assessment' }).click();

  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('Assessment for Aster Cloud recorded.')).toBeVisible();
  await expect(page.getByTestId('vendor-rating')).toHaveText('33 / 100');
  await page.reload();
  await expect(page.getByTestId('vendor-rating')).toHaveText('33 / 100');

  await page
    .getByRole('button', { name: `Edit assessment from ${date}` })
    .click();
  dialog = page.getByRole('dialog');
  await dialog.getByLabel('Simulated rating').fill('22');
  await dialog.getByRole('button', { name: 'Save assessment' }).click();
  await expect(page.getByTestId('vendor-rating')).toHaveText('22 / 100');

  await page
    .getByRole('button', { name: `Delete assessment from ${date}` })
    .click();
  dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Delete assessment' }).click();
  await expect(page.getByTestId('vendor-rating')).toHaveText('68 / 100');
  await page.reload();
  await expect(page.getByTestId('vendor-rating')).toHaveText('68 / 100');
});

test('assessment workspace filters, paginates and stays consistent', async ({ page }) => {
  await page.goto('/assessments');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Assessments' }),
  ).toBeVisible();
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(10);

  await page.getByLabel('Status', { exact: true }).selectOption('follow-up');
  await expect(page).toHaveURL(/status=follow-up/);
  await page.getByLabel('Vendor', { exact: true }).selectOption('ven-008');
  await expect(page).toHaveURL(/vendor=ven-008/);
  await page.getByLabel('Search assessments').fill('follow-up');
  await expect(page).toHaveURL(/q=follow-up/);
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(1);

  await page.reload();
  await expect(page.getByLabel('Status', { exact: true })).toHaveValue('follow-up');
  await expect(page.getByLabel('Vendor', { exact: true })).toHaveValue('ven-008');
  await expect(page.getByLabel('Search assessments')).toHaveValue('follow-up');
  await page.getByRole('region', { name: 'Assessment filters' }).getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/\/assessments$/);
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(10);

  const pagination = page
    .getByRole('navigation', { name: 'Assessment pagination' })
    .first();
  await pagination.getByLabel('Rows per page').selectOption('25');
  await expect(page).toHaveURL(/size=25/);
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(25);
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(15);
});

test('mobile detail layout does not overflow the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/vendors');
  await page.getByRole('link', { name: 'Aster Cloud' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Aster Cloud' }),
  ).toBeVisible();
  await expect(page.getByTestId('vendor-rating')).toBeVisible();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test('rapid assessment filter updates compose without losing parameters or unrelated query keys', async ({
  page,
}) => {
  await page.goto('/assessments?utm=audit-check');
  await page.getByLabel('Status', { exact: true }).selectOption('follow-up');
  await page.getByLabel('Vendor', { exact: true }).selectOption('ven-008');
  await page.getByLabel('Search assessments').fill('follow-up');

  await expect(page).toHaveURL(/utm=audit-check/);
  await expect(page).toHaveURL(/status=follow-up/);
  await expect(page).toHaveURL(/vendor=ven-008/);
  await expect(page).toHaveURL(/q=follow-up/);
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(1);

  await page
    .getByRole('region', { name: 'Assessment filters' })
    .getByRole('button', { name: 'Clear filters' })
    .click();
  await expect(page).toHaveURL(/\/assessments\?utm=audit-check$/);
});
