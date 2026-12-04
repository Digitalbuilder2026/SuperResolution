# UpscalerJS patch sizes and padding
Source: https://upscalerjs.com/documentation/guides/browser/performance/patch-sizes
Retrieved: 2026-12-04
Applies to: UpscalerJS documentation site as retrieved (current docs; the project pins upscaler 1.0.0, and the page shows no version)

## Notes
- Motivation: the page says TF.js inference requests are "synchronous and blocking", which hurts UI responsiveness on big images or old hardware. Fix: split the image into **patches** and upscale each one separately.
- Models tend to produce artefacts at patch **edges**, so add **padding** to each patch. UpscalerJS slices the extra padding off when it stitches the result.
- Usage: `upscaler.upscale(image, { patchSize: 32, padding: 2 })`.
- "A `padding` of `2` or greater is generally sufficient to avoid noticeable artifacting."
- If you pass `patchSize` without `padding`, UpscalerJS logs a warning. Pass `padding: 0` explicitly to silence it.
- All patches are made the **same size**, even if the image does not divide evenly. The page's example: patchSize 10 on a 12x12 image gives 4 patches of 10x10. The reason is that every new tensor size needs another GPU "warm up", so consistent sizes are faster than novel ones, even smaller ones.
- The page links to further guides on progress and warmup. I did not fetch those.

## What this means for SuperResolution
- Always pass `patchSize` **with** `padding` (default `padding: 2`, never omitted). Tests can assert that no padding warning is logged.
- Keep `patchSize` **fixed per model and device class** (for example 64 desktop, 32 low-memory), not derived from image size, so shaders compiled at warmup are reused. The first-step lever on GPU memory errors is still 64 to 32 (see the `performance-profiling` skill).
- Patching is also what gives us progress events and abort points between patches.
- My measurement (`../examples/load-vs-enhance-timing/README.md`, software GL in headless Chromium): `upscaler.warmup([{ patchSize: 64, padding: 2 }])` did **not** make the first 64x64 enhance as fast as later ones. One dummy `upscale()` with the same shape and options did. Recheck on a real GPU before writing this into `src/enhance/`.
