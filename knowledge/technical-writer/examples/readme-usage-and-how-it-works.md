# Example: README "Usage" and "How it works" sections

## Purpose
A model for the repo `README.md` sections that tell a visitor how to use the app and what happens to their image. It follows GitHub's list of what a README covers, uses relative links for in-repo files, and states the honest limits up front.

## Placeholders to fill before use
- `<SPACE-URL>`: the public Space address, from `devops-release-engineer`.
- Mode names and button labels must match the shipped UI. The labels here come from the team skill notes ("Pixelated / low-res", "Blurry", Test mode); confirm them with `frontend-engineer` and `ux-ui-designer` before publishing.
- Model download sizes are left out on purpose. Add them only from `docs/perf.md`.
- Architecture claims (Web Worker, how Test mode degrades the image) describe the planned design (milestone M2 and the Option A decision). Confirm them with `browser-performance-engineer` and `cv-ml-engineer` against the shipped code.

## Example text

```markdown
## Usage

Open the app at <SPACE-URL>. Everything runs in your browser. Your image is not uploaded to a server.

1. Choose an image. Drop it on the page, paste it, or select **Choose image**.
2. Pick a mode:
   - **Pixelated / low-res** makes a small image 2 or 4 times larger.
   - **Blurry** sharpens a full-size image without changing its size.
3. Select **Enhance**. The first run downloads the model, so it takes longer than later runs.
4. Compare the result with the original. Drag the comparison slider, or focus it and use the arrow keys.
5. Select **Download** to save the enhanced image.

To check how close an enhanced image is to the truth, use **Test mode**. For details, see [How Test mode measures quality](#how-test-mode-measures-quality).

## How it works

The app enlarges your image in two ways and shows both:

- **Bicubic** blends the existing pixels. It is fast and never adds detail that is not in the image, but the result looks soft.
- **ESRGAN** is a neural network that predicts what the missing pixels probably were. The result looks sharper, but the network can draw detail that was never in the original.

The network runs with [UpscalerJS](https://www.npmjs.com/package/upscaler) 1.0.0 on [TensorFlow.js](https://www.npmjs.com/package/@tensorflow/tfjs) 4.11.0 inside a Web Worker, so the page stays responsive while it works.

### How Test mode measures quality

Test mode needs an image whose sharp original you have. The app shrinks your image and enlarges it again with bicubic and with ESRGAN. It compares each result with your original using PSNR (peak signal-to-noise ratio), in decibels (dB). Higher PSNR means closer to the original.

PSNR follows the OpenCV `cv2.PSNR` convention: all colour channels, a peak value of 255, and no border crop. The app shows the time to load the model and the time to enhance the image as separate numbers.

### Limits

- Sharper is not the same as closer. In the course lab this project follows, a network scored lower PSNR than bicubic on letters 4 px tall while looking clearer. For the numbers, see the [lab report](docs/report/lab-report.md).
- Don't use enhanced images as evidence. Text, number plates and faces can be redrawn wrongly.
- Pixel art keeps hard edges better with simple nearest-neighbour scaling than with ESRGAN.
```

## Checked against
- `../docs/github-about-readmes.md`: covers what it does, how to start and how to use it; relative link for the in-repo report; anchor link to a section; link text on one line.
- `../docs/google-style-accessible-docs.md`: no skipped heading levels in the sample (`##` then `###`); descriptive link text; procedure steps as a numbered list; keyboard alternative for the slider stated.
- `../docs/microsoft-style-voice-top-tips.md`: sentence-case headings without end punctuation; steps start with a verb; "Don't" contraction.
- `../docs/google-style-units-of-measure.md`: "4 px", "dB" defined on first use.
- `../docs/courselabs-lab-cv-20-findings.md`: the 4-px claim is the lab's EDSR result and is described as "a network" in "the course lab", not as an ESRGAN result.

## Verified
Checker: `/tmp/claude-0/s/384962249436/scratchpad/knowledge-work/technical-writer/check_md.py` (scratchpad, not in the repo). It checks heading levels and trailing punctuation (outer file and fenced Markdown samples), one level-1 heading, link text, sentences of 26 words or more in the samples and, when a source file is given, that every decimal number in the samples appears in that source. It does not check integers, the meaning of sentences or whether links resolve.

Command (run from the repo root on 2026-12-04):

```
python3 -I /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/technical-writer/check_md.py knowledge/technical-writer/examples/readme-usage-and-how-it-works.md
```

Output:

```
file: knowledge/technical-writer/examples/readme-usage-and-how-it-works.md
headings checked, fenced samples: 1, links: ['#how-test-mode-measures-quality', 'https://www.npmjs.com/package/upscaler', 'https://www.npmjs.com/package/@tensorflow/tfjs', 'docs/report/lab-report.md']
sample words: 375; sentences >=26 words: none
RESULT: PASS
```

Extra check: the linked npm packages and pinned versions exist in the npm registry.

```
for p in upscaler @tensorflow%2Ftfjs; do curl -s https://registry.npmjs.org/$p | python3 -I -c "import sys,json;d=json.load(sys.stdin);print(d['name'],'1.0.0' in d['versions'],'4.11.0' in d['versions'])"; done
```

Output (columns: name, has 1.0.0, has 4.11.0; upscaler needs 1.0.0, tfjs needs 4.11.0):

```
upscaler True False
@tensorflow/tfjs True True
```

Not verified: `docs/report/lab-report.md` does not exist yet, so the relative link resolves only after the report is written.
