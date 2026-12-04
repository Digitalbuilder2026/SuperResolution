# UpscalerJS: registry entry + timed load/enhance with patchSize, padding, progress, AbortSignal

Goal: the shape of one model-registry entry and the enhance call, with the timing split the lab asks for (model load vs enhance), tiling, progress, cancel, and dispose. Versions: upscaler 1.0.0, @upscalerjs/esrgan-slim 1.0.0 (x4), @tensorflow/tfjs 4.11.0.

Two parts:
1. `registry.ts`: the TypeScript the app should use (ESM imports). **Type-checked** against the repo's real packages; not executed as-is (no bundler in this scratch run).
2. `run.js` + `page.html` + `serve-and-run.mjs`: the same logic with the packages' UMD builds, **executed** in headless Chromium through Playwright, serving the repo's `node_modules` locally (weights loaded from the package's `models/x4/model.json` through `path`, so no CDN).

## registry.ts (app code, type-checked)
```ts
// registry.ts: one model-registry entry and the enhance call the app should make.
import * as tf from '@tensorflow/tfjs';
import Upscaler, { AbortError } from 'upscaler';
import slimX4 from '@upscalerjs/esrgan-slim/4x';

export interface RegistryEntry {
  model: typeof slimX4;      // UpscalerJS model definition
  path?: string;             // set when weights are self-hosted; omit to use jsDelivr
  scale: 2 | 3 | 4 | 8;
  patchSize: number;
  padding: number;
  maxInputEdge: number;      // cap long edge before upscale()
}

export const REGISTRY: Record<string, RegistryEntry> = {
  'pixelated:fast:4': { model: slimX4, scale: 4, patchSize: 64, padding: 2, maxInputEdge: 1024 },
};

export interface EnhanceResult { src: string; loadMs: number; enhanceMs: number; backend: string }

export async function enhance(
  key: string, input: string | HTMLImageElement, signal: AbortSignal,
  onProgress: (pct: number) => void,
): Promise<EnhanceResult> {
  const entry = REGISTRY[key];
  if (!entry) throw new Error(`unknown model ${key}`);
  await tf.setBackend('webgl').catch(() => tf.setBackend('cpu'));
  await tf.ready();

  const t0 = performance.now();
  const upscaler = new Upscaler({ model: entry.path ? { ...entry.model, path: entry.path } : entry.model });
  await upscaler.ready;                       // model load (download + parse)
  const loadMs = performance.now() - t0;

  try {
    const t1 = performance.now();
    const src = await upscaler.upscale(input, {
      output: 'base64', patchSize: entry.patchSize, padding: entry.padding,
      awaitNextFrame: true, signal, progress: (pct: number) => onProgress(pct),
    });
    return { src, loadMs, enhanceMs: performance.now() - t1, backend: tf.getBackend() };
  } finally {
    await upscaler.dispose();                 // in the app: keep one instance per model and reuse it
  }
}

export const isAbort = (e: unknown): boolean => e instanceof AbortError; // e.name is "Error", so test the class
```

## page.html
```html
<!doctype html>
<meta charset="utf-8">
<title>upscaler smoke</title>
<!-- UMD builds straight from the repo's node_modules (same versions the app pins) -->
<script src="/node_modules/@tensorflow/tfjs/dist/tf.min.js"></script>
<script src="/node_modules/@upscalerjs/default-model/dist/umd/index.min.js"></script>
<script src="/node_modules/upscaler/dist/browser/umd/upscaler.min.js"></script>
<script src="/node_modules/@upscalerjs/esrgan-slim/dist/umd/models/esrgan-slim/src/x4/index.min.js"></script>
<script src="run.js"></script>
```

## run.js (executed in Chromium)
```js
// run.js: registry entry + timed load + upscale with patchSize/padding/progress/AbortSignal.
// Plain JS of the TypeScript in the knowledge example (UMD globals instead of imports).
const REGISTRY = {
  'pixelated:fast:4': {
    model: () => window.ESRGANSlim4x,           // = import x4 from '@upscalerjs/esrgan-slim/4x'
    // self-hosted weights: copied path overrides the jsDelivr CDN lookup
    path: '/node_modules/@upscalerjs/esrgan-slim/models/x4/model.json',
    scale: 4, patchSize: 64, padding: 2, maxInputEdge: 1024,
  },
};

function testImage(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    g.fillStyle = `rgb(${(x * 7) % 256},${(y * 5) % 256},${((x + y) * 3) % 256})`; g.fillRect(x, y, 1, 1);
  }
  return c.toDataURL('image/png');
}

window.runSmoke = async () => {
  await tf.setBackend('webgl').catch(() => tf.setBackend('cpu'));
  await tf.ready();
  const entry = REGISTRY['pixelated:fast:4'];
  const tensorsBefore = tf.memory().numTensors;

  const t0 = performance.now();
  const upscaler = new Upscaler({ model: { ...entry.model(), path: entry.path } });
  await upscaler.ready;                                          // weights fetched + parsed
  const loadMs = performance.now() - t0;

  const src = testImage(96, 96);
  const progress = [];
  const controller = new AbortController();
  const t1 = performance.now();
  const out = await upscaler.upscale(src, {
    output: 'base64', patchSize: entry.patchSize, padding: entry.padding,
    awaitNextFrame: true, signal: controller.signal,
    progress: (pct) => progress.push(Number(pct.toFixed(3))),
  });
  const enhanceMs = performance.now() - t1;
  const img = new Image(); img.src = out; await img.decode();

  // Cancellation: abort after the first patch; the promise must reject with AbortError.
  const c2 = new AbortController();
  let abortResult = 'not aborted';
  try {
    await upscaler.upscale(src, { patchSize: entry.patchSize, padding: entry.padding, awaitNextFrame: true,
      signal: c2.signal, progress: () => c2.abort() });
  } catch (e) { abortResult = `name=${e.name} instanceofUpscalerAbortError=${e instanceof Upscaler.AbortError} message=${e.message}`; }

  await upscaler.dispose();
  return {
    backend: tf.getBackend(), tfjs: tf.version.tfjs,
    renderer: (() => { const g = document.createElement('canvas').getContext('webgl'); const e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'n/a'; })(),
    loadMs: Math.round(loadMs), enhanceMs: Math.round(enhanceMs),
    outSize: `${img.naturalWidth}x${img.naturalHeight}`,
    progress, abortResult,
    tensorsBefore, tensorsAfterDispose: tf.memory().numTensors,
  };
};
```

## serve-and-run.mjs (Node 22 + global Playwright)
```js
// serve-and-run.mjs: static server (page from this dir, /node_modules from the repo) + Playwright.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire('/opt/node22/lib/node_modules/');
const { chromium } = require('playwright');

const REPO = '/home/user/SuperResolution';
const HERE = new URL('.', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.bin': 'application/octet-stream' };
const server = http.createServer(async (req, res) => {
  const p = normalize(decodeURIComponent(req.url.split('?')[0]));
  const file = p.startsWith('/node_modules/') ? join(REPO, p) : join(HERE, p === '/' ? 'page.html' : p);
  let body;
  try { body = await readFile(file); } catch { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }); res.end(body);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch();
const page = await browser.newPage();
const requests = [];
page.on('request', (r) => requests.push(new URL(r.url()).host));
page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') console.log(`[${m.type()}]`, m.text().slice(0, 200)); });
await page.goto(`http://127.0.0.1:${port}/`);
const result = await page.evaluate(() => window.runSmoke());
console.log(JSON.stringify(result, null, 1));
console.log('hosts contacted:', [...new Set(requests)].join(', '));
await browser.close(); server.close();
```

## Verified
Run on 2026-12-04 in the scratch folder (`node_modules` symlinked to the repo's for tsc), Node v22.23.5, global Playwright with `chromium.launch()`.

```
$ node serve-and-run.mjs
[warning] [.WebGL-0x1da4003b1e00]GL Driver Message (OpenGL, Performance, GL_CLOSE_PATH_NV, High): GPU stall due to ReadPixels
{
 "backend": "webgl",
 "tfjs": "4.11.0",
 "renderer": "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
 "loadMs": 20,
 "enhanceMs": 7643,
 "outSize": "384x384",
 "progress": [
  0.25,
  0.5,
  0.75,
  1
 ],
 "abortResult": "name=Error instanceofUpscalerAbortError=true message=The upscale request received an abort signal",
 "tensorsBefore": 0,
 "tensorsAfterDispose": 0
}
hosts contacted: 127.0.0.1:35751
exit=0

$ tsc --noEmit --strict --target es2022 --module esnext --moduleResolution bundler --lib es2022,dom --skipLibCheck registry.ts
tsc exit=0
```

What the run shows
- Backend `webgl` on SwiftShader (software GPU), so the 7.6 s enhance for 96x96 -> 384x384 is **not** a real-device number; it includes first-run shader compilation (no warmup). Do not quote it as a benchmark.
- Model load (local, 0.9 MB-class slim weights) took tens of ms; from jsDelivr it will be network-bound. Report both times separately.
- `patchSize: 64` on 96x96 -> 4 patches -> progress 0.25, 0.5, 0.75, 1.
- Aborting from inside `progress` rejects with `AbortError`, but `e.name` is `"Error"`; test with `instanceof AbortError` (named export of `upscaler`).
- `tf.memory().numTensors` 0 before and 0 after `dispose()`: no leak.
- Only `127.0.0.1` was contacted, confirming an explicit `path` bypasses the CDN.

## Not verified
- `registry.ts` was not run, only type-checked (the UMD run covers the same calls).
- No real GPU, no `esrgan-medium/thick` or `maxim-deblurring`, no warmup timing, no Web Worker.
