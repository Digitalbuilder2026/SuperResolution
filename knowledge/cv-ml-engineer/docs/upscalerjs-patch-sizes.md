# UpscalerJS patch sizes and padding
Source: https://upscalerjs.com/documentation/guides/browser/performance/patch-sizes
Also source (tiling math): `node_modules/upscaler/dist/browser/esm/upscalerjs/src/shared/image-utils.js`, functions `get1DPatch` and `getPatchesFromImage` (upscaler 1.0.0, read 2026-12-07)
Retrieved: 2026-12-04 (docs page); updated 2026-12-07 (source reading + measurements)
Applies to: upscaler 1.0.0

## Notes (docs page)
- TF.js inference is synchronous and blocking, so a big image freezes the UI. Splitting into patches and upscaling each fixes responsiveness.
- Models do badly at patch edges, giving visible seams; padding gives each patch context that is sliced off when stitching.
- The docs say: "A `padding` of `2` or greater is generally sufficient to avoid noticeable artifacting." **Our measurement disagrees for ESRGAN slim** (see below): padding 2 still left seams up to 18.3 grey levels.
- `patchSize` without `padding` logs a warning; pass `padding: 0` explicitly to silence it.
- All patches are the same size even when the image does not divide evenly (patch 10 on a 12x12 image gives four 10x10 patches), because every new tensor shape needs another GPU warm-up.
- Source code check (1.0.0): `padding * 2 >= patchSize` throws; a model with a divisibility factor rounds `patchSize` up to a multiple and warns.

## How tiling really works in 1.0.0 (from the source, not the docs page)
- **Padding lies INSIDE `patchSize`, not around it.** Every tile tensor is `patchSize x patchSize` (or the image side, if smaller). `get1DPatch` uses pre-padding 0 for the first tile and `padding` for later ones, and post-padding `padding` except on the last tile, so the step is `patchSize - padding` for the first tile and `patchSize - 2*padding` after that (`increment = patchSize - prePadding - postPadding`).
- When the image side equals `patchSize`, padding is 0 and there is one tile. So a warm-up on a `patchSize x patchSize` dummy compiles exactly the tile shape real images use.
- Sides smaller than `patchSize` use one tile of the image's own size (`Math.min(patchSize, side)`), which is a new shape and costs one extra shader compile.
- Tile counts from `getPatchesFromImage` (square images, patchSize 64):

| Image side | padding 2 | padding 4 |
|---|---|---|
| 96 px | 2x2 = 4 | 2x2 = 4 |
| 128 px | 3x3 = 9 | 3x3 = 9 |
| 256 px | — | 5x5 = 25 |
| 1024 px | — | 19x19 = 361 |

- Cost of padding for large images is the tile count, about `(patchSize / (patchSize - 2*padding))^2`: padding 2 -> (64/60)^2 = 1.14x, padding 4 -> (64/56)^2 = 1.31x, padding 8 -> (64/48)^2 = 1.78x. (An earlier version of this note and of `registry.ts` said "(72/64)^2 tile area": wrong, corrected 2026-12-07.)

## Measured seams (2026-12-04, our measurement)
Method: tfjs 4.11.0 `cpu` backend in Node 22, upscaler 1.0.0 UMD build, `@upscalerjs/esrgan-slim` x2 with weights served from local `node_modules` by a local HTTP server (explicit `path`). Input 96x96 deterministic textured RGB (sines, ramps, XOR pattern). Same image upscaled once without `patchSize` (reference) and once per `{ patchSize, padding }` with `output: 'tensor'`; compared with PSNR (MAX 255, all channels) and max |diff| on the float output.

| patchSize / padding | PSNR vs untiled | max \|diff\| (grey levels) |
|---|---|---|
| 64 / 0 | 38.48 dB | not measured |
| 64 / 2 | 53.31 dB | 18.30 |
| 64 / 4 | 63.91 dB | 4.20 |
| 64 / 8 | 107.69 dB | not measured |
| 32 / 2 | 46.59 dB | not measured |
| 32 / 4 | 56.51 dB | not measured |

- Caveats: one model (slim x2), one synthetic image, cpu backend (WebGL float16 on phones may differ). esrgan-medium was not measured (a 64 px input is a single tile; the 96 px run failed to fetch weights). Timings from this harness are not benchmarks.
- Harness pitfall: passing `input.clone()` to `upscale()` and not disposing it leaks one tensor per call; the caller owns input tensors. An earlier "dispose leak" report was this harness artefact (retracted 2026-12-07).

## What this means for SuperResolution
- Registry (`src/enhance/registry.ts`, approved by project-lead): `patchSize: 64`, **`padding: 4`** for every model. Keep `patchSize > 2*padding`.
- Use one fixed `patchSize` per device class so shaders compile once; warm up with a `patchSize x patchSize` dummy and the same `{ patchSize, padding }`.
- Progress: a 96x96 input gives 4 progress calls (0.25, 0.5, 0.75, 1) in headless Chromium (`../examples/upscalerjs-registry-and-upscale.md`); a 128 px sample gives 9.
