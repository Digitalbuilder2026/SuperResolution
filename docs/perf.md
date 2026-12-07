# Performance notes

Owner: browser-performance-engineer (Priya). Budgets: `.claude/skills/performance-profiling/SKILL.md`.
Status: started in P1; real-GPU numbers and the P3 build run are still to come.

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

## To do (P3)
- Same table on the built app (`npm run build && npm run preview`).
- slim at 1024 px and medium at 768 px (the registry's `maxInputEdge`), padding 4 vs 2.
- Main-thread long tasks during enhance (budget: none > 200 ms), JS before first enhance (< 200 KB gz).
- A real-GPU pass, recorded with GPU/browser/OS.
