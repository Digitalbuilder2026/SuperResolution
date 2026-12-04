---
name: image-quality-metrics
description: "Computing and interpreting PSNR and SSIM for super-resolution results, and the degrade-then-restore evaluation protocol. Use when adding the metrics panel, writing metric tests, or filling the results table in the lab report."
---
# Image quality metrics (PSNR, SSIM)

## Protocol (needs a ground truth)
1. Take a sharp HR image `H` (dimensions divisible by scale s).
2. Degrade: bicubic-downscale by s → `L` (or blur for deblur mode).
3. Restore `L` with (a) bicubic upscale, (b) each model → `R`.
4. Compare `R` to `H`. Real user uploads have no ground truth → show metrics only in "Test mode".

## PSNR
`MSE = mean((H - R)^2)` over pixels; `PSNR = 10·log10(MAX² / MSE)`, MAX = 255. Higher is better; ∞ if identical.
Convention: compute on the **Y (luma) channel**, crop `s` pixels from each border. State the convention in the report.

## SSIM
Gaussian window 11×11, σ = 1.5, `C1 = (0.01·255)²`, `C2 = (0.03·255)²`, mean over the map. Range −1..1, 1 = identical. Compute on Y.

## Implementation notes
- Implement in TS over `ImageData` (or in tfjs with `tf.tidy`); keep it in a pure function `metrics.ts` with unit tests: identical images ⇒ PSNR = ∞, SSIM = 1; known noisy fixture ⇒ value within ±0.01 of a reference from Python `skimage.metrics`.
- Sizes must match exactly; crop the larger image if needed.
- Expect: ESRGAN beats bicubic visually but may lose a little PSNR — report it, don't hide it.
