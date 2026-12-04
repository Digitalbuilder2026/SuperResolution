import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test, expect, FIXTURES, PNG_MAGIC, JPEG_MAGIC, choose, enhanceAndWait, openSample, parseSize, imageSize } from './helpers';

async function downloadAs(page: import('@playwright/test').Page, format: 'PNG' | 'JPEG') {
  await page.getByRole('combobox', { name: 'Format' }).selectOption({ label: format });
  const pending = page.waitForEvent('download'); // before the click
  await page.getByRole('button', { name: 'Download' }).click();
  const download = await pending;
  const bytes = await readFile(await download.path());
  return { name: download.suggestedFilename(), bytes };
}

test('sample 1, 2x: PNG and JPEG downloads have the agreed names, magic bytes and size', async ({ page }) => {
  await openSample(page, 'sample-1');
  await choose(page, '2×', 'Fast');
  await enhanceAndWait(page);
  const size = parseSize((await page.getByTestId('result-size').textContent()) ?? '');

  const png = await downloadAs(page, 'PNG');
  expect(png.name).toMatch(/^.+_enhanced_2x\.png$/);
  expect([...png.bytes.subarray(0, 8)]).toEqual(PNG_MAGIC);
  expect([png.bytes.readUInt32BE(16), png.bytes.readUInt32BE(20)]).toEqual([size.width, size.height]); // IHDR

  const jpg = await downloadAs(page, 'JPEG');
  expect(jpg.name).toMatch(/^.+_enhanced_2x\.jpe?g$/);
  expect([...jpg.bytes.subarray(0, 3)]).toEqual(JPEG_MAGIC);
  expect(imageSize(jpg.bytes)).toEqual(size);
});

test('uploaded tiny-48x40.png, 2x: download is tiny-48x40_enhanced_2x.png, 96x80 px', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Choose image').setInputFiles(path.join(FIXTURES, 'tiny-48x40.png'));
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
  await choose(page, '2×', 'Fast');
  await enhanceAndWait(page);
  await expect(page.getByTestId('result-size')).toHaveText(/96\s*×\s*80\s*px/);

  const png = await downloadAs(page, 'PNG');
  expect(png.name).toBe('tiny-48x40_enhanced_2x.png');
  expect([...png.bytes.subarray(0, 8)]).toEqual(PNG_MAGIC);
  expect([png.bytes.readUInt32BE(16), png.bytes.readUInt32BE(20)]).toEqual([96, 80]);
});
