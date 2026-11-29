import { expect, test } from '@playwright/test';

test('directory state is URL-backed and survives history and reload', async ({ page }) => {
  await page.goto('/vendors');
  await expect(page.getByRole('heading', { level: 1, name: 'Vendors' })).toBeVisible();
  const table = page.getByRole('table');
  await expect(table.locator('tbody tr')).toHaveCount(10);
  await expect(page.getByText('Showing 1–10 of 24')).toBeVisible();

  const search = page.getByLabel('Search vendors');
  await search.pressSequentially('Cloud Infrastructure');
  await expect(search).toHaveValue('Cloud Infrastructure');
  await expect(table.locator('tbody tr')).toHaveCount(1);

  await search.fill('northstar');
  await expect(page).toHaveURL(/q=northstar/);
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await page.reload();
  await expect(page.getByLabel('Search vendors')).toHaveValue('northstar');
  await expect(table.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/\/vendors$/);

  await page.getByLabel('Region').selectOption('Europe');
  await expect(page).toHaveURL(/region=Europe/);
  await page.getByLabel('Risk', { exact: true }).selectOption('high');
  await expect(page).toHaveURL(/risk=high/);
  await page.goBack();
  await expect(page).toHaveURL(/region=Europe/);
  await expect(page).not.toHaveURL(/risk=high/);
  await page.goBack();
  await expect(page).toHaveURL(/\/vendors$/);
  await page.goForward();
  await expect(page).toHaveURL(/region=Europe/);
  await page.reload();
  await expect(page.getByLabel('Region')).toHaveValue('Europe');
  await page.getByRole('button', { name: 'Clear filters' }).click();

  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText('Showing 11–20 of 24')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Showing 11–20 of 24')).toBeVisible();
  await page.getByLabel('Rows per page').selectOption('25');
  await expect(page).toHaveURL(/size=25/);
  await expect(page.getByText('Showing 1–24 of 24')).toBeVisible();

  await page.getByRole('button', { name: 'Rating' }).click();
  await expect(page).toHaveURL(/sort=rating/);
  await expect(page.getByRole('columnheader', { name: 'Rating' })).toHaveAttribute(
    'aria-sort',
    'descending',
  );

  await page.goto('/vendors?q=northstar');
  await expect(page.getByLabel('Search vendors')).toHaveValue('northstar');
  await page
    .getByRole('region', { name: 'Vendor filters' })
    .getByRole('button', { name: 'Clear filters' })
    .click();
  await expect(page).toHaveURL(/\/vendors$/);
  await page.goBack();
  await expect(page).toHaveURL(/q=northstar/);
  await expect(page.getByLabel('Search vendors')).toHaveValue('northstar');
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(1);
});

test('creates a vendor with validation and keeps metrics in sync', async ({ page }) => {
  await page.goto('/vendors');
  await page.getByRole('button', { name: 'Add vendor' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();

  await dialog.getByLabel('Vendor name').fill('Aster Cloud');
  await dialog.getByLabel('Website').fill('javascript:alert(1)');
  await dialog.getByLabel('Category').selectOption({ label: 'Analytics' });
  await dialog.getByLabel('Region').selectOption({ label: 'Europe' });
  await dialog.getByLabel('Criticality').selectOption({ label: 'Tier 2 · Important' });
  await dialog.getByLabel('Data access').selectOption({ label: 'Internal data' });
  await dialog.getByLabel('Simulated rating').fill('101');
  await dialog.getByLabel('Contact name').fill('Sam Rivera');
  await dialog.getByLabel('Contact email').fill('sam@meridian.example');
  await dialog.getByRole('button', { name: 'Create vendor' }).click();

  await expect(dialog.getByText('A vendor with this name already exists.')).toBeVisible();
  await expect(dialog.getByText('Enter a valid http or https website.')).toBeVisible();
  await expect(dialog.getByText('Enter a whole number from 0 to 100.')).toBeVisible();

  await dialog.getByLabel('Vendor name').fill('Meridian Labs');
  await dialog.getByLabel('Website').fill('meridian.example');
  await dialog.getByLabel('Simulated rating').fill('72');
  await dialog.getByRole('button', { name: 'Create vendor' }).click();

  await expect(dialog).not.toBeVisible();
  await expect(page.getByText('Vendor created.')).toBeVisible();
  await page.getByLabel('Search vendors').fill('meridian');
  await expect(page.getByRole('table').getByText('Meridian Labs')).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Search vendors')).toHaveValue('meridian');
  await expect(page.getByRole('table').getByText('Meridian Labs')).toBeVisible();

  await page.goto('/');
  await expect(page.getByText(/active or in review of 25 vendors/)).toBeVisible();
});

test('edits and deletes vendors with confirmation and cascade feedback', async ({ page }) => {
  await page.goto('/vendors?q=northstar');
  const table = page.getByRole('table');
  await page.getByRole('button', { name: 'Edit Northstar Payments' }).click();
  const editDialog = page.getByRole('dialog');
  await editDialog.getByLabel('Vendor name').fill('Northstar Payments Europe');
  await editDialog.getByRole('button', { name: 'Save changes' }).click();

  await expect(editDialog).not.toBeVisible();
  await expect(page.getByText('Vendor updated.')).toBeVisible();
  await expect(table.getByText('Northstar Payments Europe')).toBeVisible();

  await page.getByRole('button', { name: 'Delete Northstar Payments Europe' }).click();
  const deleteDialog = page.getByRole('dialog');
  await expect(deleteDialog).toContainText('cannot be undone');
  await expect(deleteDialog.getByText(/linked assessment/)).toBeVisible();
  await deleteDialog.getByRole('button', { name: 'Delete vendor' }).click();

  await expect(deleteDialog).not.toBeVisible();
  await expect(
    page.getByText(/Northstar Payments Europe and \d+ linked assessments were deleted/),
  ).toBeVisible();
  await expect(page.getByText('No vendors match these filters')).toBeVisible();

  await page.goto('/');
  await expect(page.getByText(/active or in review of 23 vendors/)).toBeVisible();
});

test('shows no-results and empty-portfolio states', async ({ page }) => {
  await page.goto('/vendors');
  await page.getByLabel('Search vendors').fill('zzzz-no-vendor');
  await expect(page.getByText('No vendors match these filters')).toBeVisible();
  await page
    .getByRole('region', { name: 'Vendor filters' })
    .getByRole('button', { name: 'Clear filters' })
    .click();
  await expect(page.getByRole('table')).toBeVisible();

  await page.addInitScript(() => {
    window.localStorage.setItem(
      'vrc:data:v1',
      JSON.stringify({ schemaVersion: 1, vendors: [], assessments: [] }),
    );
  });
  await page.reload();
  await expect(page.getByText('No vendors in the portfolio')).toBeVisible();
  await expect(page.getByRole('table')).not.toBeVisible();
  await page.getByRole('button', { name: 'Add vendor' }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('supports keyboard sorting and keeps dialog focus inside the modal', async ({ page }) => {
  await page.goto('/vendors');

  const ratingSort = page.getByRole('button', { name: 'Rating' });
  await ratingSort.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/sort=rating/);

  const addButton = page.getByRole('button', { name: 'Add vendor' });
  await addButton.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Vendor name')).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  const focusInsideDialog = await page.evaluate(
    () => document.activeElement?.closest('[role="dialog"]') !== null,
  );
  expect(focusInsideDialog).toBe(true);

  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
});

test.describe('mobile vendor directory', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('uses cards and accessible dialogs without horizontal overflow', async ({ page }) => {
    await page.goto('/vendors');
    await expect(page.getByRole('heading', { level: 1, name: 'Vendors' })).toBeVisible();
    await expect(page.getByRole('table')).not.toBeVisible();

    const fitsViewport = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    );
    expect(fitsViewport).toBe(true);

    await page.getByLabel('Search vendors').fill('northstar');
    const card = page.locator('article').filter({ hasText: 'Northstar Payments' });
    await expect(card).toBeVisible();
    await card.getByRole('button', { name: 'Edit Northstar Payments' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Vendor name')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();

    await page.getByRole('button', { name: 'Add vendor' }).click();
    const createDialog = page.getByRole('dialog');
    await expect(createDialog.getByLabel('Vendor name')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(createDialog).not.toBeVisible();

    await page.getByLabel('Search vendors').fill('zzzz-no-vendor');
    await expect(page.getByText('No vendors match these filters')).toBeVisible();
  });
});

test('bounds pagination on large datasets at desktop and 375px mobile without overflow', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const vendors = Array.from({ length: 120 }, (_, index) => ({
      id: `ven-scale-${String(index + 1).padStart(3, '0')}`,
      name: `Scale Vendor ${String(index + 1).padStart(3, '0')}`,
      website: `https://scale-${index + 1}.example`,
      category: 'Analytics',
      region: 'Europe',
      criticality: 'tier-2',
      dataAccess: 'internal',
      status: 'active',
      rating: 75,
      contactName: 'Sam Rivera',
      contactEmail: `sam${index + 1}@scale.example`,
      notes: 'Large portfolio pagination check.',
      createdAt: '2025-01-10',
      updatedAt: '2026-10-10',
    }));
    window.localStorage.setItem(
      'vrc:data:v1',
      JSON.stringify({ schemaVersion: 1, vendors, assessments: [] }),
    );
  });

  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/vendors?page=6');

  const nav = page.getByRole('navigation', { name: 'Vendor pagination' });
  await expect(nav).toBeVisible();
  const pageButtons = nav.getByRole('button', { name: /^Page \d+$/ });
  expect(await pageButtons.count()).toBeLessThanOrEqual(5);
  await expect(nav.getByRole('button', { name: 'Page 6' })).toHaveAttribute(
    'aria-current',
    'page',
  );

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await nav.getByRole('button', { name: 'Page 12' }).click();
  await expect(page).toHaveURL(/page=12/);
  await expect(nav.getByRole('button', { name: 'Page 12' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});
