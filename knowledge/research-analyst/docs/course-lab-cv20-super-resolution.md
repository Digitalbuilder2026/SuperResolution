# Course lab: Computer Vision 20, Super Resolution (summary)
Source: CourseLabs lab-cv-20 instructions, 2026-11-21 (local extract, not a URL)
Retrieved: 2026-12-04
Applies to: the lab as published 2026-11-21 (Python, OpenCV dnn_superres, models FSRCNN/ESPCN/LapSRN/EDSR)

## What the lab does
- Part 1 (notebook `20_01_Image_Super_Resolution.ipynb`): run bicubic and four OpenCV networks, score each with PSNR against the true image, time them, benchmark every model at every scale, and find where a network stops restoring and starts inventing.
- Part 2, Extra (`20_02_Extra_Kestrel_Tail_Mark.ipynb`): a fictional client wants an aircraft tail mark "enhanced". Students test what is recoverable at known letter heights and write an honest client note.

## Conventions we must match (Option A Test mode)
- **PSNR:** `cv2.PSNR(result, truth)`, also computed by hand as `10*log10(255^2 / mean((result - truth)^2))` over **all channels**, MAX = 255, no luma conversion, no border crop. "Every 3 dB more means about half the squared error."
- **Ground truth sizing:** use a crop that divides exactly by the scale (the lab uses a 384x384 crop for x2/x3/x4) so outputs compare pixel for pixel.
- **Degradation:** the benchmark shrinks with `cv2.INTER_CUBIC` ("the way the models' training pictures were made"); the logo demo uses `INTER_AREA` and the checkpoint names an INTER_AREA table as an error.
- **Timing:** load (`readModel`/`setModel`) is timed **apart** from `upsample()`; only the upsample cost stays in a real program.

## Results the lab reports (its test machine)
- Logo (INTER_AREA, x4): bicubic 24.84, FSRCNN 24.84, ESPCN 24.17, LapSRN 24.95, EDSR 27.72 dB. Sharper is not closer.
- Wasp crop (INTER_CUBIC): every network beats bicubic at every scale; EDSR leads by 1.8 / 2.0 / 1.2 dB at x2 / x3 / x4. EDSR about 0.66 to 5.3 s vs ESPCN 2 to 5 ms.
- Model files: FSRCNN x4 0.04 MB, ESPCN 0.10 MB, LapSRN 2.71 MB, EDSR 38.57 MB. LapSRN has no x3; the others have no x8.
- Tiny text: with 4 px letters, EDSR scores 1.7 dB **worse** than bicubic and draws letters that were not there. In the Extra, "enhance and read" gets 23/120 marks right at 6 px and none below; a known 6 px mark is read as a different, valid-looking one.

## Lessons the lab states
- Judge by measurement against a ground truth, not by eye.
- A learned model "answers anyway" when the input is too small; on letters, numbers or faces "it can manufacture evidence".
- An honest output states what the image can support (e.g. a shortlist), and never hands over an enhanced image as evidence.

## What this means for SuperResolution
- Test mode must use the lab's PSNR convention (all channels, MAX 255) and say so in the UI and report. Our house metrics skill defaults to Y-channel with border crop; Test mode should either use the lab convention only or show both, clearly labelled.
- Test mode should take a sharp image, bicubic-downscale by the chosen scale (dimensions cropped to a multiple of the scale), then compare bicubic and ESRGAN to the original.
- Show model load time and enhance time as separate numbers.
- The honesty warning (AI invents detail on tiny inputs and text) is directly backed by the lab's 4 px and tail-mark results.
