# UpscalerJS ESRGAN models (slim, medium, thick)
Source: https://upscalerjs.com/models/available/upscaling/esrgan-thick
Retrieved: 2026-12-04
Applies to: @upscalerjs/esrgan-slim|medium|thick 1.0.0, upscaler 1.0.0, @tensorflow/tfjs ~4.11.0
Also used: https://registry.npmjs.org/@upscalerjs/esrgan-slim , https://registry.npmjs.org/@upscalerjs/esrgan-medium , https://registry.npmjs.org/@upscalerjs/esrgan-thick (npm registry metadata), and file sizes measured in the repo's `node_modules` on 2026-12-04

## What the official page says (esrgan-thick)
- Page shows **Version 1.0.0**. It calls thick "the best ESRGAN upscaling models, at the cost of slower inference", "best suited to a Node.js environment with a GPU, although can be used in the browser with significant latency."
- Weights were trained with idealo's `image-super-resolution` Python repo and converted to TF.js.
- **Scales:** four models, imported by subpath: `@upscalerjs/esrgan-thick/2x`, `/3x`, `/4x`, `/8x` (root export also gives `models.x2` ... `models.x8`).
- **Training:** Div2K dataset, 500 epochs, architecture `rrdn` (C=4, D=3, G=32, G0=64, T=10), batch 12, lr 0.0004, HR patch 128 or 129 (divisible by scale).
- **Speed note:** speed is not measured for 8x; the page says "the 8x model does not work reliably in a browser."
- **Metrics:** the page has an interactive PSNR/SSIM and speed chart (Div2K, FFHQ, Flickr2K; 100 images randomly cropped to 240 px; speed averaged over 1024 runs on phones). The chart values did **not** render in the fetched text, so no numbers are quoted here (unverified).
- **Licence:** "MIT License (c) Kevin Scott"; "The original ESRGAN repository is licensed under an Apache License 2.0" (idealo/image-super-resolution).
- The page's paper section quotes the ESRGAN abstract (Wang et al., arXiv:1809.00219), see `sr-papers-esrgan-edsr.md`.

## Registry facts for all three (npm, checked 2026-12-04)
| Package | Pinned | Published | Licence | peer `@tensorflow/tfjs` | Unpacked (all scales) |
|---|---|---|---|---|---|
| esrgan-slim | 1.0.0 (= latest) | 2026-04-27 | MIT | `~4.11.0` | 4.8 MB |
| esrgan-medium | 1.0.0 (= latest) | 2026-04-27 | MIT | `~4.11.0` | 12.4 MB |
| esrgan-thick | 1.0.0 (= latest) | 2026-04-27 | MIT | `~4.11.0` | 119.8 MB |

## Weight download per scale (measured: `du -sb node_modules/@upscalerjs/<pkg>/models/xN`)
| Model | x2 | x3 | x4 | x8 | Files per scale |
|---|---|---|---|---|---|
| slim | 0.90 MB | 0.92 MB | 0.95 MB | 1.13 MB | 2 (model.json + 1 shard) |
| medium | 2.80 MB | 2.82 MB | 2.85 MB | 3.03 MB | 2 |
| thick | 29.2 MB | 29.2 MB | 29.2 MB | 29.6 MB | 8 to 9 |

(MB = 10^6 bytes.) Only the selected scale is downloaded at run time, not the whole package.

## Not verified here
- The slim and medium pages on upscalerjs.com were not fetched (fetch budget). Their sizes and licences above come from the npm registry and local files, not from those pages.
- No PSNR/SSIM numbers from upscalerjs.com are quoted (chart did not render).

## What this means for SuperResolution
- All three are MIT (wrapper) over Apache-2.0 upstream training code: permissive, OK without escalation. Credit idealo/image-super-resolution and the ESRGAN paper in the report and notices.
- Default to **slim or medium**; offer **thick** only with a size warning (about 29 MB per scale) and a latency warning, matching the vendor's own "significant latency" wording.
- Hide or warn on **8x**: the vendor says it is unreliable in the browser.
- These models were trained on Div2K with bicubic-style LR/HR pairs, so the lab's warning applies: on tiny text, logos or non-photo inputs they can be sharper but **further** from the truth. Keep the honesty warning and the bicubic baseline in Test mode.
