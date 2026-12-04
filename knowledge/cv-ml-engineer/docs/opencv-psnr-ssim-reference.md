# OpenCV PSNR and SSIM reference implementations
Source: https://docs.opencv.org/4.10.0/dd/d3d/tutorial_gpu_basics_similarity.html
Retrieved: 2026-12-04
Applies to: OpenCV 4.10.0 (venv has opencv-contrib 4.10.0)

## PSNR (tutorial `getPSNR`)
- `absdiff`, convert to `CV_32F`, square, `sum` per channel, then **add the channels together**: `sse = s[0] + s[1] + s[2]`.
- `mse = sse / (channels * total_pixels)`; `psnr = 10 * log10(255*255 / mse)`.
- The tutorial says similar images score "between 30 and 50 (higher is better)".
- The tutorial version returns 0 when `sse <= 1e-10`. **`cv2.PSNR` does not:** measured in our venv, `cv2.PSNR(a, a)` returns 361.20 dB (= 20*log10(255 / DBL_EPSILON)), see `../examples/psnr-ssim-typescript-matches-cv2.md`. This is an observed behaviour, not a quote from the docs page.

## SSIM (tutorial `getMSSIM`)
- Constants `C1 = 6.5025`, `C2 = 58.5225` (that is (0.01*255)^2 and (0.03*255)^2).
- Means and (co)variances via `GaussianBlur(..., Size(11, 11), 1.5)`.
- `ssim_map = ((2*mu1*mu2 + C1) * (2*sigma12 + C2)) / ((mu1^2 + mu2^2 + C1) * (sigma1^2 + sigma2^2 + C2))`.
- Returns `mean(ssim_map)` **per channel** (a Scalar, one value per channel); there is no built-in `cv2.SSIM` in the core module.

## What this means for SuperResolution
- Our TS `psnr()` mirrors `cv2.PSNR` (all channels, R = 255, DBL_EPSILON). The UI should show "identical" when `mse === 0` rather than "361 dB".
- For SSIM we match scikit-image (one call, documented options) rather than the tutorial code; the tutorial's border handling (GaussianBlur default border) and lack of edge crop differ from skimage, so the two give slightly different numbers. Always state which SSIM you report.
