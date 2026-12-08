# SuperResolution

SuperResolution enhances pixelated or low-resolution images in your browser. You choose an image, pick a scale and a quality, and the app makes it 2, 3 or 4 times larger with an AI model. It runs on [UpscalerJS](https://www.npmjs.com/package/upscaler) 1.0.0 and [TensorFlow.js](https://www.npmjs.com/package/@tensorflow/tfjs) 4.11.0.

**Your image never leaves your device.** There is no server-side inference. The page is static. Only public model weights are downloaded, and Hugging Face may serve them from its own CDN (see [Deploy to Hugging Face Space](#deploy-to-hugging-face-space), step 6).

> **Status: not yet deployed (postponed).** There is no public link yet. Run the app locally, or follow [Deploy to Hugging Face Space](#deploy-to-hugging-face-space) when you are ready to publish.

## What it does

- Enlarges an image with **ESRGAN** (a neural network) in two qualities: **Fast** (ESRGAN slim) and **Balanced** (ESRGAN medium), at 2x, 3x or 4x.
- Shows a **bicubic** baseline next to the AI result, so you can see what the model adds.
- Offers **Test mode**, which measures how close each result is to a known sharp original (PSNR and SSIM).
- Exports the result as PNG, JPEG or WebP.
- Runs the model in a Web Worker, so the page stays responsive. You can cancel at any time.

Not included in this version: `esrgan-thick`, `maxim-deblurring` (blur removal) and 8x. They are deferred, not rejected. See [docs/decisions.md](docs/decisions.md).

## Pinned stack

Do not change these versions without Project Lead approval.

| Package | Version |
|---|---|
| `@tensorflow/tfjs` | 4.11.0 (UpscalerJS needs `~4.11.0`) |
| `upscaler` | 1.0.0 |
| `@upscalerjs/esrgan-slim`, `esrgan-medium`, `esrgan-thick` | 1.0.0 |
| `@upscalerjs/maxim-deblurring` | 0.1.0 |

Build and test tools: Vite, TypeScript, Vitest, Playwright and axe-core. The exact versions are in [package.json](package.json).

## Requirements

- Node.js 22.12 or newer (`engines.node` is `>=22.12`).
- A current browser with WebGL. Playwright tests use Chromium.

## Run locally

```bash
npm ci                      # install exact versions from the lockfile
npm ls @tensorflow/tfjs     # should show a single 4.11.0
npm run dev                 # start the dev server
```

Other commands:

| Command | What it does |
|---|---|
| `npm run dev` | Starts the Vite dev server. The `predev` step runs `npm run models:copy` first. |
| `npm run build` | Type-checks, then builds to `dist/`. The `prebuild` step runs `scripts/copy-models.mjs`, which copies the model weights into `public/models/`. |
| `npm run preview` | Serves `dist/` at <http://127.0.0.1:4173/>. Run `npm run build` first. |
| `npm run typecheck` | Runs `tsc --noEmit` for the app and the worker. |
| `npm test` | Runs the unit tests with Vitest. |
| `npm run e2e` | Runs the Playwright tests in Chromium with `--trace off`. It starts `npm run preview` for you. Build first. |

`public/models/` is generated and is not committed. The Content Security Policy is added at build time, so use `npm run preview` (not `npm run dev`) to see the production behaviour.

## Usage

1. Choose an image. Select **Choose image**, drop a file on the page, or select a sample under **No image handy? Try a sample**.
2. Pick a scale (2x, 3x or 4x) and a quality (**Fast** or **Balanced**).
3. Select **Enhance**. The first run downloads the model, so it takes longer than later runs. Select **Cancel** to stop.
4. Compare the result. Drag the comparison slider, or focus it and use the arrow keys. The left side is the bicubic baseline and the right side is the AI result.
5. Choose a **Format** (PNG, JPEG or WebP) and select **Download**.

The app shows the model load time and the enhance time as two separate numbers.

### Test mode

Turn on **Test mode: compare with a known original** and use a sharp image. The app shrinks it by the chosen scale, enlarges it again with bicubic and with the model, and compares each result with your original. Large images are cropped to the centre, at most 256 px.

- **PSNR** (peak signal-to-noise ratio, in dB) follows the OpenCV `cv2.PSNR` convention: all R, G and B channels, a peak value of 255, no border crop. Higher is closer.
- **SSIM** (structural similarity) uses a Gaussian window of 11 by 11 pixels with a sigma of 1.5. Higher is closer, and 1 means identical.
- If the images are identical, the app shows "identical (no error)" instead of a dB value.

## Limits and honesty

- Sharper is not the same as closer. An AI result can look better than bicubic and still score a lower PSNR.
- The model predicts missing detail. It can draw letters, numbers or faces that were never there. Don't use an enhanced image as evidence.
- Below 64 px on the longest side, the app shows a warning because the model has very little to work with.
- Pixel art keeps hard edges better with simple nearest-neighbour scaling than with ESRGAN.
- Known gap: when the app reduces an oversized image, it uses the canvas `imageSmoothingQuality` setting. The quality of that reduction was checked in Chromium only. Firefox and Safari were not tested, so the reduced image may look different there.
- Not yet included: `esrgan-thick`, `maxim-deblurring` (blur removal), 8x scaling and WebGPU. They are deferred, not rejected ([docs/plan.md](docs/plan.md), PL-01).
- Uploads are limited to 20 MB and 25 megapixels. PNG, JPEG, WebP and GIF are accepted. SVG is always rejected.
- Input size limits: the longest side is 1024 px for **Fast** and 768 px for **Balanced**. These limits are provisional until they are measured on real devices. If your image is larger, the app reduces it to the limit first and tells you, then enhances the reduced image. Your original file is not changed.

## Project layout

| Path | Contents |
|---|---|
| `index.html`, `src/main.ts` | The app page and its entry point |
| `src/enhance/` | Model registry, model definitions, Web Worker and the client that talks to it |
| `src/lib/` | Bicubic scaling, PSNR and SSIM, Test mode, upload checks, export |
| `src/styles/` | Shared styles |
| `how-it-works.html`, `resources.html` | Static pages without JavaScript |
| `public/samples/` | 128 px sample images used by the app |
| `samples/` | Original sample images |
| `scripts/` | `copy-models.mjs` (model weights), `make-fixtures.mjs`, `make-samples.py` |
| `tests/` | Unit (`unit/`), end-to-end (`e2e/`) and accessibility (`a11y/`) tests |
| `space/README.md` | The Hugging Face Space card, uploaded with `dist/` |
| `.github/workflows/` | CI and the manual deploy workflow |
| `docs/` | Plan, backlog, decisions, security notes and reports |

## The team

An orchestrator runs 11 specialist agents (research, design, ML, frontend, performance, QA, accessibility, security, DevOps, writing and project lead). See [docs/expert-roster.md](docs/expert-roster.md) for roles and skills, and [docs/agent-brains.md](docs/agent-brains.md) for each agent's model and name.

## Docs

- [How it works](how-it-works.html): a plain-English explanation of the models and Test mode.
- [Resources](resources.html): every source the project relies on.
- [Lab report](docs/report/lab-report.md): aim, method, results and limits.
- [Content Security Policy and threat checklist](docs/security/csp.md)
- [Decisions](docs/decisions.md)
- [Build report](docs/build-report.md): who did what, every handoff, peer reviews and open items.
- [Plan](docs/plan.md) and [backlog](docs/backlog.md)

## Deploy to Hugging Face Space

The app is a public static Space. **Deployment is postponed**, and the workflow never creates the Space for you. You create it by hand, and you add the token as a GitHub secret. Never paste the token into chat, code or an issue.

1. **Create the Space (one time).** On huggingface.co, create the Space `Digitalbuilder2026/superresolution` by hand with SDK **Static** and visibility **Public**.
2. **Add the token (one time).** Create a fine-grained token with write access to that Space only. In GitHub, go to Settings > Secrets and variables > Actions and add it as the repository secret `HF_TOKEN`.
3. **Check `main`.** Make sure CI is green on `main`. Check that `npm ls @tensorflow/tfjs` shows a single 4.11.0.
4. **Run the workflow.** In GitHub, go to Actions > "Deploy to Hugging Face Space" > Run workflow. Pick `main`, or a `vX.Y.Z` tag to roll back. Manual dispatch works only after the workflow file is on the default branch.
5. **What the job does.** It fails early if the token or the Space is missing. Otherwise it builds, runs the unit tests, uploads `dist/` plus `space/README.md` and `version.txt` with `hf upload ... --delete="*"`, then polls the live URL until `version.txt` shows the deployed commit and the page returns HTML. This smoke test does not run an enhance, and the deploy job does not run the Playwright e2e tests (CI does), so step 6 is still a manual check.
6. **Check the result** at <https://digitalbuilder2026-superresolution.static.hf.space>. Static Spaces are served from `<owner>-<space>.static.hf.space`. Confirm the page loads and a 2x enhance works. In the browser's Network tab, check that all requests go to the Space's own origin. The one exception is the model weight `.bin` files (`models/**/group1-shard*.bin`). Hugging Face redirects them (302) to its own CDN, such as `us.aws.cdn.hf.co` (`*.cdn.hf.co` or similar). Report any other host as a problem. This is a documented exception (LIVE-1, accepted 2026-12-08). Evidence: `docs/qa/test-results.md`, "Live Space check (2026-12-08)".
7. **Roll back.** Run the workflow again with the previous tag as the ref. GitHub runs the workflow file from the chosen ref, so the tag must already contain `.github/workflows/deploy.yml` and `space/README.md`. Tag the first release (`v0.1.0`) only after both are on `main`.
8. **Confirm the URL.** The live URL is `https://digitalbuilder2026-superresolution.static.hf.space` (static Spaces use `<owner>-<space>.static.hf.space`). The deploy job reads the `host` field from `https://huggingface.co/api/spaces/Digitalbuilder2026/superresolution` and polls that. The "Embed this Space" menu shows the same URL.
9. **Release.** Releases use semver tags (`vX.Y.Z`). Release notes go in `docs/releases.md`.

## Licences

- The app code is released under the [MIT licence](LICENSE).
- Third-party software and model weights, with their licences, are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- The sample photos (coffee cup and Chelsea the cat) are CC0, taken from the scikit-image data module. See [docs/assets-sources.md](docs/assets-sources.md) for the evidence.
