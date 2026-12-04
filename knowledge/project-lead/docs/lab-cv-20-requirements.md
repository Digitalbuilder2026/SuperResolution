# Lab requirements: CourseLabs "Computer Vision 20: Super Resolution"
Source: CourseLabs lab-cv-20 instructions, 2026-11-21 (text extract provided by the orchestrator; summarised, not copied)
Retrieved: 2026-12-04
Applies to: the lab as published 2026-11-21; OpenCV `dnn_superres` with FSRCNN, ESPCN, LapSRN, EDSR (OpenCV version not stated in the text)

## Lessons (what the lab teaches, in order)
| # | Page | Lesson |
|---|---|---|
| L1 | 2 | Shrinking ×4 keeps 1 pixel in 16. **Bicubic** (cv2.INTER_CUBIC, 4×4 neighbours) is the honest baseline: it only blends what is there. Networks predict what was "probably" there. |
| L2 | 3 | FSRCNN, ESPCN (2016), LapSRN, EDSR (2017) differ mainly in *when* they enlarge; that decides speed. Model sizes: FSRCNN x4 0.04 MB, ESPCN 0.10 MB, LapSRN 2.71 MB, EDSR 38.57 MB. |
| L3 | 4 | **Sharper is not closer.** Judge by PSNR against the truth, not by eye. PSNR via cv2.PSNR, MAX 255; every +3 dB ≈ half the squared error. On the INTER_AREA-shrunk logo only EDSR beat bicubic; ESPCN lost. |
| L4 | 5 | Time **model load and upsample separately** (EDSR: 115 ms load, 369 ms upsample on the test machine). Without ground truth (the kitten), sharp detail cannot be verified. |
| L5 | 6 | Exercise: benchmark bicubic + every model at ×2, ×3, ×4 on a 384×384 crop shrunk with INTER_CUBIC. Every network beats bicubic there; EDSR leads by 1.8 / 2.0 / 1.2 dB at ×2/×3/×4, at thousands of times the time. |
| L6 | 7 | **Restoring vs inventing**: at 4-pixel letters EDSR scores 1.7 dB *worse* than bicubic while looking better; it draws letters that were not there. |
| L7 | 8–10 | Extra (Kestrel): "enhance and read" fails below 6 px; the honest method keeps every letter the evidence cannot rule out (margin k·noise², k = 25) and returns read / shortlist (2–20) / unreadable (>20). |
| L8 | 10 | Write a client note: what the photo supports, at what letter height in pixels; enhancement adds no information; no enhanced image handed over as evidence. |

## Deliverables and checks
- `out/sr-benchmark.csv`: 14 rows (bicubic + models at ×2, ×3, ×4); checkpoint recomputes each PSNR within 0.02 dB and names a table made with INTER_AREA.
- `out/tail-report.csv`, `out/tail-summary.json`: letter sets, verdicts and enhanced reads for 24 crops.
- `out/client-note.md`: own words, ≥ 60 words, letter heights in pixels.
- Sign-off block (screenshot) from `signoff.sh`, with name and verification code; client note handed in as file or screenshot.

## What this means for SuperResolution
- Our web app is an *extension* of the lab, not the lab hand-in: the checkpoint only runs inside CourseLabs. Our traceability must map lessons L1–L8 to app features, tests and report sections (see `examples/traceability-lab-lessons.md`).
- L1, L3, L5 → bicubic baseline + PSNR Test mode using the cv2.PSNR convention. L4 → separate "model load" and "enhance" timings. L6–L8 → honesty warning on tiny inputs and text, and a report discussion section.
- The lab's networks (FSRCNN/ESPCN/LapSRN/EDSR) are not in our app; ours are ESRGAN via UpscalerJS. The report must say so and must not claim lab PSNR numbers for our models.
