# Lab CV-20 super resolution: findings we may cite
Source: CourseLabs lab-cv-20 instructions, 2026-11-21 ("Computer Vision 20: Super Resolution", file `lab-cv-20-super-resolution-instructions.html`; text copy read from the team scratchpad)
Retrieved: 2026-12-04
Applies to: lab as published 2026-11-21; OpenCV `dnn_superres` with FSRCNN, ESPCN, LapSRN, EDSR (no version number given in the text)

## Important scope warning
The lab measures **OpenCV networks (FSRCNN, ESPCN, LapSRN, EDSR)**. Our app runs **ESRGAN via UpscalerJS 1.0.0 and TensorFlow.js 4.11.0**. The lab's numbers are not ESRGAN numbers. In any SuperResolution doc, label them "lab results (OpenCV, EDSR)" and keep them in a separate table from our own measurements. Our own numbers must come from `docs/report/results.md` or `docs/perf.md`, produced by other experts.

## Method conventions in the lab
- Degradation for the main benchmark: the 384 by 384 wasp crop is shrunk with **bicubic** (`cv2.INTER_CUBIC`) by 2, 3 or 4, "the way the models' training pictures were made". 384 divides by 2, 3 and 4, so outputs match the truth size exactly.
- The logo experiment instead shrinks with `cv2.INTER_AREA` (block averaging), which the networks were not trained on.
- Metric: `cv2.PSNR(result, truth)`, checked by hand as `10 * log10(255² / MSE)` with MSE over the whole array. That is all colour channels, no border crop, peak value 255. This is the convention Option A adopts for Test mode. It differs from the Y-channel, border-cropped convention common in SR papers, so the report must state which one it uses.
- Timing discipline: load the model **outside** the timed region; time only the upsample call. The course's original timing (cell 7a) included loading.

## Published numbers (machine the lab was tested on)

### Logo, 64 by 64 to 256 by 256 (x4, `INTER_AREA` shrink), PSNR
Bicubic 24.84 dB; FSRCNN 24.84 dB; ESPCN 24.17 dB; LapSRN 24.95 dB; EDSR 27.72 dB.
Lesson: sharper-looking networks were not closer; only EDSR beat bicubic, ESPCN lost to it.

### Wasp crop benchmark, PSNR in dB (bicubic shrink)
| Scale | Bicubic | FSRCNN | ESPCN | LapSRN | EDSR |
|---|---|---|---|---|---|
| x2 | 27.26 | 27.79 | 27.98 | 27.53 | 29.09 |
| x3 | 23.42 | 23.97 | 24.18 | none | 25.41 |
| x4 | 22.59 | 23.13 | 23.27 | 23.10 | 23.77 |

The lab states EDSR's lead over bicubic is 1.8 dB at x2, 2.0 dB at x3 and 1.2 dB at x4. PSNR is machine-independent; timings are not.

### Timings (lab's test machine)
- x4 on the 64 by 64 logo, upsample only (cell 7b): about 1 ms to 2 ms for FSRCNN and ESPCN, 32 ms LapSRN, about 370 ms EDSR (369 ms stated on page 5). Loading EDSR's 38.6 MB file: 115 ms extra.
- Course timing including load (cell 7a): bicubic 0.2 ms, FSRCNN 4 ms, ESPCN 2 ms, LapSRN 47 ms, EDSR 517 ms.
- Wasp benchmark: EDSR 5.3 s at x2, 1.3 s at x3, 0.66 s at x4; ESPCN 5 ms, 3 ms, 2 ms. x2 is slowest because the input is largest (192 by 192 against 96 by 96 at x4).
- Model file sizes (x4): FSRCNN 0.04 MB, ESPCN 0.10 MB, LapSRN 2.71 MB, EDSR 38.57 MB.

### Restore vs invent: the word RESOLUTION, x4, PSNR
| Letter height | Bicubic | EDSR |
|---|---|---|
| 5 px | 16.81 dB | 16.74 dB |
| 4 px | 16.08 dB | 14.40 dB |
| 3 px | 14.36 dB | 14.69 dB |

At 4 px EDSR is 1.7 dB further from the truth than bicubic ("about one and a half times the error") yet looks better; several letters it draws are not the letters of RESOLUTION.

### Extra (Kestrel tail mark)
- "Enhance and read" (EDSR then a CRNN reader) got the whole mark right 23 times in 120 at 6 px and never below that. At 6 px, bicubic 17.26 dB vs EDSR 17.27 dB.
- The evidence-fitting method over 1,200 crops per height: truth among the fits 100% at 6 px and 4 px, 99.8% at 3 px, 99.6% at 2 px.
- The lab's standard for an honest client note: say what the image can support and at what size in pixels; say enhancement "adds no information" and below a few pixels "draws letters that were never there"; hand over no enhanced image as if it were evidence.

## What this means for SuperResolution
- The honesty warning and help text should carry the lab's core message in plain words: enhancement makes an image look sharper; it does not add information; on tiny text, numbers or faces it can draw details that were never there.
- Option A Test mode should use the lab's convention (`cv2.PSNR`: all channels, MAX 255, no crop) so a reader can reproduce our numbers with one OpenCV call. The report states this convention next to every PSNR table.
- Report load time and enhance time separately, as the lab does. A first run includes model download; say so.
- When we cite these numbers, cite "CourseLabs lab-cv-20 instructions, 2026-11-21" and name the model (EDSR, FSRCNN, ...), never "our model".
