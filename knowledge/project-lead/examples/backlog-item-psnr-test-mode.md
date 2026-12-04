# Example: backlog item "PSNR Test mode" (good output)

What good looks like: one owner, named reviewers, a milestone, a parallel group, testable acceptance criteria with exact numbers, explicit dependencies and a link to the decision and traceability rows. Golden values are measured, not guessed (see Verified).

```
### SR-031 PSNR Test mode (lab convention)
Owner: cv-ml-engineer · Reviewers: qa-test-engineer, frontend-engineer · Milestone: M3 · Status: todo
Decision: D-2026-12-04-01 (Option A) · Traceability: R5, L1, L3, L5 · Parallel group: P-M3-a
Depends on: SR-010 bicubic upscale (M1, done) · Blocks: SR-032 Test mode UI, SR-040 report §4 table

Scope: in Test mode the app takes the uploaded image as ground truth, crops it so width and
height divide by the scale, shrinks it with bicubic (lab: cv2.INTER_CUBIC), enlarges it back with
(a) bicubic and (b) the selected ESRGAN model, and reports PSNR of each against the truth.

Acceptance:
1. `psnr(a, b)` in src/lib/metrics.ts = 10·log10(255² / MSE), MSE over R, G, B of every pixel;
   alpha is ignored. Inputs of different size throw a clear error (no silent resize).
2. Golden test (unit, tests/unit/metrics.test.ts): 2×2 black RGB vs same with one R value = 10
   → MSE 8.333333, PSNR 38.9226 dB (±0.0001), matching cv2.PSNR in OpenCV 4.10.0.
3. Identical images: function returns +Infinity; UI shows "identical (no error)", never "Infinity",
   "NaN" or a number. (cv2.PSNR returns 361.20 dB here; we document the difference in the report.)
4. Parity test: on 3 fixture crops, our PSNR is within 0.02 dB of cv2.PSNR on the same PNGs
   (the lab checkpoint's tolerance). Python reference values are committed as JSON fixtures.
5. Results panel shows a row per method: method, scale, PSNR (2 decimals, "dB"), enhance time (ms);
   bicubic row always present as the baseline.
6. Help text names the convention: "PSNR on all RGB channels, peak 255, as cv2.PSNR in the course lab."
7. Unit + e2e tests pass in CI; docs/traceability.md rows R5/L3/L5 updated to show the test file.
```

Parallel note for the orchestrator: SR-031 (cv-ml-engineer, `src/lib/metrics.ts`) and SR-033 timing split (browser-performance-engineer, `src/worker/`) touch different files and can run in the same turn. SR-032 (frontend UI) waits for SR-031's function signature.

## Verified
The golden values in criteria 2 and 3 were produced with this script (scratch copy at `/tmp/claude-0/s/384962249436/scratchpad/knowledge-work/project-lead/psnr_golden.py`):

```python
# Golden values for SR "PSNR Test mode" acceptance criteria (lab convention: cv2.PSNR, all channels, R=255)
import cv2, numpy as np
print("opencv", cv2.__version__)
# 1. Tiny hand-checkable case: 2x2 RGB, one channel value off by 10 in one pixel
a = np.zeros((2, 2, 3), np.uint8)
b = a.copy(); b[0, 0, 0] = 10
mse = np.mean((a.astype(np.float64) - b) ** 2)          # 100 / 12
print("case1 mse", round(mse, 6), "cv2.PSNR", round(cv2.PSNR(a, b), 4),
      "formula", round(10 * np.log10(255 ** 2 / mse), 4))
# 2. Identical images: what cv2.PSNR returns (the app must not show Infinity/NaN silently)
print("case2 identical cv2.PSNR", cv2.PSNR(a, a.copy()))
# 3. Degrade-then-restore protocol on a deterministic synthetic 96x96 image, bicubic x2 and x4
rng = np.random.default_rng(0)
y, x = np.mgrid[0:96, 0:96]
truth = np.dstack([(x * 2.6) % 256, (y * 2.6) % 256, ((x + y) * 1.3) % 256]).astype(np.uint8)
truth = cv2.GaussianBlur(truth, (5, 5), 1.0)
for s in (2, 4):
    small = cv2.resize(truth, (96 // s, 96 // s), interpolation=cv2.INTER_CUBIC)
    up = cv2.resize(small, (96, 96), interpolation=cv2.INTER_CUBIC)
    print(f"case3 bicubic x{s} PSNR", round(cv2.PSNR(up, truth), 2))
```

Command:
```
cd /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/project-lead && /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/venv/bin/python -I psnr_golden.py
```
Output (real):
```
opencv 4.10.0
case1 mse 8.333333 cv2.PSNR 38.9226 formula 38.9226
case2 identical cv2.PSNR 361.20199909921956
case3 bicubic x2 PSNR 51.68
case3 bicubic x4 PSNR 50.42
```
Case 3 only shows the degrade-then-restore protocol runs deterministically on a smooth synthetic image; its values are not used as acceptance numbers.

## Checked against
- `docs/opencv-psnr.md` (formula, R = 255, same size and type)
- `docs/lab-cv-20-requirements.md` (L1, L3, L5; 0.02 dB checkpoint tolerance; INTER_CUBIC shrink)
- `docs/github-milestones.md` (one issue, one milestone)
