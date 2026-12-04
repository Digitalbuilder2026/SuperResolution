# Course lab evaluation protocol (bicubic baseline, PSNR, timing, honesty)
Source: CourseLabs lab-cv-20 instructions, 2026-11-21 (local copy: lab-instructions.txt, pages 2-7)
Retrieved: 2026-12-04
Applies to: lab "Computer Vision 20: Super Resolution" as published 2026-11-21; OpenCV dnn_superres (FSRCNN, ESPCN, LapSRN, EDSR)

## What the lab does
- **Degradation (benchmark, page 6, cell 8b):** the truth is shrunk with `cv2.resize(truth, (w//s, h//s), interpolation=cv2.INTER_CUBIC)`, "the way the models' training pictures were made". The truth crop is 384x384 so x2, x3 and x4 all divide exactly and every result is compared pixel for pixel.
- Page 2 (logo demo) shrinks with `INTER_AREA` instead. The lab shows this mismatch hurts the small networks (ESPCN scored *below* bicubic on the logo). For our "Test mode" use the page-6 INTER_CUBIC degradation.
- **Baseline:** enlarge back with `cv2.INTER_CUBIC` (4x4 neighbourhood). The lab calls bicubic "fast, predictable and honest": it never makes an edge sharper than the small picture supports.
- **Metric:** `cv2.PSNR(result, truth)`, checked against `10*log10(255**2 / mse)` where `mse = np.mean((result.astype(np.float64) - truth) ** 2)`. So: **all colour channels together, MAX 255, no Y (luma) conversion, no border crop.** "Every 3 dB more means about half the squared error."
- **Timing (pages 3 and 5):** the course's first timing re-read the model on every call, so it measured load + upsample. The lab splits them: read/set the model outside the timer, time `upsample` alone. Example from the lab's test machine: EDSR load 115 ms, upsample about 369 ms. "a clock started and stopped around exactly the work you mean."
- **Reference numbers (wasp crop, PSNR dB):** Bicubic 27.26 / 23.42 / 22.59 at x2 / x3 / x4; EDSR 29.09 / 25.41 / 23.77. Every network beat bicubic on a photo shrunk the way they were trained; EDSR's lead was largest at x3 (2.0 dB) and smallest at x4 (1.2 dB).
- **Where networks invent (page 7):** text "RESOLUTION" shrunk to 4-px-tall letters: bicubic 16.08 dB, EDSR 14.40 dB. EDSR drew crisp letters, several of them wrong. No ground truth (the kitten, cell 7c) means no way to tell real detail from invented detail.

## What this means for SuperResolution
- Test mode must use the lab convention (RGB, MAX 255, no Y, no crop), not the `image-quality-metrics` skill's "Y channel + border crop". The skill needs updating (owner: orchestrator / skill maintainer); until then state the convention next to every number.
- Degrade with a cv2-compatible INTER_CUBIC in the browser, not canvas `drawImage` smoothing (its kernel is not specified to be INTER_CUBIC). See `../examples/bicubic-degrade-restore-baseline.md`.
- Report two times per run: model load (`await upscaler.ready`) and enhance (`upscale()` only). The first enhance also pays shader compilation; say whether a warmup ran.
- Show an honesty warning for tiny inputs and text/faces/plates: the result is a plausible guess, not recovered evidence. The lab gives no pixel threshold that is "safe"; letters 6 px tall were still misread, so any threshold we choose is our own policy and must be labelled as such.
- ESRGAN may lose PSNR to bicubic on logos/text while looking sharper; report it, as the lab does.
