# Expert Roster: SuperResolution App

The team of expert agents needed to design, build, test and deploy the SuperResolution app.

**What the app does:** A user uploads a pixelated or blurry image, enhances it with AI that runs entirely in their browser (UpscalerJS + TensorFlow.js), compares the result with the original, and exports the enhanced image.
**Where it runs:** A public, static Hugging Face Space (`sdk: static`). There is no server-side inference.
**Main libraries:** `upscaler@1.0.0`, `@tensorflow/tfjs@~4.11.0`, `@upscalerjs/esrgan-slim | esrgan-medium | esrgan-thick` (2×/3×/4×/8×), and `@upscalerjs/maxim-deblurring` (optional "Blurry" mode).

---

## 1. Roles

| # | Agent | Phase | One-line job description |
|---|-------|-------|--------------------------|
| 1 | **Project Lead** (PL) | All | Owns scope, priorities and the backlog, and makes sure every deliverable meets the lab requirements. |
| 2 | **Research Analyst** (RA) | Design | Evaluates super-resolution and deblurring models and libraries, and keeps the model choices current and correctly licensed. |
| 3 | **UX/UI Designer** (UX) | Design | Designs the upload → enhance → compare → export flow, including the before/after slider and loading/progress states. |
| 4 | **Computer Vision / ML Engineer** (CV) | Design, Build | Chooses and configures models (ESRGAN size, scale, patch size, deblur mode), and defines the quality metrics (PSNR/SSIM). |
| 5 | **Frontend Engineer** (FE) | Build | Builds the Vite + TypeScript web app: upload, mode/scale selectors, comparison view and export (PNG/JPG/WebP). |
| 6 | **Browser Performance Engineer** (BP) | Build | Keeps inference fast and stable in the browser: WebGL/WebGPU backend, Web Worker, tiling, memory cleanup, cancel button. |
| 7 | **QA / Test Engineer** (QA) | Test | Writes and runs unit and end-to-end tests (Vitest + Playwright) and a set of test images that covers edge cases. |
| 8 | **Accessibility & Compatibility Tester** (AC) | Test | Checks WCAG 2.2 AA accessibility and behavior across browsers and devices (Chrome, Firefox, Safari, mobile, low-memory GPUs). |
| 9 | **Security & Privacy Reviewer** (SP) | Test | Checks upload validation, file-size limits, dependency licenses and supply chain, and the claim that "images never leave the device." |
| 10 | **DevOps / Release Engineer** (DO) | Deploy | Automates GitHub → Hugging Face Space deployment with GitHub Actions, and handles versioning, rollback and model-weight hosting. |
| 11 | **Technical Writer** (TW) | All | Maintains the README, `/docs`, the lab report (method, results, PSNR/SSIM tables) and the user help text. |

---

## 2. Skills and which agents share them

✅ = core skill (the agent owns it) · ◻️ = working knowledge (the agent uses it or reviews it)

| Skill | PL | RA | UX | CV | FE | BP | QA | AC | SP | DO | TW |
|-------|----|----|----|----|----|----|----|----|----|----|----|
| Super-resolution & deblurring theory (ESRGAN, MAXIM, bicubic baseline) | | ✅ | | ✅ | | ◻️ | | | | | ◻️ |
| UpscalerJS API (`upscale`, `patchSize`, `padding`, `progress`, `signal`) | | ◻️ | | ✅ | ✅ | ✅ | ◻️ | | | | |
| TensorFlow.js backends & tensor memory (`tf.tidy`, `dispose`) | | | | ✅ | ◻️ | ✅ | | | | | |
| Image quality metrics (PSNR, SSIM) | | ◻️ | | ✅ | | | ✅ | | | | ◻️ |
| Image formats, canvas & export (PNG/JPG/WebP, Blob, EXIF orientation) | | | | ◻️ | ✅ | ◻️ | ◻️ | | ◻️ | | |
| TypeScript + Vite frontend development | | | | | ✅ | ✅ | ◻️ | | | ◻️ | |
| Web Workers / OffscreenCanvas | | | | | ◻️ | ✅ | | | | | |
| Performance profiling (DevTools, GPU memory, Lighthouse) | | | | | ◻️ | ✅ | ◻️ | ◻️ | | | |
| UI/UX & interaction design (upload, slider, progress) | ◻️ | | ✅ | | ✅ | | | ◻️ | | | |
| Accessibility (WCAG 2.2, keyboard, screen readers) | | | ✅ | | ◻️ | | | ✅ | | | ◻️ |
| Cross-browser & device testing | | | | | ◻️ | ◻️ | ✅ | ✅ | | | |
| Automated testing (Vitest, Playwright, visual regression) | | | | | ◻️ | | ✅ | ◻️ | | ◻️ | |
| Upload validation & web security (CSP, file type/size checks) | | | | | ◻️ | | ◻️ | | ✅ | ◻️ | |
| Open-source licensing (MIT models/libs, dataset terms) | ◻️ | ✅ | | ◻️ | | | | | ✅ | | ◻️ |
| Dependency & supply-chain management (npm, pinned `tfjs ~4.11`) | | | | | ◻️ | | | | ✅ | ✅ | |
| Git / GitHub workflow (branches, PRs, reviews) | ✅ | ◻️ | ◻️ | ◻️ | ✅ | ◻️ | ◻️ | ◻️ | ◻️ | ✅ | ◻️ |
| CI/CD with GitHub Actions | | | | | | | ◻️ | | ◻️ | ✅ | |
| Hugging Face Hub & Spaces (static SDK, LFS, `huggingface_hub`) | ◻️ | ✅ | | ◻️ | | | | | | ✅ | |
| Model-weight hosting & CDN caching (jsDelivr vs self-hosted) | | ◻️ | | ◻️ | | ✅ | | | ◻️ | ✅ | |
| Technical writing & lab reporting | ◻️ | ◻️ | | ◻️ | | | | | | | ✅ |
| Project planning & backlog management | ✅ | | ◻️ | | | | | | | ◻️ | ◻️ |
| Requirements traceability (lab rubric → features → tests) | ✅ | | | | | | ✅ | | | | ✅ |

### Shared skills at a glance

- **Git/GitHub workflow:** every agent (it's the common way all agents hand work to each other).
- **UpscalerJS API:** CV, FE, BP own it; RA, QA know it.
- **TensorFlow.js memory/backends:** CV, BP own it; FE knows it.
- **Image quality metrics:** CV, QA own it; RA, TW know it.
- **Image export & formats:** FE owns it; CV, BP, QA, SP know it.
- **Accessibility:** UX, AC own it; FE, TW know it.
- **Cross-browser testing:** QA, AC own it; FE, BP know it.
- **Hugging Face Spaces:** RA, DO own it; PL, CV know it.
- **Licensing:** RA, SP own it; PL, CV, TW know it.
- **Supply chain / dependencies:** SP, DO own it; FE knows it.
- **Weight hosting & caching:** BP, DO own it; RA, CV, SP know it.
- **Requirements traceability:** PL, QA, TW own it.

---

## 3. Handoffs by phase

1. **Design:** PL defines scope → RA writes the model shortlist → CV picks the defaults → UX produces the wireframes.
2. **Build:** FE builds the app shell and the upload/export features → CV wires the models → BP moves inference into a Worker, adds tiling and cancel, and tunes memory.
3. **Test:** QA runs unit/E2E/metric tests → AC runs the accessibility and device matrix → SP runs the security and license review.
4. **Deploy:** DO publishes to the Hugging Face Space through GitHub Actions → TW updates the README and lab report → PL signs off the release.

## 4. Smallest team (if you need fewer agents)

| Merged agent | Covers |
|--------------|--------|
| Lead & Writer | PL + TW |
| CV/ML Engineer | RA + CV |
| Frontend & Performance Engineer | UX + FE + BP |
| QA & Compliance | QA + AC + SP |
| Release Engineer | DO |

## 5. How the roster is built

- Each role in §1 is a project subagent in `.claude/agents/<agent-name>.md`. Its `skills:` field lists every skill marked ✅ or ◻️ for it in §2.
- Each skill row in §2 is a project skill in `.claude/skills/<skill-name>/SKILL.md`:
  `super-resolution-theory`, `upscalerjs-api`, `tfjs-memory-backends`, `image-quality-metrics`, `image-export-formats`, `typescript-vite-frontend`, `web-workers-offscreencanvas`, `performance-profiling`, `ui-ux-interaction-design`, `accessibility-wcag`, `cross-browser-testing`, `automated-testing`, `upload-validation-security`, `open-source-licensing`, `dependency-supply-chain`, `git-github-workflow`, `github-actions-cicd`, `huggingface-spaces`, `model-weight-hosting`, `technical-writing-lab-report`, `project-planning-backlog`, `requirements-traceability`.
- `CLAUDE.md` explains how the orchestrator runs experts in parallel and passes work between them.
