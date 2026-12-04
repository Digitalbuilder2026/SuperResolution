import path from 'node:path';
import { test, expect, FIXTURES, openSample } from './helpers';

test('48x40 PNG shows the honesty warning (longest side < 64 px)', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Choose image').setInputFiles(path.join(FIXTURES, 'tiny-48x40.png'));
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
  const warning = page.getByTestId('honesty-warning');
  await expect(warning).toBeVisible();
  await expect(warning).not.toBeEmpty();
});

test('a 128 px sample does not show the honesty warning', async ({ page }) => {
  await openSample(page, 'sample-1');
  await expect(page.getByTestId('honesty-warning')).toHaveCount(0);
});
