---
name: technical-writing-lab-report
description: "Writing project documentation and the super-resolution lab report: README, docs/ pages, method/results/discussion sections, PSNR/SSIM tables, figures and citations. Use when writing or editing any docs or the report."
---
# Technical writing & lab reporting

## Documents owned
- `README.md` (repo): what it is, live link, how to run (`npm ci && npm run dev`), stack, credits.
- Space `README.md` (front-matter + short description).
- `docs/`: expert roster, plan/backlog, design, research notes, QA results, release notes.
- `docs/report/lab-report.md`: the lab deliverable.

## Lab report structure
1. Introduction — problem (SR vs deblurring), goal.
2. Method — bicubic baseline, ESRGAN slim/medium/thick, MAXIM; in-browser via UpscalerJS + TF.js 4.11.
3. Experiments — dataset (e.g. Set5/Set14 or own photos), degradation (bicubic ×2/×4), metric convention (lab `cv2.PSNR`: all RGB channels, MAX 255, no border crop; SSIM with the skimage settings in `image-quality-metrics`). Lab numbers are labelled as lab results (OpenCV models), never as ours.
4. Results — table: model × scale × PSNR × SSIM × time; side-by-side crops.
5. Discussion — perception vs PSNR, failure cases (pixel art, text, faces), limits of in-browser inference.
6. Conclusion & references (ESRGAN: Wang et al. 2018; MAXIM: Tu et al. 2022; UpscalerJS).

## Style
Plain English, short sentences, active voice; every number has units and source; figures captioned; update docs in the same PR as the change.
