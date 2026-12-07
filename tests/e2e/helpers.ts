import { test as base, expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export { expect };

export const ORIGIN_HOST = '127.0.0.1:4173';
export const FIXTURES = path.join(HERE, '..', 'fixtures');
export const SAMPLES_DIR = path.join(HERE, '..', '..', 'public', 'samples');
export const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
export const JPEG_MAGIC = [0xff, 0xd8, 0xff];

/**
 * `test` with an automatic network guard (SR-060, plan section 7 item 9): every http(s)/ws request
 * made by the page must go to 127.0.0.1:4173. Anything else fails the test at teardown.
 * data: and blob: URLs are same-document and are not network requests.
 */
export const test = base.extend<{ networkGuard: void }>({
  networkGuard: [
    async ({ page }, use) => {
      const offenders: string[] = [];
      const check = (url: string) => {
        if (!/^(https?|wss?):/i.test(url)) return;
        if (new URL(url).host !== ORIGIN_HOST) offenders.push(url);
      };
      page.on('request', (req) => check(req.url()));
      page.on('websocket', (ws) => check(ws.url()));
      await use();
      expect(offenders, 'requests to hosts other than ' + ORIGIN_HOST).toEqual([]);
    },
    { auto: true },
  ],
});

/** Width and height from the header bytes of a PNG or JPEG file. */
export function imageSize(buf: Buffer): { width: number; height: number } {
  if (buf.subarray(0, 8).equals(Buffer.from(PNG_MAGIC))) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }; // IHDR
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) }; // SOFn
      }
      i += 2 + buf.readUInt16BE(i + 2);
    }
  }
  throw new Error('not a PNG/JPEG or no size found');
}

/** Image files committed in public/samples/, sorted by name. */
export function sampleFiles(): string[] {
  return readdirSync(SAMPLES_DIR).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort().map((f) => path.join(SAMPLES_DIR, f));
}

export function parseSize(text: string): { width: number; height: number } {
  const m = /(\d+)\s*[×x]\s*(\d+)\s*px/.exec(text);
  if (!m) throw new Error(`no "W × H px" in: ${text}`);
  return { width: Number(m[1]), height: Number(m[2]) };
}

// Sequential on purpose: two .check() calls in Promise.all race on the single mouse (found by Tomas).
export async function choose(page: Page, scale: '2×' | '3×' | '4×', quality: 'Fast' | 'Balanced') {
  await page.getByRole('radio', { name: scale }).check();
  await page.getByRole('radio', { name: quality }).check();
}

/** Click Enhance and wait until the result is on screen (result size and enhance timing visible). */
export async function enhanceAndWait(page: Page) {
  await page.getByRole('button', { name: 'Enhance' }).click();
  await expect(page.getByTestId('result-size')).toBeVisible();
  await expect(page.getByTestId('time-enhance')).toHaveText(/Enhance: \d/);
  await expect(page.locator('#sr-status')).toHaveText(/^Done\./);
}

export async function openSample(page: Page, id: 'sample-1' | 'sample-2') {
  await page.goto('/');
  await page.getByTestId(id).click();
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
}
