# Test-mode results, v0.1 (main at a66ff96)

Measured 2026-12-07 by cv-ml-engineer (Kenji). These are **our** in-browser results, not the course lab's OpenCV numbers.

## Setup
- **App:** the production build at `a66ff96`, served by `vite preview` on 127.0.0.1:4173. Test mode, quality "Fast" (`esrgan-slim`, upscaler 1.0.0, tfjs 4.11.0), weights self-hosted. The only host contacted was 127.0.0.1:4173.
- **Browser and GPU:** headless Chromium (Playwright), tfjs `webgl` backend on **SwiftShader** (`ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)`). SwiftShader is a software GPU. Real GPUs (especially 16-bit-float mobile GPUs) may give slightly different AI pixels, so the AI rows can change by device. The bicubic rows do not depend on the GPU.
- **Images:** `public/samples/chelsea-128.png` and `public/samples/coffee-128.png`, both 128 × 85 px, CC0 (see `docs/assets-sources.md`).
- **Protocol (lab page 6):** the app centre-crops the image so both sides divide by the scale. This gives a 128 × 84 px truth at ×2 and ×4. It shrinks the truth with a cv2-compatible `INTER_CUBIC` (64 × 42 at ×2, 32 × 21 at ×4) and enlarges that small image back with (a) `INTER_CUBIC` and (b) ESRGAN slim. Both methods start from the same small pixels.
- **PSNR convention:** the same as `cv2.PSNR`. R, G and B are scored together, MAX = 255, with no Y/luma conversion and no border crop.
- **SSIM convention:** the same as `skimage.metrics.structural_similarity(truth, test, channel_axis=2, data_range=255, gaussian_weights=True, sigma=1.5, use_sample_covariance=False)` on RGB, as the mean of the three channels. The skimage defaults give different numbers.

## Results

| Image | Scale | Method | PSNR (dB) | SSIM | MSE (RGB) |
|---|---|---|---|---|---|
| chelsea-128 | ×2 | Bicubic | 32.02 | 0.9152 | 40.84 |
| chelsea-128 | ×2 | ESRGAN slim | 31.42 | 0.9024 | 46.89 |
| coffee-128 | ×2 | Bicubic | 28.60 | 0.8932 | 89.76 |
| coffee-128 | ×2 | ESRGAN slim | 27.62 | 0.8598 | 112.55 |
| chelsea-128 | ×4 | Bicubic | 25.17 | 0.7130 | 197.60 |
| chelsea-128 | ×4 | ESRGAN slim | 24.10 | 0.6629 | 253.24 |
| coffee-128 | ×4 | Bicubic | 22.10 | 0.6838 | 401.14 |
| coffee-128 | ×4 | ESRGAN slim | 21.28 | 0.5973 | 483.92 |

The app's Test-mode table and CSV showed exactly these values. Two consecutive runs of each case gave identical metrics.

**Reading:** on both photos and at both scales, ESRGAN slim scores **below** bicubic. PSNR is 0.6 to 1.1 dB lower and SSIM is 0.013 to 0.087 lower. This is the expected GAN trade-off: the model draws sharper edges and texture, but they are further from the true pixels ("sharper is not closer"). The inputs are also very small (64 × 42 and 32 × 21 px), well below the 64 px honesty threshold. The model was not shown at a larger crop here because the samples are only 128 × 85 px. Do not generalise these numbers to larger photos or to `esrgan-medium`; neither was measured.

## Parity check: app vs cv2/skimage
The app's three canvases (truth crop, bicubic "Before", AI "After") were read back as PNG and re-scored in Python. Python rebuilt the crop and the bicubic baseline from the sample PNG on its own, with `cv2.resize(INTER_CUBIC)`. The venv had opencv-contrib 4.10.0, scikit-image 0.26.0 and numpy 2.5.5.

| Check | ×2 | ×4 |
|---|---|---|
| App truth crop vs Python crop, max \|pixel diff\| | 0 (both images) | 0 (both images) |
| App bicubic vs `cv2.resize` INTER_CUBIC, max \|pixel diff\| | 0 (both images) | 0 (both images) |
| Bicubic PSNR, app (2 dp) vs `cv2.PSNR` | 32.02 vs 32.0197; 28.60 vs 28.5998 | 25.17 vs 25.1729; 22.10 vs 22.0979 |
| Bicubic MSE, app CSV vs numpy | 40.842200 vs 40.8421999; 89.764602 vs 89.7646019 | 197.603082 vs 197.6030816; 401.136595 vs 401.1365947 |
| ESRGAN PSNR, app vs `cv2.PSNR` on the app's output | 31.42 vs 31.4199; 27.62 vs 27.6172 | 24.10 vs 24.0955; 21.28 vs 21.2831 |
| SSIM, app (4 dp) vs skimage (settings above) | equal to 4 dp in all 4 rows | equal to 4 dp in all 4 rows |

Every difference is rounding to the displayed precision, well inside the acceptance limits (0.02 dB PSNR, 0.001 SSIM).

## Timing (SwiftShader, not a benchmark)

| Case | Model load (UI, includes warm-up) | Enhance, 1st run | Enhance, repeat |
|---|---|---|---|
| ×2, chelsea (model not yet loaded) | 3.5 s | 2.1 s | 0.94 s |
| ×2, coffee (model cached) | 0 ms (cached) | 0.89 s | 0.90 s |
| ×4, chelsea (model not yet loaded) | 4.4 s | 1.9 s | 0.71 s |
| ×4, coffee (model cached) | 0 ms (cached) | 0.59 s | 0.65 s |

The first enhance after a model load is 2.2 to 2.7 times slower than a repeat. The warm-up compiles shaders for a 64 × 64 tile, but these Test-mode inputs (64 × 42 and 32 × 21) are smaller than one tile, so upscaler 1.0.0 uses a tile with a different shape. That new shape costs one more shader compile, and it lands inside "Enhance". Repeats at the same shape do not pay it. Uploads whose sides are both at least 64 px use only 64 × 64 tiles and are not affected. SwiftShader times are not real-device numbers: only the ratio between runs is informative.

## Not measured
- `esrgan-medium` (Balanced), ×3, real GPUs, Firefox/Safari, inputs larger than 128 px.
- Files used: the scripts and raw outputs are in the session scratchpad (`kenji-p4/`), not in the repo.
