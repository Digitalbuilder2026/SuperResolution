# OpenCV cv::PSNR (the lab's metric)
Source: https://docs.opencv.org/4.10.0/d2/de8/group__core__array.html
Retrieved: 2026-12-04
Applies to: OpenCV 4.10.0 (`cv.PSNR`), the metric used in the CourseLabs lab; our TS port in `src/lib/metrics.ts`

## What the page says
- Signature: `double cv::PSNR(InputArray src1, InputArray src2, double R = 255.)`; Python: `cv.PSNR(src1, src2[, R]) -> retval`.
- Result is in **decibels**. "The arrays must have the same type"; `src2` must be the same size as `src1`.
- Formula: PSNR = 10 · log10(R² / MSE), where R is "the maximum integer value of depth (e.g. 255 in the case of CV_8U data)" and MSE is the mean squared error between the two arrays.
- The page says nothing about colour conversion, so MSE is taken over **all elements of the arrays, i.e. all channels**. It does not document the return value for identical images.

## What this means for SuperResolution
- "Lab convention" for Test mode = cv2.PSNR: 8-bit, R = 255, MSE over every channel value of the RGB image (no Y-only conversion, no border crop). Our PSNR must match it to within the lab checkpoint's tolerance (0.02 dB, per the lab text).
- Same size is mandatory: Test mode must make the reference and result identical in size (the lab uses a 384×384 crop because 384 divides by 2, 3 and 4).
- Canvas pixels are RGBA. The alpha channel must be **excluded** from MSE, otherwise the value differs from cv2.PSNR on a 3-channel image. This is an acceptance criterion.
- Identical images: measured in OpenCV 4.10.0, `cv2.PSNR` returns 361.20199909921956, not infinity (see `examples/backlog-item-psnr-test-mode.md`, Verified). Our UI must define what it shows for MSE = 0.
