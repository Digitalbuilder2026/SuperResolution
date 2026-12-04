import { test, expect, choose, enhanceAndWait, openSample } from './helpers';

test('sample 1 in Test mode, 2x: metrics table has bicubic and model rows with dB values', async ({ page }) => {
  await openSample(page, 'sample-1');
  await choose(page, '2×', 'Fast');
  await page.getByRole('checkbox', { name: /Test mode/ }).check();
  await enhanceAndWait(page);

  const table = page.getByTestId('metrics-table');
  await expect(table).toBeVisible();
  const bicubic = table.locator('tr[data-method="bicubic"]');
  const model = table.locator('tr[data-method="model"]');
  await expect(bicubic).toHaveCount(1);
  await expect(model).toHaveCount(1);
  // PSNR is numeric, e.g. "38.92 dB", or the copy-deck text "identical (no error)" for a zero-error case.
  await expect(bicubic).toHaveText(/\d+(\.\d+)?\s*dB/);
  await expect(model).toHaveText(/\d+(\.\d+)?\s*dB/);
  await expect(table).not.toContainText(/NaN|Infinity|undefined/);
});
// The "identical (no error)" branch (mse === 0) is covered by unit tests of scoreTestCase; no UI route
// reaches it with a real model run, so it is intentionally not asserted here (see handoff).
