import { test, expect, choose, enhanceAndWait, openSample } from './helpers';

test('Cancel during enhance shows the cancelled state, and a new enhance still works', async ({ page }) => {
  await openSample(page, 'sample-1');
  await choose(page, '4×', 'Balanced'); // slowest preset in v0.1, so Cancel is reachable
  await page.getByRole('button', { name: 'Enhance' }).click();

  const cancel = page.getByRole('button', { name: 'Cancel' });
  await expect(cancel).toBeEnabled();
  await cancel.click();

  await expect(page.locator('#sr-status')).toHaveText(/Enhancement cancelled\./);
  await expect(page.getByTestId('result-size')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();

  await choose(page, '2×', 'Fast');
  await enhanceAndWait(page);
  await expect(page.getByTestId('result-size')).toHaveText(/\d+\s*×\s*\d+\s*px/);
});
