# Example: decision record for Option A (good output)

What good looks like: dated, one decision per entry, who decided, the options that were rejected and why, consequences turned into backlog items, and a trigger for revisiting. The repo's `docs/decisions.md` already records this decision as a one-line table row (third row, dated 2026-12-04, "Option A", decided by the user). The ID `D-2026-12-04-01` used here and in the other examples is a proposed label for that row; this long form is what the row expands to when someone needs the options, consequences and revisit trigger.

```
## D-2026-12-04-01 Keep UpscalerJS ESRGAN; align the app with lab CV-20 (Option A)
Date: 2026-12-04 · Decided by: user (project owner) · Recorded by: project-lead · Status: accepted

Context
The course lab (CourseLabs "Computer Vision 20: Super Resolution", 2026-11-21) uses OpenCV
dnn_superres with FSRCNN, ESPCN, LapSRN and EDSR, a bicubic baseline, cv2.PSNR, separate load vs
upsample timing, and a lesson on networks inventing detail on tiny inputs. Our app runs ESRGAN
(slim/medium/thick) in the browser with UpscalerJS 1.0.0 + tfjs 4.11.0 on a static Space, which
has no server compute.

Options
A. Keep UpscalerJS ESRGAN models (slim/medium/thick, plus MAXIM for deblurring; browser-only) and add the lab's method around them.   <- chosen
B. Convert the lab's models (FSRCNN/ESPCN/EDSR) to TF.js and run them in the app.        <- deferred

Decision
Option A, with three lab-alignment features:
 1. Bicubic baseline + PSNR "Test mode" using the lab's cv2.PSNR convention
    (all RGB channels, MAX 255, no Y-only, no border crop).
 2. Timing shown as model load and enhance separately (lab page 5, cell 7b).
 3. An honesty warning that AI invents detail on tiny inputs and text (lab page 7 and Extra).
Lab-model conversion (Option B) is deferred, not rejected.

Reasons
- Keeps the pinned, MIT-licensed stack that already works in the browser; no new dependency or
  conversion pipeline before the deadline.
- The lab's lessons (baseline, measure don't eyeball, time the right thing, restoring vs inventing)
  are about method, and the method transfers to any model.
- A static Space cannot run OpenCV server-side, so Option B means a model conversion and
  validation project of its own.

Consequences
- Backlog: SR-031 PSNR Test mode (cv-ml-engineer, M3); SR-032 Test mode UI (frontend-engineer, M3);
  SR-033 load vs enhance timing (browser-performance-engineer, M2); SR-034 honesty warning copy
  (ux-ui-designer -> frontend-engineer, M2); SR-040 report §4/§5 (technical-writer, M4).
- Metric convention changes from "Y channel, border crop" to the lab's cv2.PSNR. Skills
  image-quality-metrics and technical-writing-lab-report must be updated (config change, needs
  orchestrator).
- The report must say our models differ from the lab's and must not reuse lab PSNR numbers as ours.
- No change to pinned versions (tfjs 4.11.0, upscaler 1.0.0, @upscalerjs/* 1.0.0).

Revisit when
- M3 is signed off and there is time before the hand-in, or
- the instructor requires the lab's own models in the app. Then open a research-analyst item:
  "FSRCNN/ESPCN/EDSR to TF.js: licence of weights, conversion path, size budget".
```

## Checked against
- `/home/user/SuperResolution/docs/decisions.md` (the Option A row: wording, date and decider match)
- `docs/lab-cv-20-requirements.md` (L1, L3, L4, L6 to L8; the lab's four models)
- `docs/opencv-psnr.md` (what "cv2.PSNR convention" means precisely)
- `docs/huggingface-static-spaces.md` (static Spaces run no compute, so inference stays in the browser)
- `docs/github-milestones.md` (consequences become issues in milestones M2 to M4)
