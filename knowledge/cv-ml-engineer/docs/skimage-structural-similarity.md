# scikit-image structural_similarity and peak_signal_noise_ratio
Source: https://scikit-image.org/docs/stable/api/skimage.metrics.html
Retrieved: 2026-12-04
Applies to: scikit-image 0.26.0 (page title "skimage 0.26.0 documentation"; same as the venv)

## peak_signal_noise_ratio(image_true, image_test, *, data_range=None)
- `data_range` defaults to an estimate from the dtype; pass 255 for 8-bit images.

## structural_similarity(im1, im2, *, win_size=None, gradient=False, data_range=None, channel_axis=None, gaussian_weights=False, full=False, **kwargs)
- `channel_axis=None` means grayscale; for colour pass the channel axis (2 for HxWxC). The result is the mean over channels.
- `data_range`: "it is recommended to always pass this scalar value explicitly"; it is required for float input.
- Other parameters: `use_sample_covariance` (N-1 vs N), `K1`, `K2`, `sigma` (Gaussian std when `gaussian_weights=True`).
- Note from the docs: "To match the implementation of Wang et al. [1], set `gaussian_weights` to True, `sigma` to 1.5, `use_sample_covariance` to False, and specify the `data_range` argument."
- The docs warn that YCbCr channels have different ranges, so one channel-averaged call is wrong for YCbCr data.

## Details read from the installed 0.26.0 source (not the web page)
- Defaults: `K1=0.01`, `K2=0.03`, `sigma=1.5`, `use_sample_covariance=True`, uniform 7x7 window when `gaussian_weights=False`.
- With `gaussian_weights=True`: `truncate=3.5`, radius `int(3.5*1.5+0.5)=5` (11 taps), boundary `mode='reflect'`.
- The SSIM map is cropped by `(win_size-1)//2` pixels on each side before the mean.

## What this means for SuperResolution
- Our reference SSIM is `structural_similarity(truth, test, channel_axis=2, data_range=255, gaussian_weights=True, sigma=1.5, use_sample_covariance=False)` on RGB. The TS port matches it to 3e-16 (see `../examples/psnr-ssim-typescript-matches-cv2.md`).
- The default call (uniform 7x7, sample covariance) gives a different number (0.5961 vs 0.5703 on our test pair). Never mix the two in one table.
- SSIM needs images larger than 11x11; guard tiny inputs.
