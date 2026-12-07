---
name: image-quality-metrics
description: "Computing and interpreting PSNR and SSIM for super-resolution results, and the degrade-then-restore evaluation protocol. Use when adding the metrics panel, writing metric tests, or filling the results table in the lab report."
---
# Image quality metrics (PSNR, SSIM)

## Protocol (needs a ground truth)
1. Take a sharp HR image `H` (dimensions divisible by scale s).
2. Degrade: bicubic-downscale by s → `L` (OpenCV `INTER_CUBIC`, as the lab does; or blur for deblur mode). Use our TS port of `INTER_CUBIC`, not canvas `drawImage` smoothing, which is not guaranteed to be bicubic.
3. Restore `L` with (a) bicubic upscale, (b) each model → `R`.
4. Compare `R` to `H`. Real user uploads have no ground truth → show metrics only in "Test mode".

## PSNR
**Convention (decision Option A, matches the course lab's `cv2.PSNR`):** all **R, G, B channels together**, MAX = 255, **no Y/luma conversion, no border crop**, alpha ignored.
`MSE = mean((H - R)^2)` over every R, G, B value; `PSNR = 10·log10(255² / MSE)`. Higher is better; +3 dB ≈ half the squared error.
Identical images: `cv2.PSNR` returns **361.20 dB** (not ∞). `metrics.ts` returns `{ psnr, mse }` matching cv2; when `mse === 0` the UI shows **"identical (no error)"** instead of a dB number (user decision 2026-12-04); reports and CSVs keep the cv2 value 361.20 for parity. State the convention in the report.
Parity: our PSNR must match `cv2.PSNR` within **0.02 dB** (the lab checkpoint tolerance).

## SSIM
Gaussian window 11×11, σ = 1.5, `C1 = (0.01·255)²`, `C2 = (0.03·255)²`, mean over the map. Range −1..1, 1 = identical. Compute on RGB, matching scikit-image `structural_similarity(..., gaussian_weights=True, sigma=1.5, use_sample_covariance=False, data_range=255, channel_axis=2)`; skimage's defaults give a different value, so always name these settings.

## Implementation notes
- Implement in TS over `ImageData` (or in tfjs with `tf.tidy`); keep it in a pure function `metrics.ts` with unit tests: identical images ⇒ `mse` = 0, PSNR = 361.20 (cv2 value), SSIM = 1; known fixture ⇒ PSNR equal to `cv2.PSNR` and SSIM equal to skimage (settings above) within the acceptance limits 0.02 dB (PSNR) and 0.001 (SSIM); tests also keep a 1e-6 drift guard. Reference values: `knowledge/cv-ml-engineer/examples/psnr-ssim-typescript-matches-cv2.md`.
- Sizes must match exactly; crop the larger image if needed.
- Expect: ESRGAN beats bicubic visually but may lose a little PSNR — report it, don't hide it.
