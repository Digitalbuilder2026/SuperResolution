import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test, expect, ORIGIN_HOST, choose, enhanceAndWait, parseSize, imageSize, PNG_MAGIC, SAMPLES_DIR } from './helpers';
import type { Page } from '@playwright/test';

const SHOTS = path.join(SAMPLES_DIR, '..', '..', 'docs', 'qa', 'screenshots');
const SAMPLES = [
  { id: 'sample-1' as const, file: 'chelsea-128.png', stem: 'chelsea-128' },
  { id: 'sample-2' as const, file: 'coffee-128.png', stem: 'coffee-128' },
];

async function downloadPng(page: Page) {
  await page.getByRole('combobox', { name: 'Format' }).selectOption({ label: 'PNG' });
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  const d = await pending;
  return { name: d.suggestedFilename(), bytes: await readFile(await d.path()) };
}

async function shot(page: Page, view: 'before' | 'after', name: string) {
  await page.getByRole('button', { name: view === 'before' ? 'Before' : 'After', exact: true }).click();
  await page.locator('.stage').screenshot({ path: path.join(SHOTS, name) });
}

test.use({ deviceScaleFactor: 1, viewport: { width: 1100, height: 900 } });

// SR-080 E1/W-3 and A4: one full journey, watched for foreign hosts, the worker's model.json request,
// CSP violation events and CSP console messages.
test('E1/W-3 + A4: upload, 2x, 4x, Test mode and export hit only the origin, fetch model.json, and raise no CSP violation', async ({ page }) => {
  const hosts = new Set<string>();
  const modelJson: string[] = [];
  const cspConsole: string[] = [];
  page.on('request', (req) => {
    if (!/^(https?|wss?):/i.test(req.url())) return;
    const u = new URL(req.url());
    hosts.add(u.host);
    if (/\/models\/.+\/model\.json$/.test(u.pathname)) modelJson.push(u.pathname);
  });
  page.on('console', (m) => { if (/content security policy/i.test(m.text())) cspConsole.push(m.text()); });
  page.on('pageerror', (e) => { if (/content security policy/i.test(e.message)) cspConsole.push(e.message); });
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });

  await page.goto('/');
  await page.getByLabel('Choose image').setInputFiles(path.join(SAMPLES_DIR, 'chelsea-128.png'));
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
  await choose(page, '2×', 'Fast');
  await enhanceAndWait(page);
  await choose(page, '4×', 'Fast');
  await enhanceAndWait(page);
  await page.getByRole('checkbox', { name: /Test mode/ }).check();
  await enhanceAndWait(page);
  await expect(page.getByTestId('metrics-table')).toBeVisible();
  await downloadPng(page);

  expect([...hosts]).toEqual([ORIGIN_HOST]);
  expect(modelJson.length, 'worker requested models/.../model.json').toBeGreaterThan(0);
  expect(cspConsole).toEqual([]);
  expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
});

for (const s of SAMPLES) {
  for (const via of ['button', 'file'] as const) {
    test(`${s.file} via ${via}: 2x and 4x results are input x scale, exported PNG matches`, async ({ page }) => {
      const input = imageSize(readFileSync(path.join(SAMPLES_DIR, s.file)));
      expect(input.width).toBe(128);
      await page.goto('/');
      if (via === 'button') await page.getByTestId(s.id).click();
      else await page.getByLabel('Choose image').setInputFiles(path.join(SAMPLES_DIR, s.file));
      await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();

      for (const scale of [2, 4] as const) {
        await choose(page, `${scale}×`, 'Fast');
        await enhanceAndWait(page);
        const size = parseSize((await page.getByTestId('result-size').textContent()) ?? '');
        expect(size).toEqual({ width: input.width * scale, height: input.height * scale });
        const png = await downloadPng(page);
        expect(png.name).toBe(`${s.stem}_enhanced_${scale}x.png`);
        expect([...png.bytes.subarray(0, 8)]).toEqual(PNG_MAGIC);
        expect(imageSize(png.bytes)).toEqual(size);
        if (via === 'button' && scale === 2) {
          await shot(page, 'before', `${s.stem}-before.png`);
          await shot(page, 'after', `${s.stem}-after-2x.png`);
          await page.getByRole('button', { name: 'Wipe', exact: true }).click();
        }
      }
    });
  }
}
