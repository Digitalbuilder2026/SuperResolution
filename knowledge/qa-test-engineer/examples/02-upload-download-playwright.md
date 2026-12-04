# Example 2: Playwright e2e — upload a PNG fixture, assert the downloaded file

Goal: a good e2e test for R1 (upload) and R3 (export). It runs against a tiny static fixture page that stands in for the app: a labelled file input, magic-byte check, nearest-neighbour 2x "enhance", and PNG export via `<a download>`.

Why it is a good test:
- `setInputFiles` goes through the input's **label** (`getByLabel`), so it also checks that the input is labelled.
- `waitForEvent('download')` starts **before** the click (pattern from playwright.dev/docs/downloads).
- It asserts the **content**, not only that a download happened: `suggestedFilename()` follows `<stem>_enhanced_<scale>x.png`, the first 8 bytes are the PNG signature, and IHDR width and height are 4x4 (2x of the 2x2 fixture).
- A negative case uses an in-memory SVG disguised as `evil.png` / `image/png`. It proves validation sniffs bytes instead of trusting name or MIME.
- Web-first assertions (`toHaveText`, `toBeDisabled`) auto-wait, so there are no sleeps.
- Tracing is off in config and on the CLI (`--trace off`).
- **Mutation-checked:** changing the page's file name to `_enhanced` failed test 1 with `Expected: "tiny_enhanced_2x.png" / Received: "tiny_enhanced.png"`. The page was restored afterwards.

Browser note: @playwright/test 1.65.2 expects chromium revision 1255, but this machine has 1243 preinstalled. The config points `executablePath` at `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` (Chrome for Testing 158.0.8127.88) instead of running `playwright install`. In CI, use the normal `npx playwright install --with-deps chromium` and drop `executablePath`.

Layout: `make-fixture.mjs`, `fixtures/tiny.png` (generated), `site/index.html`, `serve.mjs`, `playwright.config.ts`, `tests/export.spec.ts`.

## make-fixture.mjs (generates a licence-free 2x2 RGBA PNG)
```js
// Writes fixtures/tiny.png: a 2x2 RGBA PNG (red, green, blue, half-transparent white). Licence-free, generated.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(2, 0); ihdr.writeUInt32BE(2, 4); ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const rows = Buffer.from([0, 255,0,0,255, 0,255,0,255,   0, 0,0,255,255, 255,255,255,128]);
writeFileSync(new URL('./fixtures/tiny.png', import.meta.url), Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0)),
]));
```

## site/index.html (fixture page)
```html
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Fixture: upload + export</title></head>
<body>
  <label for="file">Upload image</label>
  <input id="file" type="file" accept="image/png,image/jpeg,image/webp">
  <p id="status" role="status"></p>
  <button id="dl" type="button" disabled>Download</button>
  <canvas id="out" hidden></canvas>
<script>
// Stand-in for the real app: validate magic bytes, "enhance" = nearest-neighbour 2x, export PNG.
const $ = (id) => document.getElementById(id);
let stem = 'image';
$('file').addEventListener('change', async () => {
  const f = $('file').files[0];
  $('dl').disabled = true;
  const head = new Uint8Array(await f.slice(0, 4).arrayBuffer());
  if (!(head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47)) {
    $('status').textContent = 'Unsupported file type'; return;
  }
  const bmp = await createImageBitmap(f);
  const c = $('out'); c.width = bmp.width * 2; c.height = bmp.height * 2;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  stem = f.name.replace(/\.[^.]+$/, '');
  $('status').textContent = `Ready: ${c.width}x${c.height}`;
  $('dl').disabled = false;
});
$('dl').addEventListener('click', () => {
  $('out').toBlob((b) => {
    const a = Object.assign(document.createElement('a'),
      { href: URL.createObjectURL(b), download: `${stem}_enhanced_2x.png` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 0);
  }, 'image/png');
});
</script>
</body>
</html>
```

## serve.mjs
```js
// Minimal static server for the fixture page (stands in for `vite preview`).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
createServer(async (req, res) => {
  try {
    const body = await readFile(new URL('./site/index.html', import.meta.url));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(body);
  } catch { res.writeHead(500).end(); }
}).listen(4173, '127.0.0.1');
```

## playwright.config.ts
```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'off', // project rule; also pass --trace off on the CLI
  },
  webServer: { command: 'node serve.mjs', url: 'http://127.0.0.1:4173', reuseExistingServer: false },
  projects: [{
    name: 'chromium',
    use: {
      ...devices['Desktop Chrome'],
      // Preinstalled browser revision differs from this @playwright/test version: point at it
      // instead of running `playwright install`.
      launchOptions: { executablePath: process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' },
    },
  }],
});
```

## tests/export.spec.ts
```ts
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const fixture = path.join(__dirname, '..', 'fixtures', 'tiny.png');

test('upload PNG fixture, download a 2x PNG with the agreed file name', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Upload image').setInputFiles(fixture);
  await expect(page.getByRole('status')).toHaveText('Ready: 4x4'); // web-first assertion, auto-waits

  const downloadPromise = page.waitForEvent('download'); // start waiting before the click
  await page.getByRole('button', { name: 'Download' }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe('tiny_enhanced_2x.png');
  const bytes = await readFile(await download.path()); // resolves after the download finishes
  expect([...bytes.subarray(0, 8)]).toEqual(PNG_MAGIC);
  // IHDR width/height are big-endian uint32 at byte offsets 16 and 20.
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([4, 4]);
});

test('SVG disguised by name/MIME is rejected and export stays disabled', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Upload image').setInputFiles({
    name: 'evil.png',
    mimeType: 'image/png',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
  });
  await expect(page.getByRole('status')).toHaveText('Unsupported file type');
  await expect(page.getByRole('button', { name: 'Download' })).toBeDisabled();
});
```

## Verified
Run on 2026-12-04 in `<scratch>/qa-test-engineer/ex2` (not the repo), Node v22.23.5, @playwright/test 1.65.2, after `node make-fixture.mjs`.

Command: `../node_modules/.bin/playwright test --trace off --reporter=list` (followed by `echo "exit=$?"; ls test-results`)
```text

Running 2 tests using 1 worker

  ✓  1 [chromium] › tests/export.spec.ts:8:1 › upload PNG fixture, download a 2x PNG with the agreed file name (2.6s)
  ✓  2 [chromium] › tests/export.spec.ts:24:1 › SVG disguised by name/MIME is rejected and export stays disabled (186ms)

  2 passed (15.2s)
exit=0
```

No `test-results/` directory was created: no trace was recorded and nothing failed.
