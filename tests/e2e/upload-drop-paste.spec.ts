import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, FIXTURES } from './helpers';

// P4 fix round row 16: upload by drop and by paste (the picker is covered by export.spec.ts).
const FILE = path.join(FIXTURES, 'tiny-48x40.png');
const b64 = readFileSync(FILE).toString('base64');

test('drop: a PNG dropped on the drop zone loads, Enhance is enabled, drag state clears', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], 'dropped.png', { type: 'image/png' }));
    const zone = document.getElementById('dropzone')!;
    zone.dispatchEvent(new DragEvent('dragenter', { dataTransfer: dt, bubbles: true, cancelable: true }));
    zone.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
    zone.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, b64);
  await expect(page.locator('#loaded')).toBeVisible();
  await expect(page.locator('#loaded-name')).toContainText('dropped.png');
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
  await expect(page.locator('#dropzone')).not.toHaveClass(/dragover/);
});

test('drop: a non-image drop (empty file list) shows the unsupported-type error', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData('text/plain', 'hello');
    document.getElementById('dropzone')!.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  });
  await expect(page.locator('#sr-error')).toContainText("This file can't be opened.");
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeDisabled();
});

test('paste: an image File on the clipboard loads and enables Enhance', async ({ page }) => {
  await page.goto('/');
  await page.evaluate((data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], 'pasted.png', { type: 'image/png' }));
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  }, b64);
  await expect(page.locator('#loaded')).toBeVisible();
  await expect(page.locator('#loaded-name')).toContainText('pasted.png');
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
});

test('paste: text only is ignored silently (no error, nothing loaded)', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData('text/plain', 'just text');
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(300); // negative assertion: give a wrong handler time to act
  await expect(page.locator('#loaded')).toBeHidden();
  await expect(page.locator('#sr-error')).toHaveText('');
});
