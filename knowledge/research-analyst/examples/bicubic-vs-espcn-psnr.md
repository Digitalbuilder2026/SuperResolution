# Example: bicubic vs ESPCN PSNR with the lab's conventions

Script: `knowledge/research-analyst/examples/bicubic_vs_espcn_psnr.py` (Python, opencv-contrib-python 4.10.0, scikit-image, numpy).

Why this example: it is the reference the Option A "Test mode" should agree with. It follows `docs/course-lab-cv20-super-resolution.md` exactly:
- truth = a 384x384 crop (divides by 2, 3 and 4);
- degrade with `cv2.INTER_CUBIC`;
- score with `cv2.PSNR(result, truth)` = all channels, MAX 255, no border crop, plus the same value by hand as a cross-check;
- time model load (`readModel` + `setModel`) apart from `upsample()`, after one untimed warm-up run.

Inputs:
- Image: `skimage.data.astronaut()` (NASA photograph, public domain, bundled with scikit-image), so nothing is downloaded or committed.
- Models: the official `ESPCN_x2/x3/x4.pb` linked from the opencv_contrib `dnn_superres` README (`docs/opencv-dnn-superres.md`), downloaded on 2026-12-04 from `https://raw.githubusercontent.com/fannymonori/TF-ESPCN/master/export/ESPCN_x{2,3,4}.pb` into a scratch folder (not the repo). Licence file in that repo: Apache License 2.0. SHA-256:
  - ESPCN_x2.pb `59f77351e1d7c0057bf6fe088b4a8a07e42c468c8c8aebb674a6b4ea1823221d` (86,446 bytes)
  - ESPCN_x3.pb `0e667db7a431d14c32568ed79bf21701a64df8b1d162e48ca1f8800affe2c2b3` (92,226 bytes)
  - ESPCN_x4.pb `e403f06309229cf36009cd8fb0da032ba7643fae9f15cf94fe562e8edf8fef47` (100,323 bytes)

## Verified
Run on 2026-12-04 (the argument is the scratch folder holding the three `.pb` files):

```
$ python -I knowledge/research-analyst/examples/bicubic_vs_espcn_psnr.py <scratch>/dl-espcn
opencv 4.10.0  truth (384, 384, 3)
scale   method   PSNR dB   by hand  load ms   run ms
    2  Bicubic     29.77     29.77        -     0.30
    2    ESPCN     31.20     31.20    11.70    26.95  (sha256 59f77351e1d7...)
    3  Bicubic     25.37     25.37        -     0.15
    3    ESPCN     26.69     26.69     1.31    12.68  (sha256 0e667db7a431...)
    4  Bicubic     23.55     23.55        -     0.19
    4    ESPCN     24.75     24.75     0.62     6.55  (sha256 e403f0630922...)
```

PSNR was identical on two runs; milliseconds vary run to run (first run gave ESPCN 11.21 / 6.22 / 3.84 ms).

## Reading the result
- ESPCN beats bicubic by +1.43 dB (x2), +1.32 dB (x3), +1.20 dB (x4) on a photo shrunk with INTER_CUBIC. Same direction as the lab's wasp table (ESPCN beat bicubic at every scale).
- `cv2.PSNR` and the hand formula agree to 2 decimals, which is the check a TS `metrics.ts` should reproduce on this convention.
- These numbers are for ESPCN, not for our ESRGAN models. Do not put them in the app's results table as if they were.
