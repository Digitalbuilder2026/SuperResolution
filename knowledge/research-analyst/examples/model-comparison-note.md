# Example: model comparison note in house format

This is the shape a `docs/research/<topic>.md` note should take. Every row cites a source; anything not checked is marked.

---

# Which enhancement model should the app offer? (Option A)
Checked: 2026-12-04. Pinned stack: upscaler 1.0.0, @tensorflow/tfjs 4.11.0.

## Question
Which models should the browser app expose, and with which warnings, now that Option A keeps UpscalerJS and adds a bicubic baseline and PSNR Test mode?

## Options
| Option | Task | Download per model | Licence (wrapper / upstream) | Browser note from vendor | Source |
|---|---|---|---|---|---|
| Bicubic (canvas) | x2/x3/x4 baseline | 0 | n/a | instant | lab instructions |
| esrgan-slim 1.0.0 | SR x2/x3/x4/x8 | 0.90 to 1.13 MB | MIT / Apache-2.0 | page not fetched (unverified) | npm registry, local `du` |
| esrgan-medium 1.0.0 | SR x2/x3/x4/x8 | 2.80 to 3.03 MB | MIT / Apache-2.0 | page not fetched (unverified) | npm registry, local `du` |
| esrgan-thick 1.0.0 | SR x2/x3/x4/x8 | 29.2 to 29.6 MB | MIT / Apache-2.0 | "significant latency" in browser; 8x "does not work reliably" | upscalerjs.com esrgan-thick page |
| maxim-deblurring 0.1.0 | deblur, same size | 116.6 MB (22 shards) | MIT / Apache-2.0 | input padded to multiple of 64; GoPro motion blur | upscalerjs.com maxim page |
| FSRCNN/ESPCN/EDSR to TF.js | SR (lab models) | 0.04 / 0.10 / 38.5 MB | ESPCN Apache-2.0; others unchecked | not available in TF.js today | opencv_contrib README |

## Quality evidence
- ESRGAN is trained for perceived realism; its abstract describes "hallucinated details". Expect small or negative PSNR gains over bicubic on some images (arXiv:1809.00219).
- In the lab, EDSR scored 1.7 dB below bicubic on 4 px letters and drew wrong letters; 6 px tail marks were misread (CourseLabs lab-cv-20, 2026-11-21).
- Our own reference run: ESPCN beats bicubic by 1.2 to 1.4 dB on a public-domain photo (see `examples/bicubic-vs-espcn-psnr.md`). No ESRGAN PSNR has been measured yet (open item).

## Recommendation
1. Default: **esrgan-medium x2/x4** on desktop, **esrgan-slim** on mobile or when the user picks "fast".
2. **esrgan-thick**: opt-in, show "about 29 MB download, slow in the browser" first. Hide **8x** for all models, or label it experimental.
3. **maxim-deblurring**: Blurry mode only, desktop only, opt-in with "about 117 MB" shown; patch sizes in multiples of 64.
4. Always show **bicubic** beside the AI result in Test mode, with PSNR by the lab convention (all channels, MAX 255) and load time apart from enhance time.
5. Keep the honesty warning on small inputs and text. Defer TF.js conversion of lab models (user decision).

## Licences
All proposed items are permissive. No escalation needed. Credit idealo/image-super-resolution, google-research/maxim, ESRGAN and MAXIM papers.

## Open items
- Measure ESRGAN slim/medium PSNR vs bicubic with the lab convention (owner: cv-ml-engineer).
- Fetch the slim and medium vendor pages to confirm browser guidance.

---

## Checked against
- `docs/upscalerjs-esrgan-models.md`
- `docs/upscalerjs-maxim-deblurring.md`
- `docs/opencv-dnn-superres.md`
- `docs/sr-papers-esrgan-edsr.md`
- `docs/npm-registry-pinned-stack.md`
- `docs/course-lab-cv20-super-resolution.md`
- `examples/bicubic-vs-espcn-psnr.md` (for the ESPCN numbers)
