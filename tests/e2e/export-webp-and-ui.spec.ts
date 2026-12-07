import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test, expect, FIXTURES, choose, enhanceAndWait } from './helpers';

// P4 fix round row 16 (WebP, rows 2 and 3 = U-01, U-02).
async function enhanceTiny(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByLabel('Choose image').setInputFiles(path.join(FIXTURES, 'tiny-48x40.png'));
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
  await choose(page, '2×', 'Fast');
  await enhanceAndWait(page);
}

async function download(page: import('@playwright/test').Page) {
  const pending = page.waitForEvent('download'); // before the click
  await page.getByRole('button', { name: 'Download' }).click();
  const d = await pending;
  return { name: d.suggestedFilename(), bytes: await readFile(await d.path()) };
}

test('WebP export: tiny-48x40_enhanced_2x.webp, RIFF/WEBP bytes, quality slider visible', async ({ page }) => {
  await enhanceTiny(page);
  await page.getByRole('combobox', { name: 'Format' }).selectOption({ label: 'WebP' });
  await expect(page.getByLabel('Export quality')).toBeVisible();
  const f = await download(page);
  expect(f.name).toBe('tiny-48x40_enhanced_2x.webp');
  expect(f.bytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
  expect(f.bytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
  await expect(page.locator('#sr-status')).toContainText('tiny-48x40_enhanced_2x.webp');
  await expect(page.locator('#sr-status')).not.toContainText("can't save WebP");
});

test('WebP fallback: encoder returns PNG for image/webp -> .png file and the fallback message', async ({ page }) => {
  // Simulates Safari: toBlob/convertToBlob silently return PNG when asked for WebP.
  await page.addInitScript(() => {
    const origToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function (cb, type, q) {
      return origToBlob.call(this, cb, type === 'image/webp' ? 'image/png' : type, q);
    };
    const origConvert = OffscreenCanvas.prototype.convertToBlob;
    OffscreenCanvas.prototype.convertToBlob = function (opts) {
      return origConvert.call(this, opts?.type === 'image/webp' ? { ...opts, type: 'image/png' } : opts);
    };
  });
  await enhanceTiny(page);
  await page.getByRole('combobox', { name: 'Format' }).selectOption({ label: 'WebP' });
  const f = await download(page);
  expect(f.name).toBe('tiny-48x40_enhanced_2x.png');
  expect([...f.bytes.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  await expect(page.locator('#sr-status')).toHaveText("This browser can't save WebP. Saved as PNG instead.");
});

test('U-01: after clicking Enhance, focus is on the Cancel button', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Choose image').setInputFiles(path.join(FIXTURES, 'tiny-48x40.png'));
  await choose(page, '4×', 'Balanced'); // slow preset so Cancel stays on screen
  await page.getByRole('button', { name: 'Enhance' }).click();
  const cancel = page.getByRole('button', { name: 'Cancel' });
  await expect(cancel).toBeVisible();
  await expect(cancel).toBeFocused();
  await cancel.click();
});

test('U-02: with PNG selected the Export quality field is hidden; JPEG and WebP show it', async ({ page }) => {
  await enhanceTiny(page);
  const format = page.getByRole('combobox', { name: 'Format' });
  const quality = page.getByLabel('Export quality');
  await expect(format).toHaveValue('png');
  await expect(quality).toBeHidden();
  await format.selectOption({ label: 'JPEG' });
  await expect(quality).toBeVisible();
  await format.selectOption({ label: 'WebP' });
  await expect(quality).toBeVisible();
  await format.selectOption({ label: 'PNG' });
  await expect(quality).toBeHidden();
});
