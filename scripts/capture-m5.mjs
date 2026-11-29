import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const base = 'http://127.0.0.1:5180';
const out = 'docs/screenshots';
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const errors = [];

function prepare(page) {
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
}

const desktop = await browser.newPage({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
prepare(desktop);
await desktop.goto(`${base}/reports`, { waitUntil: 'networkidle' });
await desktop.getByRole('heading', { level: 1, name: 'Reports' }).waitFor();
await desktop.screenshot({ path: `${out}/reports-desktop.png`, fullPage: true });
console.log('desktop reports title:', await desktop.title());

await desktop.goto(`${base}/settings`, { waitUntil: 'networkidle' });
await desktop.getByRole('heading', { level: 1, name: 'Settings' }).waitFor();
await desktop.screenshot({ path: `${out}/settings-desktop.png`, fullPage: true });

const mobile = await browser.newPage({
  viewport: { width: 375, height: 812 },
  deviceScaleFactor: 1,
});
prepare(mobile);
await mobile.goto(`${base}/reports`, { waitUntil: 'networkidle' });
await mobile.getByRole('heading', { level: 1, name: 'Reports' }).waitFor();
await mobile.screenshot({ path: `${out}/reports-mobile.png`, fullPage: true });
console.log(
  'reports mobile overflow:',
  await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
);

await mobile.goto(`${base}/settings`, { waitUntil: 'networkidle' });
await mobile.getByRole('heading', { level: 1, name: 'Settings' }).waitFor();
await mobile.screenshot({ path: `${out}/settings-mobile.png`, fullPage: true });
console.log(
  'settings mobile overflow:',
  await mobile.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
);

await browser.close();
console.log('screenshots written');
console.log('errors:', errors);
