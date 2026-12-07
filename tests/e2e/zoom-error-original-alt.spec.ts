import { test, expect, choose, enhanceAndWait, openSample } from './helpers';

// P4 fix round, wave 2 row 17 (QA spot-check of Tomas's locators, A11Y-102 / U-04 and copy deck).

test('zoom: scroll region (role=region, named) exists only while Zoom 100% is pressed', async ({ page }) => {
  await openSample(page, 'sample-1');
  await choose(page, '2×', 'Fast');
  await enhanceAndWait(page);

  const region = page.locator('.stage-scroll[role="region"][aria-label="Enlarged image, scrollable"]');
  const zoom = page.getByRole('button', { name: 'Zoom 100%' });
  await expect(zoom).toHaveAttribute('aria-pressed', 'false');
  await expect(region).toHaveCount(0);

  await zoom.click();
  await expect(zoom).toHaveAttribute('aria-pressed', 'true');
  await expect(region).toHaveCount(1);
  await expect(region).toHaveAttribute('tabindex', '0');
  await expect(page.getByRole('region', { name: 'Enlarged image, scrollable' })).toBeVisible();

  await zoom.click();
  await expect(zoom).toHaveAttribute('aria-pressed', 'false');
  await expect(region).toHaveCount(0);
  await expect(page.locator('.stage-scroll')).not.toHaveAttribute('tabindex', /.*/);
});

test('error: a failed model load shows "Technical details:" with the error code', async ({ page }) => {
  await openSample(page, 'sample-1');
  await choose(page, '2×', 'Fast');
  await page.route('**/models/**', (route) => route.fulfill({ status: 404, body: 'not found' }));
  await page.getByRole('button', { name: 'Enhance' }).click();
  const detail = page.getByText(/^Technical details: /);
  await expect(detail).toBeVisible();
  await expect(detail).toHaveText(/^Technical details: \S+/);
  // The app stays usable: Enhance is available again.
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
});

test('Test mode: the known-original layer is named "Known original: centre crop ..."', async ({ page }) => {
  await openSample(page, 'sample-1');
  await choose(page, '2×', 'Fast');
  await page.getByRole('checkbox', { name: /Test mode/ }).check();
  await enhanceAndWait(page);
  const original = page.locator('canvas.layer-original');
  await expect(original).toHaveAttribute('aria-label', /^Known original: centre crop of your image, \d+ × \d+ px$/);
  await expect(page.locator('button[data-view="original"]')).toBeVisible();
});

test('without Test mode there is no Original view and the original layer stays hidden', async ({ page }) => {
  await openSample(page, 'sample-1');
  await choose(page, '2×', 'Fast');
  await enhanceAndWait(page);
  await expect(page.locator('button[data-view="original"]')).toBeHidden();
  await expect(page.locator('canvas.layer-original')).toBeHidden();
});
