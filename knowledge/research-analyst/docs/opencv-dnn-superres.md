# OpenCV dnn_superres: FSRCNN, ESPCN, LapSRN, EDSR
Source: https://github.com/opencv/opencv_contrib/blob/4.x/modules/dnn_superres/README.md
Retrieved: 2026-12-04
Applies to: OpenCV contrib 4.x (lab and scratch tests use opencv-contrib-python 4.10.0)
Also fetched: https://docs.opencv.org/4.x/d5/d29/tutorial_dnn_superres_upscale_image_single.html (served as the 4.13.0 docs)

## API (tutorial)
- Python: `sr = cv2.dnn_superres.DnnSuperResImpl_create()`, then `sr.readModel(path)` (a TensorFlow `.pb`), `sr.setModel(name, scale)` with name in `"edsr" | "espcn" | "fsrcnn" | "lapsrn"`, then `result = sr.upsample(image)`.
- `setModel` must match the file: the tutorial says you set algorithm and scale "to get correct pre- and post-processing", even if the file is renamed.
- The tutorial sample also offers `bilinear` and `bicubic` via `cv::resize` as non-learned baselines.
- Models are not bundled with OpenCV; the tutorial says to download them from OpenCV's GitHub `dnn_superres` module.

## Models (README)
| Model | Paper | Scales | Size | README speed (256x256, i7-9700K CPU) | Download (linked from README) |
|---|---|---|---|---|---|
| EDSR | Lim et al., CVPR-W 2017 | x2 x3 x4 | ~38.5 MB (quantized; original 150 MB) | < 3 s | github.com/Saafke/EDSR_Tensorflow/models |
| ESPCN | Shi et al., CVPR 2016 | x2 x3 x4 | ~100 kB | < 0.01 s | github.com/fannymonori/TF-ESPCN/export |
| FSRCNN | Dong et al., ECCV 2016 | x2 x3 x4 (also -small) | ~40 kB (~9 kB small) | < 0.01 s | github.com/Saafke/FSRCNN_Tensorflow/models |
| LapSRN | Lai et al., CVPR 2017 | x2 x4 x8 | 1 to 5 MB | < 0.1 s | github.com/fannymonori/TF-LapSRN/export |

README x4 benchmark on `monarch.png` (768x512): PSNR bicubic 26.06, ESPCN 26.55, FSRCNN 26.56, LapSRN 26.73, EDSR **29.24** dB; nearest 23.56, Lanczos 25.91. EDSR took 3.27 s vs 0.012 s for ESPCN.

## Licence check (done for ESPCN only)
- `TF-ESPCN/LICENSE` downloaded from raw.githubusercontent.com on 2026-12-04: **Apache License 2.0**.
- EDSR, FSRCNN and LapSRN weight repos: licence **not checked** (unverified). Check before any of them is proposed for conversion.

## What this means for SuperResolution
- This is the lab's toolchain (Python/OpenCV), not ours. Under Option A we do not ship these models; we reuse the lab's **method**: bicubic baseline, PSNR against a ground truth, separate load and run timing.
- If FSRCNN/ESPCN conversion to TF.js is revisited later, ESPCN is the cheapest candidate (100 kB, Apache-2.0, sub-pixel upsampling maps to `tf.depthToSpace`). This is a lead for a later spike, not a recommendation now.
- The README benchmark shows the same pattern as the lab: small CNNs gain about 0.5 dB over bicubic at x4 on a photo; EDSR gains about 3 dB at hundreds of times the cost.
