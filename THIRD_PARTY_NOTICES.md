# Third-party notices

SuperResolution is released under the MIT licence (`package.json` `"license": "MIT"`). It uses the third-party software, model weights and images listed below, each under its own terms.

Owner: research-analyst (Ravi) · Backlog: SR-006 · Generated: 2026-12-04 from the lockfile install in this repo. Regenerate before each release (see "How this file was made").

## 1. What reaches the browser

The deployed static site ships only code bundled by Vite and the self-hosted model weights (decision PL-02). From the production tree below, the parts that can reach the browser are:

| Component | Version | Licence | Copyright / upstream |
|---|---|---|---|
| `@tensorflow/tfjs` and `@tensorflow/tfjs-core`, `-backend-cpu`, `-backend-webgl`, `-converter`, `-data` | 4.11.0 | Apache-2.0 | Google LLC, https://github.com/tensorflow/tfjs |
| `@tensorflow/tfjs-layers` | 4.11.0 | Apache-2.0 AND MIT | Google LLC; source headers: "Copyright 2018 Google LLC. Use of this source code is governed by an MIT-style license ... https://opensource.org/licenses/MIT." Some files are instead "Copyright 2022 CodeSmith LLC" or "Copyright 2023 CodeSmith LLC" under the same MIT-style licence (see "MIT notice: CodeSmith LLC" below). |
| `upscaler` | 1.0.0 | MIT | Copyright (c) 2022 Kevin Scott, https://github.com/thekevinscott/UpscalerJS |
| `@upscalerjs/esrgan-slim`, `@upscalerjs/esrgan-medium` (code + weights, x2/x3/x4) | 1.0.0 | MIT (weights: see section 3) | Copyright (c) 2022 Kevin Scott |
| `@upscalerjs/default-model` | 1.0.0 | MIT | Copyright (c) 2022 Kevin Scott (a dependency of `upscaler`). **Bundled:** its model definition is in the enhance worker chunk, because `upscaler` imports it as the default model. Its weights are not self-hosted in `dist/`. |
| tfjs runtime helpers: `long`, `seedrandom`, `core-js`, `regenerator-runtime` | see table 2 | Apache-2.0 / MIT | see table 2 |
| Sample images `coffee`, `chelsea` | scikit-image 0.26.0 | CC0 | see section 4 |

Checked 2026-12-07 against the current `dist/` build. The enhance worker chunk (`dist/assets/enhance.worker-*.js`; the part after the dash is a content hash that changes between builds) contains the `@upscalerjs/default-model` 1.0.0 definition and 8 CodeSmith LLC licence banners from `@tensorflow/tfjs-layers` (5 x 2022, 3 x 2023). The bicubic worker chunk (`dist/assets/bicubic.worker-*.js`) bundles only project code (`src/lib/bicubic.ts`, `src/lib/image.ts`, `src/enhance/messages.ts`, MIT) and contains no third-party code or licence banners. Re-check after any dependency or import change.

The `@tensorflow/*` packages ship no `LICENSE` file in the npm tarball; the licence above is the `license` field of each `package.json`. The full Apache License 2.0 text, which covers `@tensorflow/*`, `long` and the other Apache-2.0 packages, is reproduced in section 7 of this file. No `NOTICE` file was found in any `@tensorflow/*` package in `node_modules`.

### MIT licence text (upscaler, @upscalerjs/*)

```
MIT License

Copyright (c) 2022 Kevin Scott

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

(`@upscalerjs/maxim-deblurring` 0.1.0 has the same text with "Copyright (c) 2023 Kevin Scott".)

## 2. All production dependencies (`npm ls --all --omit=dev`)

104 packages, licence from each installed `package.json`. Summary from `npx license-checker@25.0.1 --production --summary` on 2026-12-04:

| Licence | Packages |
|---|---|
| MIT | 83 |
| Apache-2.0 | 8 |
| ISC | 8 |
| BSD-3-Clause | 2 |
| Apache-2.0 AND MIT | 1 |
| BlueOak-1.0.0 | 1 |
| BSD-2-Clause | 1 |
| UNLICENSED | 1: this project itself (`superresolution@0.1.0`), which license-checker reports as UNLICENSED because `package.json` has `"private": true`. Not a third-party package. |

All are permissive. No GPL, LGPL, AGPL, non-commercial or unknown licence.

Most of the tree (for example `wireit`, `chokidar`, `fast-glob`, `yargs`, `proper-lockfile`, `graceful-fs`) is pulled in by `upscaler@1.0.0`'s runtime dependency on the build tool `wireit ^0.14.0`, and by `@tensorflow/tfjs`'s Node-side helpers (`node-fetch`, `yargs`, `@types/*`). These are installed by `npm ci` but are not expected in the browser bundle (see section 1).

### BlueOak-1.0.0: graceful-fs

- `graceful-fs@4.2.12`, licence **BlueOak-1.0.0** (Blue Oak Model License 1.0.0), https://github.com/isaacs/node-graceful-fs
- Path: `upscaler@1.0.0 > wireit@0.14.13 > proper-lockfile@4.1.2 > graceful-fs@4.2.12` (`npm ls graceful-fs --omit=dev`).
- Accepted by user/Project Lead decision of 2026-12-04 (`docs/decisions.md`).
- Its one condition, from `node_modules/graceful-fs/LICENSE.md`, section "Notices": "You must ensure that everyone who gets a copy of any part of this software from you, with or without changes, also gets the text of this license or a link to <https://blueoakcouncil.org/license/1.0.0>." This file gives that link. graceful-fs is a Node file-system module and is not expected in the browser bundle.

### Full list

| Package | Version | Licence | Repository |
|---|---|---|---|
| @nodelib/fs.scandir | 2.1.5 | MIT | https://github.com/nodelib/nodelib/tree/master/packages/fs/fs.scandir |
| @nodelib/fs.stat | 2.0.5 | MIT | https://github.com/nodelib/nodelib/tree/master/packages/fs/fs.stat |
| @nodelib/fs.walk | 1.2.8 | MIT | https://github.com/nodelib/nodelib/tree/master/packages/fs/fs.walk |
| @tensorflow/tfjs-backend-cpu | 4.11.0 | Apache-2.0 | https://github.com/tensorflow/tfjs |
| @tensorflow/tfjs-backend-webgl | 4.11.0 | Apache-2.0 | https://github.com/tensorflow/tfjs |
| @tensorflow/tfjs-converter | 4.11.0 | Apache-2.0 | https://github.com/tensorflow/tfjs |
| @tensorflow/tfjs-core | 4.11.0 | Apache-2.0 | https://github.com/tensorflow/tfjs |
| @tensorflow/tfjs-data | 4.11.0 | Apache-2.0 | https://github.com/tensorflow/tfjs |
| @tensorflow/tfjs-layers | 4.11.0 | Apache-2.0 AND MIT | https://github.com/tensorflow/tfjs |
| @tensorflow/tfjs | 4.11.0 | Apache-2.0 | https://github.com/tensorflow/tfjs |
| @types/long | 4.0.2 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| @types/node-fetch | 2.6.13 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| @types/node | 26.6.11 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| @types/offscreencanvas | 2019.3.0 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| @types/offscreencanvas | 2019.7.3 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| @types/seedrandom | 2.4.34 | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped |
| @upscalerjs/default-model | 1.0.0 | MIT | https://github.com/thekevinscott/upscaler |
| @upscalerjs/esrgan-medium | 1.0.0 | MIT | https://github.com/thekevinscott/upscaler |
| @upscalerjs/esrgan-slim | 1.0.0 | MIT | https://github.com/thekevinscott/upscaler |
| @upscalerjs/esrgan-thick | 1.0.0 | MIT | https://github.com/thekevinscott/upscaler |
| @upscalerjs/maxim-deblurring | 0.1.0 | MIT | https://github.com/thekevinscott/upscaler |
| @webgpu/types | 0.1.30 | BSD-3-Clause | https://github.com/gpuweb/types |
| ansi-regex | 5.0.1 | MIT | https://github.com/chalk/ansi-regex |
| ansi-styles | 4.3.0 | MIT | https://github.com/chalk/ansi-styles |
| anymatch | 3.1.3 | ISC | https://github.com/micromatch/anymatch |
| argparse | 1.0.10 | MIT | https://github.com/nodeca/argparse |
| asynckit | 0.4.0 | MIT | https://github.com/alexindigo/asynckit |
| balanced-match | 4.0.4 | MIT | https://github.com/juliangruber/balanced-match |
| binary-extensions | 2.3.0 | MIT | https://github.com/sindresorhus/binary-extensions |
| brace-expansion | 5.1.2 | MIT | https://github.com/juliangruber/brace-expansion |
| braces | 3.0.3 | MIT | https://github.com/micromatch/braces |
| call-bind-apply-helpers | 1.0.2 | MIT | https://github.com/ljharb/call-bind-apply-helpers |
| chalk | 4.1.2 | MIT | https://github.com/chalk/chalk |
| chokidar | 3.6.0 | MIT | https://github.com/paulmillr/chokidar |
| cliui | 7.0.4 | ISC | https://github.com/yargs/cliui |
| color-convert | 2.0.1 | MIT | https://github.com/Qix-/color-convert |
| color-name | 1.1.4 | MIT | https://github.com/colorjs/color-name |
| combined-stream | 1.0.8 | MIT | https://github.com/felixge/node-combined-stream |
| core-js | 3.29.1 | MIT | https://github.com/zloirock/core-js |
| delayed-stream | 1.0.0 | MIT | https://github.com/felixge/node-delayed-stream |
| dunder-proto | 1.0.1 | MIT | https://github.com/es-shims/dunder-proto |
| emoji-regex | 8.0.0 | MIT | https://github.com/mathiasbynens/emoji-regex |
| es-define-property | 1.0.1 | MIT | https://github.com/ljharb/es-define-property |
| es-errors | 1.3.0 | MIT | https://github.com/ljharb/es-errors |
| es-object-atoms | 1.1.2 | MIT | https://github.com/ljharb/es-object-atoms |
| es-set-tostringtag | 2.1.0 | MIT | https://github.com/es-shims/es-set-tostringtag |
| escalade | 3.2.0 | MIT | https://github.com/lukeed/escalade |
| fast-glob | 3.3.3 | MIT | https://github.com/mrmlnc/fast-glob |
| fastq | 1.20.3 | ISC | https://github.com/mcollina/fastq |
| fill-range | 7.1.1 | MIT | https://github.com/jonschlinkert/fill-range |
| form-data | 4.0.6 | MIT | https://github.com/form-data/form-data |
| function-bind | 1.1.2 | MIT | https://github.com/Raynos/function-bind |
| get-caller-file | 2.0.5 | ISC | https://github.com/stefanpenner/get-caller-file |
| get-intrinsic | 1.3.0 | MIT | https://github.com/ljharb/get-intrinsic |
| get-proto | 1.0.1 | MIT | https://github.com/ljharb/get-proto |
| glob-parent | 5.1.2 | ISC | https://github.com/gulpjs/glob-parent |
| gopd | 1.2.0 | MIT | https://github.com/ljharb/gopd |
| graceful-fs | 4.2.12 | BlueOak-1.0.0 | https://github.com/isaacs/node-graceful-fs |
| has-flag | 4.0.0 | MIT | https://github.com/sindresorhus/has-flag |
| has-symbols | 1.1.0 | MIT | https://github.com/inspect-js/has-symbols |
| has-tostringtag | 1.0.2 | MIT | https://github.com/inspect-js/has-tostringtag |
| hasown | 2.0.4 | MIT | https://github.com/inspect-js/hasOwn |
| is-binary-path | 2.1.0 | MIT | https://github.com/sindresorhus/is-binary-path |
| is-extglob | 2.1.1 | MIT | https://github.com/jonschlinkert/is-extglob |
| is-fullwidth-code-point | 3.0.0 | MIT | https://github.com/sindresorhus/is-fullwidth-code-point |
| is-glob | 4.0.3 | MIT | https://github.com/micromatch/is-glob |
| is-number | 7.0.0 | MIT | https://github.com/jonschlinkert/is-number |
| jsonc-parser | 3.3.1 | MIT | https://github.com/microsoft/node-jsonc-parser |
| long | 4.0.0 | Apache-2.0 | https://github.com/dcodeIO/long.js |
| math-intrinsics | 1.1.0 | MIT | https://github.com/es-shims/math-intrinsics |
| merge2 | 1.4.1 | MIT | https://github.com/teambition/merge2 |
| micromatch | 4.0.8 | MIT | https://github.com/micromatch/micromatch |
| mime-db | 1.52.0 | MIT | https://github.com/jshttp/mime-db |
| mime-types | 2.1.35 | MIT | https://github.com/jshttp/mime-types |
| node-fetch | 2.6.13 | MIT | https://github.com/bitinn/node-fetch |
| normalize-path | 3.0.0 | MIT | https://github.com/jonschlinkert/normalize-path |
| picomatch | 2.3.2 | MIT | https://github.com/micromatch/picomatch |
| proper-lockfile | 4.1.2 | MIT | https://github.com/moxystudio/node-proper-lockfile |
| queue-microtask | 1.2.3 | MIT | https://github.com/feross/queue-microtask |
| readdirp | 3.6.0 | MIT | https://github.com/paulmillr/readdirp |
| regenerator-runtime | 0.13.11 | MIT | https://github.com/facebook/regenerator/tree/main/packages/runtime |
| require-directory | 2.1.1 | MIT | https://github.com/troygoode/node-require-directory |
| retry | 0.12.0 | MIT | https://github.com/tim-kos/node-retry |
| reusify | 1.1.0 | MIT | https://github.com/mcollina/reusify |
| run-parallel | 1.2.0 | MIT | https://github.com/feross/run-parallel |
| safe-buffer | 5.2.1 | MIT | https://github.com/feross/safe-buffer |
| seedrandom | 3.0.5 | MIT | https://github.com/davidbau/seedrandom |
| signal-exit | 3.0.7 | ISC | https://github.com/tapjs/signal-exit |
| sprintf-js | 1.0.3 | BSD-3-Clause | https://github.com/alexei/sprintf.js |
| string-width | 4.2.3 | MIT | https://github.com/sindresorhus/string-width |
| string_decoder | 1.4.0 | MIT | https://github.com/nodejs/string_decoder |
| strip-ansi | 6.0.1 | MIT | https://github.com/chalk/strip-ansi |
| supports-color | 7.2.0 | MIT | https://github.com/chalk/supports-color |
| to-regex-range | 5.0.1 | MIT | https://github.com/micromatch/to-regex-range |
| tr46 | 0.0.3 | MIT | https://github.com/Sebmaster/tr46.js |
| undici-types | 8.9.0 | MIT | https://github.com/nodejs/undici |
| upscaler | 1.0.0 | MIT | https://github.com/thekevinscott/UpscalerJS |
| webidl-conversions | 3.0.1 | BSD-2-Clause | https://github.com/jsdom/webidl-conversions |
| whatwg-url | 5.0.0 | MIT | https://github.com/jsdom/whatwg-url |
| wireit | 0.14.13 | Apache-2.0 | https://github.com/google/wireit |
| wrap-ansi | 7.0.0 | MIT | https://github.com/chalk/wrap-ansi |
| y18n | 5.0.8 | ISC | https://github.com/yargs/y18n |
| yargs-parser | 20.2.9 | ISC | https://github.com/yargs/yargs-parser |
| yargs | 16.2.2 | MIT | https://github.com/yargs/yargs |

## 3. Model weights

The weights are the files under `node_modules/@upscalerjs/<model>/models/`. v0.1 self-hosts `esrgan-slim` and `esrgan-medium` at x2, x3 and x4 (PL-01, PL-02); `esrgan-thick` and `maxim-deblurring` are installed but not shipped.

| Package | Weights licence (npm package) | Upstream training code / original weights | Training data (vendor page) | Source |
|---|---|---|---|---|
| `@upscalerjs/esrgan-slim` 1.0.0 | MIT, (c) 2022 Kevin Scott (package `LICENSE`) | idealo `image-super-resolution`: "The original ESRGAN repository is licensed under an Apache License 2.0" | DIV2K | https://upscalerjs.com/models/available/upscaling/esrgan-thick (retrieved 2026-12-04; the slim and medium pages were not fetched, same family) |
| `@upscalerjs/esrgan-medium` 1.0.0 | MIT, (c) 2022 Kevin Scott | same as above | DIV2K | same as above |
| `@upscalerjs/esrgan-thick` 1.0.0 (not shipped) | MIT, (c) 2022 Kevin Scott | same as above | DIV2K | https://upscalerjs.com/models/available/upscaling/esrgan-thick |
| `@upscalerjs/maxim-deblurring` 0.1.0 (not shipped) | MIT, (c) 2023 Kevin Scott | google-research/maxim: "The original MAXIM repository is licensed under an Apache License 2.0" | GoPro (motion blur) | https://upscalerjs.com/models/available/deblurring/maxim-deblurring |
| `@upscalerjs/default-model` 1.0.0 | MIT, (c) 2022 Kevin Scott | not checked | not checked | package `LICENSE` only |

Notes:
- The MIT wording comes from each package's `LICENSE` file and the "License" section of its `README.md` ("MIT License (c) Kevin Scott"). The Apache-2.0 upstream statements are quoted from the vendor model pages (research notes `knowledge/research-analyst/docs/upscalerjs-esrgan-models.md` and `upscalerjs-maxim-deblurring.md`).
- Credit: ESRGAN weights trained with idealo/image-super-resolution (https://github.com/idealo/image-super-resolution, Apache-2.0); MAXIM weights converted from google-research/maxim (https://github.com/google-research/maxim, Apache-2.0).
- idealo/image-super-resolution (https://github.com/idealo/image-super-resolution, branch `master`) has an Apache-2.0 `LICENSE` file and **no `NOTICE` file** in the repository root (checked 2026-12-07: security review `docs/security/review-v0.1.md` H3, and the repository root file list re-read the same day). So Apache-2.0 section 4(d) passes on no extra notice text.
- Not verified: whether google-research/maxim has a `NOTICE` file (MAXIM is not shipped in v0.1), and the licence terms of the DIV2K and GoPro datasets.

## 3a. Development-only tools (not distributed)

These devDependencies are under the Mozilla Public License 2.0 (MPL-2.0). They are used only to build and test the app. None of their code is copied into `dist/` or served by the Space, so MPL-2.0 distribution terms do not apply to the deployed site.

| Package | Version | Licence | Used for | Path |
|---|---|---|---|---|
| `axe-core` | 4.14.1 | MPL-2.0 | accessibility checks in Playwright tests | `@axe-core/playwright > axe-core` |
| `@axe-core/playwright` | 4.14.1 | MPL-2.0 | accessibility checks in Playwright tests | direct devDependency |
| `lightningcss` | 1.33.0 | MPL-2.0 | CSS processing during `vite build` (build tool, its own code is not in the output) | `vite > lightningcss` |

Source: each package's `package.json` `license` field and `npm ls axe-core @axe-core/playwright lightningcss` (2026-12-07); security review `docs/security/review-v0.1.md` SEC-11. If any of these is ever bundled or served, the Project Lead must review it first.

## 4. Sample images

| File | What | Licence | Credit |
|---|---|---|---|
| `samples/coffee.png`, `public/samples/coffee-128.png` | "Coffee cup", scikit-image 0.26.0 `skimage.data.coffee` | CC0: "No copyright restrictions. CC0 by the photographer (Rachel Michetti)." | Rachel Michetti, courtesy of Pikolo Espresso Bar, via scikit-image |
| `samples/chelsea.png`, `public/samples/chelsea-128.png` | "Chelsea the cat", scikit-image 0.26.0 `skimage.data.chelsea` | CC0: "No copyright restrictions. CC0 by the photographer (Stefan van der Walt)." | Stefan van der Walt, via scikit-image |

Source: https://scikit-image.org/docs/stable/api/skimage.data.html (scikit-image 0.26.0 docs), retrieved 2026-12-04. Full evidence, hashes and how the 128 px versions are made: `docs/assets-sources.md`. CC0 needs no attribution; the credit is a courtesy.

## 5. Papers to cite

- **ESRGAN:** Xintao Wang, Ke Yu, Shixiang Wu, Jinjin Gu, Yihao Liu, Chao Dong, Chen Change Loy, Yu Qiao, Xiaoou Tang. "ESRGAN: Enhanced Super-Resolution Generative Adversarial Networks." ECCV 2018 Workshops. arXiv:1809.00219, https://arxiv.org/abs/1809.00219, DOI 10.48550/arXiv.1809.00219 (from research note `knowledge/research-analyst/docs/sr-papers-esrgan-edsr.md`, retrieved 2026-12-04).
- **MAXIM** (model installed, not shipped in v0.1): Zhengzhong Tu, Hossein Talebi, Han Zhang, Feng Yang, Peyman Milanfar, Alan Bovik, Yinxiao Li. "MAXIM: Multi-Axis MLP for Image Processing." CVPR 2022 (oral). arXiv:2201.02973, https://arxiv.org/abs/2201.02973, DOI 10.48550/arXiv.2201.02973 (authors checked on the arXiv page, 2026-12-04).
- The MAXIM arXiv page shows the paper under CC BY-NC-ND 4.0, and the ESRGAN page under the arXiv non-exclusive distribution licence: cite and link; do not copy figures or text into this project.
- **UpscalerJS:** Kevin Scott, https://upscalerjs.com, https://github.com/thekevinscott/UpscalerJS.

## How this file was made

From the repo root, after `npm ci`:

```
npx license-checker@25.0.1 --production --summary      # licence counts (section 2)
npm ls --all --omit=dev --parseable                     # package paths; licence read from each package.json (full list)
npm ls graceful-fs --omit=dev                           # BlueOak path
```

Re-run before each release and after any dependency change. Any licence outside MIT, Apache-2.0, BSD, ISC, 0BSD or BlueOak-1.0.0 goes to the Project Lead before merging.

CodeSmith banners in the worker: `grep -o 'Copyright 20.. CodeSmith LLC' dist/assets/enhance.worker-*.js | sort | uniq -c`.

## 6. MIT notice: CodeSmith LLC (`@tensorflow/tfjs-layers`)

Files in `@tensorflow/tfjs-layers` 4.11.0 that reach the worker bundle carry this header (quoted from `node_modules/@tensorflow/tfjs-layers/dist/layers/preprocessing/category_encoding.js`):

```
/**
 * @license
 * Copyright 2022 CodeSmith LLC
 *
 * Use of this source code is governed by an MIT-style
 * license that can be found in the LICENSE file or at
 * https://opensource.org/licenses/MIT.
 * =============================================================================
 */
```

"Copyright 2022 CodeSmith LLC": `layers/preprocessing/category_encoding.js`, `center_crop.js`, `image_preprocessing.js`, `image_resizing.js`, `preprocessing_utils.js`.
"Copyright 2023 CodeSmith LLC" (same header otherwise): `layers/preprocessing/random_height.js`, `random_width.js`, `engine/base_random_layer.js`, `backend/random_seed.js`.

The package ships no separate LICENSE file for these, so the standard MIT licence text that the header points to (https://opensource.org/licenses/MIT) is given here. The wording is the same MIT text as the `upscaler` LICENSE in section 1; it was not re-fetched from opensource.org.

```
MIT License

Copyright 2022 CodeSmith LLC
Copyright 2023 CodeSmith LLC

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 7. Apache License, Version 2.0 (full text)

Applies to `@tensorflow/tfjs`, `@tensorflow/tfjs-core`, `-backend-cpu`, `-backend-webgl`, `-converter`, `-data`, `-layers` (Apache-2.0 part), `long`, `wireit`, and the upstream idealo/image-super-resolution and google-research/maxim code. Copied verbatim from `node_modules/wireit/LICENSE`, which is byte-identical to https://www.apache.org/licenses/LICENSE-2.0.txt (both SHA-256 `cfc7749b96f63bd31c3c42b5c471bf756814053e847c10f3eb003417bc523d30`, 202 lines, compared 2026-12-07).

```

                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright [yyyy] [name of copyright owner]

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
```
