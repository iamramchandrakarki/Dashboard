import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = [
  { path: '/', heading: 'Security overview' },
  { path: '/vendors', heading: 'Vendors' },
  { path: '/vendors/ven-001', heading: 'Aster Cloud' },
  { path: '/assessments', heading: 'Assessments' },
  { path: '/reports', heading: 'Reports' },
  { path: '/settings', heading: 'Settings' },
  { path: '/missing-page', heading: 'Page not found' },
] as const;

const themes = ['light', 'dark'] as const;

for (const theme of themes) {
  test.describe(`${theme} theme`, () => {
    for (const route of routes) {
      test(`${route.path} has no automated accessibility violations`, async ({
        page,
      }) => {
        await page.addInitScript((value) => {
          window.localStorage.setItem('vrc:theme', value);
        }, theme);

        await page.goto(route.path);
        await expect(
          page.getByRole('heading', { level: 1, name: route.heading }),
        ).toBeVisible();

        const results = await new AxeBuilder({ page })
          .withTags([
            'wcag2a',
            'wcag2aa',
            'wcag21a',
            'wcag21aa',
            'wcag22a',
            'wcag22aa',
          ])
          .analyze();

        expect(
          results.violations.map((violation) => ({
            id: violation.id,
            impact: violation.impact,
            nodes: violation.nodes.map((node) => node.target.join(' ')),
          })),
        ).toEqual([]);
      });
    }
  });
}
