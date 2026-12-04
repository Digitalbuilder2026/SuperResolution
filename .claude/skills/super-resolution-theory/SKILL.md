---
name: super-resolution-theory
description: "Theory of single-image super-resolution and deblurring (bicubic baseline, SRCNN/ESPCN, ESRGAN, MAXIM), and how to choose a model for pixelated vs blurry input. Use when picking, explaining or comparing enhancement models, or when writing the method section of the lab report."
---
# Super-resolution & deblurring theory

## Two different problems
- **Super-resolution (SR):** low-resolution / pixelated input → output N× larger. Model learns to invent plausible high-frequency detail.
- **Deblurring:** full-size but soft input → same-size sharper output. Needs a restoration model, not an upscaler.
- The app exposes both as modes: **"Pixelated / low-res"** → ESRGAN; **"Blurry"** → MAXIM deblurring (optionally followed by ESRGAN).

## Model families (oldest → newest)
| Method | Idea | Role in this project |
|---|---|---|
| Nearest / bicubic | Interpolation, no learning | Baseline every result is compared to |
| SRCNN (2014), ESPCN (2016) | Small CNNs, pixel-shuffle upsampling | Mention in report as classical CNN SR |
| ESRGAN (2018) | RRDB generator + GAN + perceptual loss | Main model (`@upscalerjs/esrgan-*`) |
| MAXIM (2022) | Multi-axis MLP U-Net for restoration | Deblur mode (`@upscalerjs/maxim-deblurring`) |

## Choosing a model
- Photos, small upload, phone users → `esrgan-slim` (≈0.9 MB per scale).
- Balanced default on desktop → `esrgan-medium` (≈2.8 MB).
- Best quality, desktop GPU → `esrgan-thick` (≈28 MB).
- Blurry photo → `maxim-deblurring` (≈112 MB, desktop only, show a warning).
- Pixel art / sprites → GAN models smear hard edges; use nearest-neighbour ×N instead, and say so in the UI.

## Known trade-offs to state honestly
- GAN models raise perceptual quality but can *lower* PSNR vs bicubic; report both PSNR/SSIM and visual comparison.
- SR invents detail: never present output as forensic "recovered truth" (faces, licence plates, text).
- Training distribution matters: models trained on bicubic downsampling generalise poorly to JPEG artefacts and real camera blur.
