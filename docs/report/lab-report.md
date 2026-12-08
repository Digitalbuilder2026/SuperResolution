# Lab report: browser-only super-resolution with ESRGAN

Author: technical-writer (Clara), from the team's results · Date: 2026-12-07 · App version: `main` at `a66ff96` (v0.1, not yet deployed)

Every number in this report comes from [docs/report/results-v0.1.md](results-v0.1.md) (our measurements), from the course lab (labelled as lab results) or from the files named next to it. Nothing here is invented.

## 1 Aim

Small, pixelated images lose detail. Super-resolution (SR) enlarges them and tries to fill in the missing detail. This project builds a browser-only SR app and asks one question: does an AI model (ESRGAN) give a result that is closer to the true image than plain bicubic enlargement?

The app runs entirely in the browser. It uses UpscalerJS 1.0.0 on TensorFlow.js 4.11.0. There is no server-side inference, and the image never leaves the device.

This report covers pixelated or low-resolution input. Blur removal (MAXIM deblurring) is not part of this version. See [docs/decisions.md](../decisions.md).

## 2 Method

### 2.1 Methods compared

| Method | What it does | Where it runs |
|---|---|---|
| Bicubic | Blends nearby pixels. Learns nothing and adds no detail. This is the baseline. | Web Worker, our TypeScript port of OpenCV `INTER_CUBIC` |
| ESRGAN slim (Fast) | A neural network (RRDB generator trained with a GAN and a perceptual loss) that predicts missing detail. | Web Worker, UpscalerJS 1.0.0 on TensorFlow.js 4.11.0 |
| ESRGAN medium (Balanced) | A larger network of the same family. | Same as slim |

### 2.2 Settings

- **Tiling:** the image is processed in 64 px tiles (`patchSize` 64) with 4 px of padding. One fixed tile shape means WebGL compiles its shaders once. Padding 2 left visible seams; padding 4 cut them. The evidence is in the comments of `src/enhance/registry.ts`.
- **Input limits:** longest side 1024 px for Fast and 768 px for Balanced. These limits are provisional (see [docs/decisions.md](../decisions.md)).
- **Weights:** shipped with the app and requested from the app's own origin. On the live Hugging Face Space, the origin redirects the weight `.bin` files (302) to Hugging Face's CDN, a host ending in `.hf.co`. The user accepted this as a documented exception (LIVE-1, 2026-12-08; see [csp.md section 1.6](../security/csp.md)). No image data is sent. Local runs and the e2e tests make no cross-origin request.

### 2.3 Test-mode protocol

Real uploads have no sharp original, so we measure quality with a degrade-then-restore test. This follows the course lab.

1. Centre-crop the image so both sides divide by the scale. This is the truth image.
2. Shrink the truth with a cv2-compatible `INTER_CUBIC`.
3. Enlarge the small image back with (a) bicubic and (b) ESRGAN. Both methods start from the same small pixels.
4. Compare each result with the truth.

### 2.4 Metric conventions

PSNR (peak signal-to-noise ratio, in decibels) follows `cv2.PSNR`: all R, G and B channels together, MAX = 255, no luma conversion and no border crop. Higher is closer. SSIM (structural similarity) matches `skimage.metrics.structural_similarity` with `gaussian_weights=True`, `sigma=1.5`, `use_sample_covariance=False`, `data_range=255` and `channel_axis=2`. The skimage defaults give different numbers.

These conventions differ from many SR papers, which score the Y (luma) channel after cropping a border. Our numbers are not comparable with those papers.

### 2.5 Parity with OpenCV and scikit-image

The app's canvases were read back and re-scored in Python (opencv-contrib 4.10.0, scikit-image 0.26.0, numpy 2.5.5). The truth crop and the bicubic result matched `cv2.resize` pixel for pixel. PSNR and SSIM matched at the displayed precision, inside the acceptance limits of 0.02 dB and 0.001. Source: [results-v0.1.md](results-v0.1.md), "Parity check".

## 3 Experiment setup

- **Images:** two CC0 photos, `chelsea-128` and `coffee-128`, each 128 by 85 px (see [docs/assets-sources.md](../assets-sources.md)). The truth crop is 128 by 84 px.
- **Scales:** 2x and 4x. The small inputs are 64 by 42 px (2x) and 32 by 21 px (4x).
- **Model:** ESRGAN slim only.
- **Environment:** headless Chromium (Playwright). The TensorFlow.js `webgl` backend ran on SwiftShader, a software GPU. Real GPUs, especially 16-bit-float mobile GPUs, may give slightly different AI pixels.

## 4 Results

**These are in-browser SwiftShader numbers, measured by our app. They are our results, not the course lab's OpenCV results.** Bicubic rows do not depend on the GPU. AI rows can change by device.

### 4.1 Quality

PSNR is in dB, scored with the convention in section 2.4.

| Image | Scale | Method | PSNR (dB) | SSIM | MSE (RGB) |
|---|---|---|---|---|---|
| chelsea-128 | 2x | Bicubic | 32.02 | 0.9152 | 40.84 |
| chelsea-128 | 2x | ESRGAN slim | 31.42 | 0.9024 | 46.89 |
| coffee-128 | 2x | Bicubic | 28.60 | 0.8932 | 89.76 |
| coffee-128 | 2x | ESRGAN slim | 27.62 | 0.8598 | 112.55 |
| chelsea-128 | 4x | Bicubic | 25.17 | 0.7130 | 197.60 |
| chelsea-128 | 4x | ESRGAN slim | 24.10 | 0.6629 | 253.24 |
| coffee-128 | 4x | Bicubic | 22.10 | 0.6838 | 401.14 |
| coffee-128 | 4x | ESRGAN slim | 21.28 | 0.5973 | 483.92 |

Source: [results-v0.1.md](results-v0.1.md), measured 2026-12-07. The app's Test-mode table and CSV showed exactly these values. Two consecutive runs gave identical metrics.

On both photos and at both scales, ESRGAN slim scored below bicubic. PSNR is 0.6 dB to 1.1 dB lower. SSIM is 0.013 to 0.087 lower.

### 4.2 Timing

The table shows time to load the model and time to enhance, as two separate numbers. SwiftShader times are not real-device numbers. Only the ratio between runs is informative.

| Case | Model load (s) | Enhance, 1st run (s) | Enhance, repeat (s) |
|---|---|---|---|
| 2x, chelsea (model not yet loaded) | 3.5 | 2.1 | 0.94 |
| 2x, coffee (model cached) | 0 (cached) | 0.89 | 0.90 |
| 4x, chelsea (model not yet loaded) | 4.4 | 1.9 | 0.71 |
| 4x, coffee (model cached) | 0 (cached) | 0.59 | 0.65 |

Source: [results-v0.1.md](results-v0.1.md), "Timing". The first enhance after a model load is 2.2 to 2.7 times slower than a repeat. The cause: these inputs are smaller than one 64 px tile, so upscaler 1.0.0 uses a different tile shape and WebGL compiles one more shader inside "Enhance". Uploads with both sides at least 64 px use only 64 by 64 tiles and avoid this.

### 4.3 Not measured

`esrgan-medium` (Balanced), 3x, real GPUs, Firefox, Safari and inputs larger than 128 px were not measured. Do not apply the numbers above to them.

## 5 Discussion

### 5.1 ESRGAN scored below bicubic on tiny inputs

On our two photos, ESRGAN slim lost to bicubic on every row. Two things explain this.

- **The inputs are tiny.** The models saw 64 by 42 px and 32 by 21 px images. That is below the 64 px threshold at which the app already warns that the model has little to work with. With so few pixels, the network has to guess.
- **PSNR rewards the average, not the sharpest guess.** Bicubic produces a soft, safe average. A GAN-trained network draws sharper edges and texture. When those drawn details differ from the true pixels, the squared error grows and PSNR falls.

We did not test a larger crop. The result may differ on larger photos or on `esrgan-medium`.

### 5.2 The perception-distortion trade-off

Distortion metrics such as PSNR and SSIM measure distance from the true pixels. Perceptual quality measures how natural the result looks. Blau and Michaeli (2018) showed that the two pull against each other: improving one limits the best possible value of the other. ESRGAN is trained to favour perceptual quality, so a lower PSNR than bicubic is an expected outcome, not a bug.

We did not run a perceptual study. Our table reports distortion only. A reader should look at the before and after images in the app's compare slider as well as the numbers.

### 5.3 The course lab shows the same pattern

The course lab tested letters of the word RESOLUTION, enlarged 4 times with bicubic and with EDSR. These are **lab results (OpenCV, EDSR)**, not ESRGAN results and not ours.

| Letter height (px) | Bicubic (dB) | EDSR (dB) |
|---|---|---|
| 5 | 16.81 | 16.74 |
| 4 | 16.08 | 14.40 |
| 3 | 14.36 | 14.69 |

Source: CourseLabs lab-cv-20 instructions, 2026-11-21, page 7.

At 4 px, EDSR scored 1.7 dB lower than bicubic but looked better. Several of its letters were not the letters of RESOLUTION. Different network, same lesson: a sharper picture is not a truer one.

### 5.4 Honesty warning

Enhancement makes an image look sharper. It does not add information. On tiny text, numbers or faces, the model can draw details that were never there. Do not use an enhanced image as evidence. The app shows this warning next to every result.

## 6 Limitations

- Two images, two scales, one model (ESRGAN slim). No `esrgan-medium` or 3x numbers.
- Inputs are far smaller than typical uploads. Results on larger photos are unknown.
- All numbers come from one browser (headless Chromium) on a software GPU (SwiftShader). Real GPUs may give slightly different AI pixels. Timings are only indicative.
- PSNR and SSIM measure distance from the truth. They do not measure how good an image looks. Our convention (RGB, no crop) is not the Y-channel convention of many papers.
- Test mode degrades the truth with bicubic shrinking, the same way the models were trained. Real camera blur, JPEG artefacts and pixel art behave differently, and pixel art keeps hard edges better with nearest-neighbour scaling.
- Input limits (1024 px Fast, 768 px Balanced) are provisional. They have not been measured on real devices.
- The deployed Space does not exist yet, so nothing here was measured on the public site.
- Worker security: the page's meta CSP does not restrict the worker. Chromium was verified; Firefox and Safari were not. See [docs/security/csp.md](../security/csp.md) section 1.5.

## 7 Conclusion

The app enlarges images 2x, 3x and 4x in the browser with no server. On our two small test photos, ESRGAN slim scored 0.6 dB to 1.1 dB below bicubic in PSNR and lower in SSIM, while drawing sharper detail. This matches the perception-distortion trade-off and the course lab's lesson. For this reason the app always shows bicubic next to the AI result, offers Test mode, and warns users not to treat enhanced images as evidence.

## 8 References

Project and course
- [Resources page](../../resources.html): every link the project relies on.
- CourseLabs, "Computer Vision 20: Super Resolution" (lab-cv-20), instructions dated 2026-11-21. Find it in the [CourseLabs catalog](https://courselabs.io/catalog).

Papers
- Wang, X. et al. (2018). [ESRGAN: Enhanced Super-Resolution Generative Adversarial Networks](https://arxiv.org/abs/1809.00219).
- Blau, Y. and Michaeli, T. (2018). [The Perception-Distortion Tradeoff](https://arxiv.org/abs/1711.06077). CVPR 2018.

Official documentation
- [UpscalerJS documentation](https://upscalerjs.com/documentation/) and the model pages for [ESRGAN slim](https://upscalerjs.com/models/available/upscaling/esrgan-slim) and [ESRGAN medium](https://upscalerjs.com/models/available/upscaling/esrgan-medium).
- [TensorFlow.js](https://www.tensorflow.org/js) and its [platform and environment guide (WebGL backend)](https://www.tensorflow.org/js/guide/platform_environment).
- [OpenCV core array functions, including cv::PSNR](https://docs.opencv.org/4.10.0/d2/de8/group__core__array.html).
- [scikit-image metrics, including structural similarity](https://scikit-image.org/docs/stable/api/skimage.metrics.html).
- [MDN: Using Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers).

Project files
- [docs/report/results-v0.1.md](results-v0.1.md): the measurements, setup and parity check.
- [docs/security/review-v0.1.md](../security/review-v0.1.md) and [docs/security/csp.md](../security/csp.md): privacy and worker CSP evidence.
- [docs/decisions.md](../decisions.md): tiling, input limits and scope decisions.
