# Performance notes

Owner: browser-performance-engineer (Priya). Budgets: `.claude/skills/performance-profiling/SKILL.md`.
Status: P1 worker smoke run, P4 review of the integrated app (main at a66ff96). Real-GPU numbers are still to come.

## How to read these numbers
Everything below so far was measured in **headless Chromium 158 on SwiftShader** (a software GPU on the CPU,
`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))`). These runs check correctness only. **They are not benchmarks**
and must not be compared with the budgets. Real numbers need a hardware GPU (P3 and later).

## P1 worker smoke run (2026-12-07)
Real `src/enhance/client.ts` + `enhance.worker.ts`, Vite build, weights self-hosted from `public/models/`.
Input 128×128, patchSize 64, padding 4, backend `webgl`.

| Run | Model | loadMs | warmupMs | enhanceMs | numTensors after (baseline) |
|---|---|---|---|---|---|
| cold | esrgan-slim x2 | 39 | 3126 | 12200 | 24 (24) |
| cached | esrgan-slim x2 | 0 | 0 | 11969 | 24 (24) |
| after a cancel | esrgan-slim x2 | 0 | 0 | 12715 | 24 (24) |
| switch | esrgan-slim x4 | 44 | 2191 | 18142 | 24 (24) |

- Abort: a 256×256 job cancelled on its first progress event stopped after 1 of 16 patches; numTensors 24 after abort.
- Switching models disposes the old one: the new baseline is 24, not 48.
- Only 127.0.0.1 was contacted.

## Findings that shape the code
- **`awaitNextFrame: true` is kept.** With `false` (scratch variant, same run), enhance was about 20% faster
  (8.7 s vs 10.9 s cached), but the worker never saw the abort and ran the job to the end.
- **Warmup** is one real dummy upscale at patchSize × patchSize, not `upscaler.warmup()` alone (see
  `knowledge/browser-performance-engineer/examples/load-vs-enhance-timing/README.md`).
- **Inputs under 64 px** (from cv-ml-engineer's review, not yet measured by me): a side shorter than patchSize gives a
  patch of a new shape (UpscalerJS uses `min(patchSize, side)`), so that run pays one extra shader compile that warmup
  did not cover. To measure in P3: an enhance of a 48×40 input right after warmup vs a second run of the same input.

## P4 review of the integrated app (2026-12-07, main at a66ff96)
Built app served by `vite preview` at 127.0.0.1:4173, Playwright 1.63.0 `chromium.launch()` (headless Chromium 158),
SwiftShader GL, 4-core Intel Xeon 2.1 GHz. Scripts: `/tmp/claude-0/s/384962249436/scratchpad/priya-p4/` (scratch, not committed).
Main-thread long tasks are pure JS/CPU work, so they are informative here; GPU timings are not benchmarks.

### Startup (3 cold loads)
| Metric | Result | Budget |
|---|---|---|
| JS before first Enhance | `main-*.js` 30.7 KB raw, **11.3 KB gz** (11.7 KB transferred) + CSS 2.6 KB gz + HTML 3.5 KB gz | < 200 KB gz: pass |
| First contentful paint | 52 / 68 / 160 ms | < 1.5 s: pass |
| DOMContentLoaded / load | 44-73 ms / 44-74 ms | |
| Long tasks during load | none | |
| Interactive (click "Try sample 1" until the image shows) | 93-99 ms | |
| tfjs lazy | No worker and no request for `enhance.worker-*.js` (298 KB gz, 1.9 MB raw), x2 chunk or weights before the first Enhance click. After the click: worker chunk, `x2-*.js`, `getModelDefinition-*.js`, `models/esrgan-slim/x2/model.json` + shard, all from 127.0.0.1 | pass |

No Lighthouse in this environment, so there is no Lighthouse score; FCP and long tasks come from the Paint Timing and Long Tasks APIs.

### Main-thread long tasks at the end of an enhance: the bicubic "Before" (Tomás's handoff)
Method: the real built app and the real `main.ts` path (upload, picker, `EnhanceClient`, `renderResult`), with the worker
script answered by a stand-in (same protocol, nearest-neighbour output computed in the worker) through `page.route`, so the
only main-thread work measured is what the app does with the result. `PerformanceObserver({ type: 'longtask' })`.

| Case (Normal mode) | Output | Longest main-thread task, a66ff96 | Proposed fix (below) | Budget |
|---|---|---|---|---|
| 1024 px, Fast (slim) 4x | 4096 x 4096 | **2836 ms** (one task) | 218 ms; **105-114 ms** with the `drawToCanvas` change too | none > 200 ms |
| 768 px, Balanced (medium) 4x | 3072 x 3072 | **932 ms** | 134 ms; **56-61 ms** with the `drawToCanvas` change too | none > 200 ms |

Where the 2.8 s goes (CDP CPU profile, 1024 px 4x): `resizeBicubic` 1533 ms self time (about 90%), `drawToCanvas` x2
(an `ImageData` copy of each 64 MB buffer + `putImageData`) about 170 ms, everything else < 20 ms.
`upscaleBicubic` alone in the page: 1024 px 4x 1546-2333 ms, 768 px 4x 752-1334 ms, 512 px 4x 328-444 ms,
256 px 4x 72-79 ms, 1024 px 2x 465-564 ms. A canvas `drawImage` with `imageSmoothingQuality: 'high'` took 203 ms at
1024 to 4096 here (software raster) and its kernel is browser-defined, not INTER_CUBIC, so it was not chosen.

**Fix (in `src/enhance/`, done):** `bicubic.worker.ts` (2.8 KB chunk, no tfjs) + `bicubicClient.ts` compute the exact
`upscaleBicubic` off the main thread, started at the same time as the enhance so it runs on another core while the model
works. Measured with a harness page: 1024 px 4x took 1543-1766 ms in the worker with **no long task** on the main thread
and frames kept coming (largest frame gap 25-45 ms); output byte-identical to the main-thread `upscaleBicubic`;
768 px 4x 841 ms, no long task. The UI change in `src/main.ts` (and the optional one in `src/ui/dom.ts`) is Tomás's; the
patches above were measured on a scratch copy of the app, not on `main`.

**Test mode** has a separate long task: 245 ms (256 px upload) to 310 ms (1024 px upload) when the result arrives. The
profile puts it in SSIM (`lib/metrics.ts`: the Gaussian filter 198 ms and its reflect-index helper 49 ms, two SSIMs per run).
The bicubic in Test mode is small (truth capped at 256 px, 13 ms). Handed to cv-ml-engineer.

**SSIM fix (Kenji, 2026-12-07, `src/lib/metrics.ts`, not yet re-measured in the real app).** skimage filters the whole
plane with `reflect` borders, then crops 5 px (the filter radius) off the SSIM map before the mean. Every kept pixel's
11x11 window is fully inside the image, so reflected values never reach the result. `ssim()` now does only that work:
a horizontal 11-tap pass over the interior columns of every row (x, y, x², y², xy in one loop), then a vertical 11-tap
pass over the interior rows fused with the SSIM formula, over Float64 typed arrays allocated once per call (none per
pixel). No reflect-index helper is called (the orchestrator's brief asked for a precomputed reflect table; it isn't
needed). The floating-point operations per kept pixel are the same as before, so results are **bit-identical** to the
old code (max |old - new| = 0 on 21 random pairs from 11x11 to 256x256; the unit test asserts <= 1e-12 against a copy
of the old code, and skimage parity on `tests/fixtures/golden/metrics.json` still holds at 1e-6).

Micro-benchmark, one `ssim()` call, synthetic RGBA pair, this container (noisy shared CPU: about ±30 % run to run).
Node v22.23.5 (`--experimental-strip-types`), median of 30 warm calls; headless Chromium (Playwright), fresh page each
time, 1st call (cold JIT, which is what Test mode pays) and 5th call, 3 pages:

| Size | Node warm, old -> new | Chromium 1st call, old -> new | Chromium 5th call, old -> new |
|---|---|---|---|
| 128 x 84 | 31 -> **2.5 ms** | 36-47 -> **17-25 ms** | 18-20 -> **4-8 ms** |
| 256 x 170 | 83 -> **14 ms** | not measured | not measured |
| 256 x 256 (Test-mode cap) | 136 -> **31 ms** | 129-138 -> **51-55 ms** | 110-177 -> **17-31 ms** |

Two SSIMs per Test-mode result at the 256 px cap: about 260 ms before, about 70-90 ms after (first + second call),
on the main thread. Still to do (Priya): re-measure the long task in the real app. If it is still too long on slow
phones, run `scoreTestCase` in the bicubic worker; the code is pure and has no DOM dependency.

### Memory through the real UI (sample 1, 128 x 85, Fast 2x, real worker)
| Step | numTensors | Notes |
|---|---|---|
| model loaded + warmed (baseline) | 24 | loadMs 37, warmupMs 2863 |
| enhance 1 | 24 | enhanceMs 7893 |
| enhance 2 (cached) | 24 | enhanceMs 7290 |
| cancel on first progress | 24 (`aborted`) | `aborted` 216 ms after the click |
| enhance 3 (cached) | 24 | enhanceMs 8616 |

No main-thread long task during the whole sequence (the 128 to 256 bicubic is small).

### Padding 4 vs 2 (real built worker, slim x2, patchSize 64)
Cost follows the tile count; time per tile is the same for both paddings (1.26-1.32 s per tile at 180 px on SwiftShader).

| Input side | Tiles pad 4 | Tiles pad 2 | Ratio | Measured enhanceMs pad 4 / pad 2 |
|---|---|---|---|---|
| 116 | 4 | 4 | 1.00 | 6489, 5706 / 5669, 5641 |
| 120 | 4 | 4 | 1.00 | 6271, 5239 / 4899, 5386 |
| 180 | 16 | 9 | 1.78 | 19964, 20325 / 11710, 12118 (1.70x) |
| 256 / 512 | 25 / 81 | 25 / 81 | 1.00 | (computed) |
| 768 | 196 | 169 | 1.16 | (computed) |
| 1024 | 361 | 289 | 1.25 | (computed) |

Tile counts for the uncomputed rows come from UpscalerJS 1.0.0's own `getPatchesFromImage`
(`upscaler/dist/browser/esm/upscalerjs/src/shared/image-utils.js`) and match every measured progress-event count.
The last tile of a row has no trailing padding, so many sizes cost the same with either padding. Decision: **keep padding 4**
(cv-ml-engineer measured 18.3 vs 4.2 grey-level seams); it costs at most 1.25x at the 1024 px cap and nothing at 256/512.

### First run of a new tile shape (Kenji P4 review M1, fixed)
An input side < 64 px gives a `min(64, side)` tile, a shape that load-time warmup did not compile. The worker now warms
each new shape once with a dummy upscale **before** the enhance timer and reports it as `shapeWarmupMs` (added to the UI's
warmup time). Test mode x2 on sample 1 (small 64 x 42, tile 42 x 64), first run vs second run:
- a66ff96: enhanceMs **1751 vs 905** (the first includes the compile).
- with the fix (scratch build of this tree): enhanceMs **1213 vs 951**, shapeWarmupMs 1866 on the first run, 0 on the second;
  numTensors 24 throughout. The remaining 1.3x on the first run is not explained yet (to recheck on a real GPU).

## To do
- A real-GPU pass, recorded with GPU/browser/OS (all enhance times above are SwiftShader).
- After Tomás wires `BicubicClient` into `main.ts`: rerun the long-task check on the rebuilt `dist/`.
- Lighthouse on the deployed Space.
