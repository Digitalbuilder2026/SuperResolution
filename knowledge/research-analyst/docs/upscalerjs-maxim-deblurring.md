# UpscalerJS MAXIM deblurring model
Source: https://upscalerjs.com/models/available/deblurring/maxim-deblurring
Retrieved: 2026-12-04
Applies to: @upscalerjs/maxim-deblurring 0.1.0, upscaler 1.0.0, @tensorflow/tfjs ~4.11.0
Also used: https://registry.npmjs.org/@upscalerjs/maxim-deblurring (registry metadata) and file sizes measured in the repo's `node_modules` on 2026-12-04

## Key facts from the official page
- Page shows **Version 0.1.0**, "Last Updated about 3 years ago". It is a deblurring model: output is the **same size** as the input (not an upscaler).
- Weights converted from the original Google Research MAXIM repo (conversion notes in `github.com/upscalerjs/maxim`).
- Paper: "MAXIM: Multi-Axis MLP for Image Processing" (arXiv:2201.02973), CVPR 2022. A multi-axis gated MLP in a U-Net-shaped hierarchy.
- Usage: `import model from '@upscalerjs/maxim-deblurring'` then `new Upscaler({ model })`. One model, no scale subpaths.
- **Model details:** "This model is unquantized and has a dynamic input size. Image sizes must be a multiple of 64. UpscalerJS will automatically take care of padding and trimming images." A `patchSize` that is not a multiple of 64 triggers a warning and is rounded **up** to the next multiple of 64.
- Two faster fixed-size variants (`/64` uint8, `/256` float16) are described as "considerably faster but exhibit inferior inference capabilities", and are only available by cloning the repo and `dvc pull`. Not usable from npm.
- **Dataset:** all weights trained on the GoPro (motion blur) dataset.
- **Licence:** MIT (c) Kevin Scott; "The original MAXIM repository is licensed under an Apache License 2.0".

## Registry and size (checked 2026-12-04)
- 0.1.0 is the only version (= latest), published 2023-12-01, MIT, peer `@tensorflow/tfjs ~4.11.0`, not deprecated.
- Weights: `node_modules/@upscalerjs/maxim-deblurring/models` = 116,574,517 bytes (116.6 MB = 111.2 MiB), 23 files (model.json + 22 shards). The house skill note "about 112 MB" is the MiB figure.

## What this means for SuperResolution
- Licence is permissive (MIT over Apache-2.0); credit MAXIM (Tu et al. 2022) and google-research/maxim.
- About **117 MB** download: desktop-only, opt-in, with the size shown before loading.
- Use `patchSize` values that are multiples of 64 (64, 128, 256) to avoid warnings and silent rounding.
- Trained on GoPro **motion** blur: results on defocus blur, heavy JPEG or pixelation are not what it learned. The "Blurry" mode copy should say so, and it is not a substitute for super-resolution on small inputs.
- 0.1.0 with no update in 3 years: treat as experimental; no newer version to track.
