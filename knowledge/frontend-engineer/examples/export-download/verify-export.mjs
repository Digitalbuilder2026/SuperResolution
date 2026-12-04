// Drives export-image.js in real Chromium; checks download filename, bytes (MIME) and pixels.
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');

const js = await readFile(new URL('./out/export-image.js', import.meta.url), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.route('http://app.test/**', (r) => r.request().url().endsWith('.js')
  ? r.fulfill({ contentType: 'text/javascript', body: js })
  : r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }));
await page.goto('http://app.test/');

const magic = (buf) => buf[0] === 0x89 && buf[1] === 0x50 ? 'image/png'
  : buf[0] === 0xff && buf[1] === 0xd8 ? 'image/jpeg'
  : buf.subarray(8, 12).toString() === 'WEBP' ? 'image/webp' : 'unknown';

async function exportAndCatch(format, name, scale, simulateNoWebp = false) {
  const [download, info] = await Promise.all([
    page.waitForEvent('download'),
    page.evaluate(async ({ format, name, scale, simulateNoWebp }) => {
      const m = await import('/export-image.js');
      if (simulateNoWebp) { // emulate Safari: unsupported type -> PNG
        const orig = HTMLCanvasElement.prototype.toBlob;
        HTMLCanvasElement.prototype.toBlob = function (cb, type, q) {
          return orig.call(this, cb, type === 'image/webp' ? 'image/png' : type, q);
        };
      }
      const c = document.createElement('canvas'); c.width = 8; c.height = 4; // fully transparent
      const ctx = c.getContext('2d'); ctx.fillStyle = 'rgb(255,0,0)'; ctx.fillRect(0, 0, 4, 4); // left half red
      const r = await m.encodeForExport(c, name, scale, format, 0.9);
      // decode the right (transparent) half back to see what the export did with alpha
      const bmp = await createImageBitmap(r.blob);
      const d = document.createElement('canvas'); d.width = bmp.width; d.height = bmp.height;
      const dctx = d.getContext('2d'); dctx.drawImage(bmp, 0, 0);
      const px = [...dctx.getImageData(6, 2, 1, 1).data];
      m.triggerDownload(r.blob, r.fileName);
      return { type: r.blob.type, fileName: r.fileName, fellBack: r.fellBack, rightHalfPixel: px };
    }, { format, name, scale, simulateNoWebp }),
  ]);
  const bytes = await readFile(await download.path());
  return { suggested: download.suggestedFilename(), sniffed: magic(bytes), ...info };
}

const png = await exportAndCatch('png', 'cat photo.final.PNG', 4);
console.log('png ', png);
assert.equal(png.suggested, 'cat photo.final_enhanced_4x.png');
assert.equal(png.sniffed, 'image/png'); assert.deepEqual(png.rightHalfPixel, [0, 0, 0, 0]); // alpha kept

const jpg = await exportAndCatch('jpeg', 'C:\\fakepath\\scan.jpeg', 2);
console.log('jpeg', jpg);
assert.equal(jpg.suggested, 'scan_enhanced_2x.jpg');
assert.equal(jpg.sniffed, 'image/jpeg'); assert.equal(jpg.type, 'image/jpeg');
assert.ok(jpg.rightHalfPixel.slice(0, 3).every((v) => v > 245), 'transparent area must be white, not black');

const webp = await exportAndCatch('webp', 'pixel-art.gif', 8);
console.log('webp', webp);
assert.equal(webp.suggested, 'pixel-art_enhanced_8x.webp'); assert.equal(webp.sniffed, 'image/webp');
assert.equal(webp.fellBack, false);

const fb = await exportAndCatch('webp', 'pixel-art.gif', 8, true);
console.log('webp->png fallback', fb);
assert.equal(fb.suggested, 'pixel-art_enhanced_8x.png'); assert.equal(fb.sniffed, 'image/png');
assert.equal(fb.fellBack, true);

await browser.close();
console.log('ALL EXPORT CHECKS PASSED');
