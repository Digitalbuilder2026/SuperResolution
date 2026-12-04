# UpscalerJS patch sizes and padding
Source: https://upscalerjs.com/documentation/guides/browser/performance/patch-sizes
Retrieved: 2026-12-04
Applies to: upscaler 1.0.0

## Notes
- TF.js inference is synchronous and blocking, so a big image freezes the UI. Splitting into patches and upscaling each fixes responsiveness.
- Models do badly at patch edges, giving visible seams; UpscalerJS adds `padding` around each patch and slices it off when stitching.
- "A `padding` of `2` or greater is generally sufficient to avoid noticeable artifacting."
- `patchSize` without `padding` logs a warning; pass `padding: 0` explicitly to silence it.
- All patches are the same size even when the image does not divide evenly (patch 10 on a 12x12 image gives four 10x10 patches), because every new tensor shape needs another GPU warm-up.
- Source code check (1.0.0): `padding * 2 >= patchSize` throws; a model with a divisibility factor rounds `patchSize` up to a multiple and warns.

## What this means for SuperResolution
- Registry default: `padding: 2` with every `patchSize`. Keep `patchSize > 4`.
- Use one fixed `patchSize` per device class so shaders compile once; warm up with the same `{ patchSize, padding }`.
- Measured: 96x96 input, `patchSize: 64` -> 4 progress calls (0.25, 0.5, 0.75, 1) in headless Chromium (`../examples/upscalerjs-registry-and-upscale.md`).
