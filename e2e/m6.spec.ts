import { expect, test } from '@playwright/test';

test('report filters are shareable, reload-safe and validation-aware', async ({
  page,
}) => {
  await page.goto(
    '/reports?region=Europe&risk=high&from=2026-01-01&to=2026-12-31',
  );

  await expect(page.getByLabel('Region')).toHaveValue('Europe');
  await expect(page.getByLabel('Risk tier')).toHaveValue('high');
  await expect(page.getByLabel('Period from')).toHaveValue('2026-01-01');
  await expect(page.getByLabel('Period to')).toHaveValue('2026-12-31');
  await expect(page.getByText('3 active')).toBeVisible();

  await page.reload();
  await expect(page.getByLabel('Region')).toHaveValue('Europe');
  await expect(
    page.getByText(/\d+ vendor(?:s)? and \d+ assessments? in scope/),
  ).toBeVisible();
  await expect(page.getByText('1 vendor assessed in scope')).toBeVisible();

  await page.getByLabel('Risk tier').selectOption('all');
  await expect(page).not.toHaveURL(/risk=high/);
  await page.goBack();
  await expect(page).toHaveURL(/risk=high/);
  await expect(page.getByLabel('Risk tier')).toHaveValue('high');
  await page.goForward();
  await expect(page.getByLabel('Risk tier')).toHaveValue('all');

  await page.goto('/reports?region=Mars&risk=urgent&from=2026-02-30&to=soon');
  await expect(page.getByLabel('Region')).toHaveValue('all');
  await expect(page.getByLabel('Risk tier')).toHaveValue('all');
  await expect(page.getByLabel('Period from')).toHaveValue('');
  await expect(page.getByRole('alert')).not.toBeVisible();

  await page.goto('/reports?from=2026-12-31&to=2026-01-01');
  await expect(page.getByRole('alert')).toContainText(
    'start date must be on or before',
  );
  await expect(
    page.getByRole('button', { name: 'Export vendor CSV' }),
  ).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Export assessment CSV' }),
  ).toBeDisabled();
});

test('skip navigation, validation alerts and text alternatives are available', async ({
  page,
  browserName,
}) => {
  await page.goto('/');
  // WebKit follows the macOS default where Tab skips links; Option+Tab reaches them.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  const skipLink = page.getByRole('link', { name: 'Skip to content' });
  await expect(skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();

  await page.goto('/vendors');
  await page.getByRole('button', { name: 'Add vendor' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Create vendor' }).click();
  await expect(dialog.getByRole('alert')).toContainText(
    'Review the highlighted fields before saving.',
  );
  await expect(dialog.getByLabel('Vendor name')).toHaveAttribute(
    'aria-invalid',
    'true',
  );

  const tableRoutes = [
    { path: '/vendors', heading: 'Vendors' },
    { path: '/assessments', heading: 'Assessments' },
    { path: '/reports', heading: 'Reports' },
  ] as const;
  for (const route of tableRoutes) {
    await page.goto(route.path);
    await expect(
      page.getByRole('heading', { level: 1, name: route.heading }),
    ).toBeVisible();
    const tables = page.locator('table');
    const count = await tables.count();
    expect(count, `${route.path} should render a table`).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      await expect(tables.nth(index).locator('caption')).not.toBeEmpty();
    }
  }

  await page.goto('/');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Security overview' }),
  ).toBeVisible();
  const figures = page.getByRole('figure');
  const figureCount = await figures.count();
  expect(figureCount).toBeGreaterThan(0);
  for (let index = 0; index < figureCount; index += 1) {
    await expect(figures.nth(index)).toHaveAttribute('aria-label', /.+/);
  }
});

const routes = [
  { path: '/', heading: 'Security overview' },
  { path: '/vendors', heading: 'Vendors' },
  { path: '/vendors/ven-001', heading: 'Aster Cloud' },
  { path: '/assessments', heading: 'Assessments' },
  { path: '/reports', heading: 'Reports' },
  { path: '/settings', heading: 'Settings' },
  { path: '/missing-page', heading: 'Page not found' },
] as const;

test('principal routes fit every supported width without console errors', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));

  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });

    for (const route of routes) {
      await page.goto(route.path);
      await expect(
        page.getByRole('heading', { level: 1, name: route.heading }),
      ).toBeVisible();
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(
        overflow,
        `${route.path} overflows at ${width}px`,
      ).toBeLessThanOrEqual(1);
    }
  }

  expect(consoleErrors).toEqual([]);
});
