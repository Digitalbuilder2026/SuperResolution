import { readFileSync } from 'node:fs';
import { test, expect } from './helpers';

// Perf budget (docs/perf.md): no main-thread long task > 200 ms once the result arrives, 1024 px Fast 4x.
// STUBBED WORKER: the real model at 1024 px x4 is far too slow under SwiftShader. As in Priya's
// bicubic-longtask.mjs, the enhance worker is replaced by a fake that returns a nearest-neighbour 4x with the
// same message protocol. This therefore measures only what the MAIN THREAD does with a result (decode, bicubic
// "Before", canvas draw, metrics wiring), not model speed.
const FAKE_WORKER = `
self.onmessage = (ev) => {
  const m = ev.data;
  if (m.type === 'load') {
    self.postMessage({ type: 'loaded', modelId: m.modelId, backend: 'webgl', cached: false, loadMs: 1, warmupMs: 1, baselineTensors: 0 });
  } else if (m.type === 'enhance') {
    const s = Number(m.modelId.slice(-1));
    const src = new Uint32Array(m.pixels);
    const W = m.width * s, H = m.height * s;
    const out = new Uint32Array(W * H);
    for (let y = 0; y < H; y++) { const r = ((y / s) | 0) * m.width; for (let x = 0; x < W; x++) out[y * W + x] = src[r + ((x / s) | 0)]; }
    self.postMessage({ type: 'done', id: m.id, width: W, height: H, pixels: out.buffer, enhanceMs: 1, numTensors: 0 }, [out.buffer]);
  }
};`;

test('1024 px Fast 4x (stubbed worker): no main-thread long task over 200 ms after the result arrives', async ({ page }) => {
  await page.route(/assets\/enhance\.worker-.*\.js$/, (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: FAKE_WORKER }));
  await page.addInitScript(() => {
    (window as any).__lt = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) (window as any).__lt.push({ s: e.startTime, d: e.duration }); })
      .observe({ type: 'longtask', buffered: true });
  });
  await page.goto('/');
  const b64 = await page.evaluate(async (edge) => {
    const cv = new OffscreenCanvas(edge, edge);
    const g = cv.getContext('2d')!;
    const id = g.createImageData(edge, edge);
    let seed = 1;
    for (let i = 0; i < id.data.length; i += 4) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const p = i / 4, x = p % edge, y = (p / edge) | 0;
      id.data[i] = (x * 3 + (seed & 31)) & 255; id.data[i + 1] = (y * 5 + ((seed >> 5) & 31)) & 255;
      id.data[i + 2] = ((x ^ y) + ((seed >> 10) & 31)) & 255; id.data[i + 3] = 255;
    }
    g.putImageData(id, 0, 0);
    const buf = new Uint8Array(await (await cv.convertToBlob({ type: 'image/png' })).arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    return btoa(s);
  }, 1024);
  await page.getByLabel('Choose image').setInputFiles({ name: 't1024.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') });
  await expect(page.getByRole('button', { name: 'Enhance' })).toBeEnabled();
  await page.getByRole('radio', { name: '4×' }).check();
  await page.getByRole('radio', { name: 'Fast' }).check();
  await page.waitForTimeout(500);
  await page.evaluate(() => { (window as any).__lt.length = 0; });
  await page.getByRole('button', { name: 'Enhance' }).click();
  await expect(page.getByTestId('result-size')).toHaveText(/4096\s*×\s*4096\s*px/, { timeout: 120_000 });
  await page.waitForTimeout(1500); // let post-result work (bicubic Before, draw) finish
  const lt: { s: number; d: number }[] = await page.evaluate(() => (window as any).__lt);
  const max = Math.max(0, ...lt.map((x) => x.d));
  expect(max, `long tasks (ms): ${JSON.stringify(lt.map((x) => Math.round(x.d)))}`).toBeLessThanOrEqual(200);
});
