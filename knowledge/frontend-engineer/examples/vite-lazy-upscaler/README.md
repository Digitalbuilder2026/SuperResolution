# Example: Vite config with `base: './'` and a lazy upscaler/tfjs chunk

Files: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.ts`, `src/enhance/engine.ts`, `verify-lazy.mjs`.

**Note:** this was a throwaway scratch project. Its `package.json` lists what `npm i --save-exact` installed there on
2026-12-04 (vite 8.4.1, typescript 7.0.2, upscaler 1.0.0, @tensorflow/tfjs 4.11.0). Those vite/typescript versions
are **not** a decision for the repo; the repo's own versions are chosen in `package.json` with Project Lead approval.

## What it shows
- `base: './'`: every built URL is relative, so `dist/` works under any Space sub-path (vite.dev: "If you don't know
  the base path in advance, you may set a relative base path").
- `src/enhance/engine.ts` is the **only** module that statically imports `@tensorflow/tfjs` and `upscaler`. `main.ts` reaches
  it only through `import('./enhance/engine')`, so Vite emits a separate chunk that is fetched on the first click.
  No manual chunk config is needed.
- `main.ts` reads the engine's type through a type-only `import()` type (erased at build time, so it does not pull the chunk in).
- `loadEngine()` memoises the promise: double clicks share one load. On failure it clears the cache so Retry works.
- Load time is measured separately from enhance time (needed for the Option A "load vs enhance" timing).
- tfjs backend: `setBackend('webgl')` with a `cpu` fallback, then `tf.ready()`.

## Gotcha found while building (strict TS caught it)
At first `main.ts` had no top-level `import`/`export`, so TypeScript treated it as a global script. The name
`const status` then clashed with the DOM global `window.status` (`TS2451: Cannot redeclare block-scoped variable 'status'`).
Fix: add `"moduleDetection": "force"` to tsconfig, and avoid global-looking names (`statusEl`).

## Verified
Run on 2026-12-04 in a scratch copy, Node v22.23.5, Playwright 1.63.0 Chromium (headless, `chromium.launch()`).

```
$ npm ls @tensorflow/tfjs
ex3-lazy-upscaler@ .../ex3
+-- @tensorflow/tfjs@4.11.0
`-- upscaler@1.0.0
  +-- @tensorflow/tfjs@4.11.0 deduped
  `-- @upscalerjs/default-model@1.0.0
    `-- @tensorflow/tfjs@4.11.0 deduped

$ npm run build
> tsc --noEmit && vite build
vite v8.4.1 building client environment for production...
transforming...
✓ 1278 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.32 kB │ gzip:   0.23 kB
dist/assets/index-C34nrvbU.js       3.02 kB │ gzip:   1.44 kB
dist/assets/engine-B98HgA9j.js  1,094.26 kB │ gzip: 277.09 kB
✓ built in 3.59s
```
The built `dist/index.html` references `./assets/index-C34nrvbU.js`, a relative path.

`verify-lazy.mjs` serves `dist/` at a nested path `http://space.test/spaces/someone/some-app/`. It aborts all
`https://` traffic, then clicks Enhance:
```
$ node verify-lazy.mjs
before click: [ '', 'assets/index-C34nrvbU.js' ]
after click:  [ 'assets/engine-B98HgA9j.js' ]
status text:  Engine ready: tfjs 4.11.0, backend webgl, Upscaler is function, load 183 ms
ALL LAZY-LOAD CHECKS PASSED
```
Startup JS is 1.44 kB gzip. tfjs + upscaler (277 kB gzip) load only on demand, which fits the "< 200 KB gz before first enhance" budget.
**Not verified:** model construction and `upscale()`. Both need weight downloads from jsDelivr, which this check deliberately blocked.
