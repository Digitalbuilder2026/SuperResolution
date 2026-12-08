# Backlog

Source of truth for work items. Plan and interfaces: `docs/plan.md`. Format: one owner, reviewers, milestone, status, phase (P1 to P5 from the plan), parallel group, acceptance criteria.
Milestones: M1 Baseline, M2 AI, M3 Quality, M4 Polish. The v0.1 build covers parts of M1 to M3; deploy is postponed by the user.
Parallel groups: items with the same group run in the same orchestrator turn.

## Phase P1: Foundations (group P1, all in parallel)

### SR-001 Project scaffold, config and scripts
Owner: frontend-engineer · Reviewers: qa-test-engineer, security-privacy-reviewer · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.worker.json`, `tsconfig.node.json`, `.gitignore`, minimal `index.html` + `src/main.ts` + `src/styles/base.css` placeholders.
Acceptance:
1. devDeps installed with `npm i -D --save-exact`: `@playwright/test@1.63.0` (PL-05), and current `vite`, `typescript`, `vitest`, `@axe-core/playwright`, `@types/node`. Runtime deps unchanged; `npm ls @tensorflow/tfjs` shows a single 4.11.0.
2. All 9 scripts of plan §7 exist exactly; `engines.node` stays `>=22.12`.
3. `vite.config.ts`: `base: './'`, multi-page inputs `index.html`, `how-it-works.html`, `resources.html`; `worker: { format: 'es' }`; vitest `include: ['tests/unit/**/*.test.ts']`. Missing static pages in P1 must not break `npm test` (only `vite build` needs them).
4. `.gitignore` adds `public/models/`, `test-results/`, `playwright-report/`, `coverage/`.
5. Report lists the installed devDep versions for `docs/decisions.md`.

### SR-002 Upload validation, decode and honesty rule
Owner: frontend-engineer · Reviewers: security-privacy-reviewer, qa-test-engineer · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `src/lib/upload.ts`, `tests/unit/upload.test.ts`. Decision: PL-06; user decision 64 px.
Acceptance:
1. Implements plan §4.7 `upload.ts` exactly (port of `knowledge/frontend-engineer/examples/upload-validation/`).
2. Unit tests: four magic-byte formats, SVG renamed `.png` rejected, lying MIME ignored, 20 MB and 25 MP boundaries, `validateFile` reads only 512 bytes.
3. `needsHonestyWarning`: 63×10 → true, 64×10 → false, 10×63 → true, 64×64 → false.

### SR-003 Export and formatting helpers
Owner: frontend-engineer · Reviewers: qa-test-engineer · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `src/lib/export.ts`, `src/lib/format.ts`, `tests/unit/export.test.ts`, `tests/unit/format.test.ts`.
Acceptance: plan §4.7 signatures; `exportFileName('cat photo.final.PNG', 4, 'image/png') === 'cat photo.final_enhanced_4x.png'`, JPEG → `.jpg`, fallback type read from `blob.type`; JPEG drawn on white; `formatMs(840) === '840 ms'`, `formatMs(2400) === '2.4 s'`; `formatBytes(2_831_155) === '2.7 MB'`.

### SR-010 Shared image type, bicubic baseline
Owner: cv-ml-engineer · Reviewers: qa-test-engineer, browser-performance-engineer · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `src/lib/image.ts`, `src/lib/bicubic.ts`, `tests/unit/bicubic.test.ts`, `tests/fixtures/golden/bicubic*.json`. Traceability: L1, L5.
Acceptance: plan §4.1 and §4.6; `resizeBicubic` matches `cv2.resize(INTER_CUBIC)` (OpenCV 4.10.0 in the venv) with max abs pixel difference ≤ 1 on a committed golden case; `degradeThenRestore` throws when size does not divide by the scale.

### SR-011 Model registry and definitions
Owner: cv-ml-engineer · Reviewers: browser-performance-engineer, qa-test-engineer · Milestone: M2 · Status: done · Phase: P1 · Group: P1
Files: `src/enhance/registry.ts`, `src/enhance/definitions.ts`, `tests/unit/registry.test.ts`. Decision: PL-01.
Acceptance:
1. Exactly 6 entries: esrgan-slim and esrgan-medium × x2, x3, x4; no thick, no MAXIM, no x8.
2. `downloadBytes` equals the summed size of `model.json` + shards under `node_modules/@upscalerjs/<pkg>/models/x<n>/` (the test computes it from disk).
3. `registry.ts` imports nothing from `@tensorflow/tfjs`, `upscaler` or `@upscalerjs/*` (test greps the source).
4. `definitions.ts` returns a definition for every id via dynamic import; `patchSize`, `padding`, `maxInputEdge` chosen and justified in the report.

### SR-031 Metrics and Test mode math (lab convention)
Owner: cv-ml-engineer · Reviewers: qa-test-engineer, frontend-engineer · Milestone: M3 · Status: done · Phase: P1 · Group: P1
Files: `src/lib/metrics.ts`, `src/lib/testMode.ts`, `tests/unit/metrics.test.ts`, `tests/unit/testMode.test.ts`, `tests/fixtures/golden/metrics*.json`. Decision: Option A; "identical (no error)". Traceability: R5, L3, L5.
Acceptance:
1. 2×2 golden: one R value off by 10 → MSE 8.333333, PSNR 38.9226 dB (±0.0001).
2. Identical images → `mse === 0`, `psnr` 361.20 (±0.01), `formatPsnr` → `identical (no error)`; `rowsToCsv` keeps 361.20.
3. Alpha ignored; size mismatch throws.
4. Parity: on 3 committed crops our PSNR is within 0.02 dB of `cv2.PSNR`, SSIM within 0.001 of skimage (values committed as JSON from the venv).
5. `scoreTestCase` returns the bicubic row first, always; `cropToMultiple` output divides by the scale and is ≤ 256 px.

### SR-020 Worker protocol, worker and client
Owner: browser-performance-engineer · Reviewers: cv-ml-engineer, security-privacy-reviewer · Milestone: M2 · Status: done · Phase: P1 · Group: P1
Files: `src/enhance/messages.ts`, `src/enhance/enhance.worker.ts`, `src/enhance/client.ts`, `tests/unit/messages.test.ts`, `tests/unit/client.test.ts`. Traceability: R2, L4.
Acceptance:
1. Plan §4.4 and §4.5 exactly; worker rules in §4.4 all implemented.
2. `client.test.ts` with a fake Worker: load-then-enhance sequence, `cached` second run gives `loadMs 0`, cancel rejects with `EnhanceCancelledError`, worker `error` rejects with `EnhanceError` carrying the code, input buffer copied before transfer.
3. A Chromium smoke run (BP's own harness, scratchpad, not committed) of the worker with esrgan-slim x2 from local weights shows backend, `loadMs`, `warmupMs`, `enhanceMs`, and `numTensors` back at baseline after done and after abort. Output pasted in the report.

### SR-021 Self-hosted model weights
Owner: browser-performance-engineer · Reviewers: devops-release-engineer, security-privacy-reviewer · Milestone: M2 · Status: done · Phase: P1 · Group: P1
Files: `scripts/copy-models.mjs`. Decision: PL-02.
Acceptance: copies exactly the 6 model folders to `public/models/<pkg>/x<n>/`; idempotent; fails loudly if a source is missing; prints total MB; no network.

### SR-040 Wireframes and copy deck
Owner: ux-ui-designer · Reviewers: frontend-engineer, accessibility-compat-tester · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `docs/design/wireframes.md`, `docs/design/copy.md`.
Acceptance: covers states S0 to S9 of `knowledge/ux-ui-designer/examples/enhance-flow-screen-states.md` adapted to v0.1 (no Blurry mode, no Best, no 8×, samples row, Test mode table, separate timings, header nav per plan §5.3); every visible string and accessible name of plan §5.1 is in `copy.md`; honesty warning text and trigger (longest side < 64 px); error copy for every `RejectReason` and `WorkerErrorCode`; limits 20 MB / 25 MP.

### SR-005 Sample photos and licences
Owner: research-analyst · Reviewers: security-privacy-reviewer, technical-writer · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `samples/<name>.png` (2 originals), `public/samples/<name>-128.png` (2), `scripts/make-samples.py`, `docs/assets-sources.md`. Decision: PL-04.
Acceptance: licence of each image cited from scikit-image's own documentation (URL + quote + retrieval date); only CC0 / public domain / permissive; derived versions made with `cv2.INTER_AREA` to longest side 128 px, reproducible by the script; each original ≤ 1 MB.

### SR-006 Third-party notices
Owner: research-analyst · Reviewers: security-privacy-reviewer · Milestone: M4 · Status: done · Phase: P1 · Group: P1
Files: `THIRD_PARTY_NOTICES.md`.
Acceptance: every production dependency with licence (from `npx license-checker --production --summary` or `npm ls --all --omit=dev` + package.json fields), incl. BlueOak-1.0.0 `graceful-fs`; model weights' terms from each `@upscalerjs/*` package; sample images; ESRGAN paper citation.

### SR-050 How it works page
Owner: technical-writer · Reviewers: research-analyst, ux-ui-designer · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `how-it-works.html`. Decision: PL-03.
Acceptance: static HTML using plan §5.3 header and `src/styles/base.css`; plain words, short sections: upload stays on device, bicubic baseline, ESRGAN slim/medium in a worker (TF.js WebGL), why load and enhance are timed separately, Test mode and the PSNR convention, why tiny images get a warning; ≤ 600 words; no JavaScript; links only to `resources.html` for sources.

### SR-051 Resources page
Owner: technical-writer · Reviewers: research-analyst, project-lead · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `resources.html`.
Acceptance: lists every link the project relies on, grouped: project (GitHub repo https://github.com/Digitalbuilder2026/SuperResolution); guide (CourseLabs "Computer Vision 20: Super Resolution", catalog https://courselabs.io/catalog); libraries and official docs (UpscalerJS, TensorFlow.js, Vite, Playwright, Vitest, Hugging Face static Spaces, MDN canvas/toBlob and Web Workers, WCAG 2.2, OpenCV `cv::PSNR`, scikit-image data and SSIM); models and papers (ESRGAN Wang et al. 2018, UpscalerJS model pages); sample-image sources (from `docs/assets-sources.md` once SR-005 lands). Every URL taken from an official source (Firecrawl allowed); external links `rel="noopener noreferrer"`.

### SR-060 Playwright config, fixtures and e2e specs
Owner: qa-test-engineer · Reviewers: accessibility-compat-tester, frontend-engineer · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `playwright.config.ts`, `scripts/make-fixtures.mjs`, `tests/fixtures/*` (generated: 48×40 PNG, 1×1 PNG, SVG-as-png, empty file), `tests/e2e/*.spec.ts` (the 9 specs of plan §7).
Acceptance: config as plan §7; specs use only the locators of plan §5.1; downloads asserted by content; a request listener fails any host other than 127.0.0.1:4173; no `waitForTimeout`. Specs are expected to fail until P2; `npx playwright test --list` works in P1.

### SR-070 Accessibility checklist and axe spec
Owner: accessibility-compat-tester · Reviewers: qa-test-engineer · Milestone: M4 · Status: done · Phase: P1 · Group: P1
Files: `docs/qa/a11y-checklist.md`, `tests/a11y/axe.spec.ts`, `tests/a11y/keyboard.spec.ts`.
Acceptance: axe (WCAG 2.2 A/AA tags) on `index.html` (empty and done states), `how-it-works.html`, `resources.html`; keyboard: every control reachable, slider ←/→/Home/End, focus visible, status announcements present. Uses the same `playwright.config.ts` (QA adds `tests/a11y` to `testDir`/projects on AC's request).

### SR-080 Security spec: CSP and threat checklist
Owner: security-privacy-reviewer · Reviewers: frontend-engineer, devops-release-engineer · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `docs/security/csp.md`.
Acceptance: exact CSP string for the three pages, how it is applied in build vs dev, why each directive; threat checklist for P4 (upload, object URLs, `innerHTML` ban, no external requests, worker, supply chain `npm audit --omit=dev`, licences).

### SR-085 CI and deploy workflows, Space card
Owner: devops-release-engineer · Reviewers: security-privacy-reviewer, qa-test-engineer · Milestone: M1 · Status: done · Phase: P1 · Group: P1
Files: `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `space/README.md`.
Acceptance: Node **22** (not 20 as in the knowledge examples); CI = `npm ci`, `npm ls @tensorflow/tfjs`, `npm run typecheck`, `npm test`, `npm run build`, `npx playwright install --with-deps chromium`, `npm run e2e`, `npm audit --omit=dev --audit-level=high`; `permissions: contents: read`. Deploy = `workflow_dispatch` only, fails early if `HF_TOKEN` missing or the Space does not exist, uploads `dist/` + `space/README.md` with `hf upload` (huggingface_hub 2.6.0), smoke test against `https://digitalbuilder2026-superresolution.hf.space`. Workflows validated locally (e.g. `actionlint` if installable, else YAML parse) and **not run** against the Hub.

## Phase P2: Integration (group P2, parallel)

### SR-041 App UI: upload, controls, enhance, compare, timings, warning, Test mode, export
Owner: frontend-engineer · Reviewers: ux-ui-designer, accessibility-compat-tester, security-privacy-reviewer, qa-test-engineer · Milestone: M1–M3 · Status: done (QA gate PASS 1–10 on `f017aa1`) · Phase: P2 · Group: P2
Files: `index.html`, `src/main.ts`, `src/ui/**`, `src/styles/**`.
Depends on: SR-001..003, SR-010, SR-011, SR-020, SR-021, SR-031, SR-040, SR-005, SR-080.
Acceptance:
1. Flow of `docs/design/wireframes.md`; every string from `docs/design/copy.md`; locators of plan §5.1.
2. Upload by picker, drop and paste; two sample buttons load `public/samples/*`.
3. Enhance through `EnhanceClient` only (no tfjs on the main thread; tfjs lands only in the worker chunk); progress + Cancel.
4. Timings: "Model load" and "Enhance" shown as two separate values; "(cached)" on the second run.
5. Honesty warning shown iff `needsHonestyWarning`.
6. Compare slider bicubic vs AI (PL-07), keyboard ←/→/Home/End, `aria-valuenow`.
7. Test mode table: bicubic row + model row, PSNR via `formatPsnr`, SSIM, enhance time; "identical (no error)" for MSE = 0.
8. Export PNG/JPEG/WebP with quality for lossy; WebP fallback message.
9. CSP meta from `docs/security/csp.md` on all three pages; header nav of plan §5.3 on `index.html`.
10. `npm run build` passes; startup JS (before first Enhance) < 200 kB gzip.

### SR-052 README (run, use, deploy steps)
Owner: technical-writer · Reviewers: devops-release-engineer, project-lead · Milestone: M1 · Status: done · Phase: P2 · Group: P2
Files: `README.md`.
Acceptance: sections of plan §8; commands copied from plan §7 and checked against `package.json`; deploy steps from `.github/workflows/deploy.yml` and `space/README.md`, clearly marked "not yet deployed (postponed)"; links to How it works and Resources.

## Phase P3: Local proof (group P3, parallel)

### SR-061 Local proof run
Owner: qa-test-engineer · Reviewers: project-lead · Milestone: M1 · Status: done (re-run on `f017aa1`, `docs/qa/test-results.md`) · Phase: P3 · Group: P3
Files: `docs/qa/test-results.md`.
Acceptance: plan §7 commands from a clean `npm ci`, verbatim output summary (counts, durations, Chromium version), all unit + e2e green, two sample photos used; failures routed to owners with file and line.

### SR-071 Accessibility run
Owner: accessibility-compat-tester · Reviewers: qa-test-engineer · Milestone: M4 · Status: done (evidence in `docs/qa/a11y-review-v0.1.md` §3 and §6, not a separate `a11y-results.md`) · Phase: P3 · Group: P3
Files: `docs/qa/a11y-results.md`.
Acceptance: axe 0 serious/critical on three pages; keyboard spec green; findings with WCAG SC numbers.

### SR-022 Performance note on the real build
Owner: browser-performance-engineer · Reviewers: cv-ml-engineer · Milestone: M2 · Status: done · Phase: P3 · Group: P3
Files: `docs/perf.md`.
Acceptance: load / warmup / enhance per shipped model at 2× on a 128 px sample in the built app (headless Chromium, labelled SwiftShader, not a benchmark); tensor count back at baseline; startup bundle sizes.

## Phase P4: Peer review and fixes (group P4, all reviews in parallel)

### SR-081 Security review v0.1
Owner: security-privacy-reviewer · Reviewers: project-lead · Milestone: M4 · Status: done ("not blocked", `docs/security/review-v0.1.md` §6) · Phase: P4 · Group: P4
Files: `docs/security/review-v0.1.md`.
Acceptance: checklist from SR-080 executed on the built app and source; no open High/Critical; licences of deps, weights, samples confirmed.

### SR-094 Peer review round (all pairs of plan §6)
Owner: orchestrator routes; each reviewer owns its findings · Milestone: M4 · Status: done · Phase: P4 · Group: P4
All pairs of plan §6 run as one parallel group. Each reviewer's findings go in its report; owners fix in a second parallel group; reviewers re-check only failed items. Gate items: SR-061 (QA), SR-081 (Security), SR-071 (Accessibility).

## Phase P5: Final

### SR-053 Build report (who did what, every handoff)
Owner: technical-writer · Reviewers: project-lead · Milestone: M4 · Status: done (`0049adc`; reviewed by project-lead 2026-12-07) · Phase: P5
Files: `docs/build-report.md`. Input: `docs/handoff-log.md` (orchestrator) and every expert report.
Acceptance: table per expert (role, items, files, reviewer of what); every handoff in order; gates and results; open items.

### SR-095 Sign-off v0.1
Owner: project-lead · Reviewers: none (user is informed) · Milestone: M1 · Status: signed off 2026-12-07 (R19, R20 ✅); condition 3 (E4) met 2026-12-08 with the LIVE-1 exception; deploy sign-off final when SR-093 closes; condition 4 closed 2026-12-08: rule unchanged (upload's longest side < 64 px), no work (`docs/decisions.md`) · Phase: P5
Files: `docs/traceability.md`, `docs/status.md`.
Acceptance: every non-deploy traceability row ✅ (feature + passing test + doc); deploy rows ⏸ (postponed by user); then the orchestrator commits and pushes to `main`.

## Deferred (not in v0.1)

### SR-090 "Best" quality with esrgan-thick
Owner: cv-ml-engineer · Reviewers: browser-performance-engineer · Milestone: M2 · Status: deferred
Acceptance (when picked up): one registry entry per scale + copy rule; about 28 MB per scale; perf note on real GPU before shipping. Revisit: user asks, or after v0.1 deploy.

### SR-091 Blurry mode with MAXIM deblurring
Owner: cv-ml-engineer · Reviewers: browser-performance-engineer, ux-ui-designer · Milestone: M3 · Status: deferred
Acceptance (when picked up): about 117 MB weights (model.json alone 27 MB) self-hosted or on an HF model repo, download warning in UI, memory check on a real GPU. Revisit: user asks for true deblurring.

### SR-092 Lab report
Owner: technical-writer · Reviewers: cv-ml-engineer, project-lead · Milestone: M4 · Status: done for v0.1 (draft with SwiftShader timings; update after the real-GPU pass)
Files: `docs/report/lab-report.md`. Structure per `technical-writing-lab-report` skill.

### SR-093 Deploy to the Space
Owner: devops-release-engineer · Reviewers: security-privacy-reviewer, qa-test-engineer · Milestone: M1 · Status: review (live at `aaf2094`; one redeploy needed, decision 2026-12-08) · Traceability: R17, D2
Done so far: Space created, `HF_TOKEN` added by the user; `aaf2094` live at https://digitalbuilder2026-superresolution.static.hf.space; Dana's live check PASS (`docs/qa/test-results.md` "Live Space check (2026-12-08)"); E4 NOT BLOCKED with the LIVE-1 exception (`docs/security/review-v0.1.md` §7, `docs/security/csp.md` §1.6). Smoke-test fixes: static host from the Hub API (`aaf2094`), 15-minute poll with per-attempt logging (`5f48c8d`). Deploy runs #1–#3 (47983083011, 47984578496, 47987214875) all ended `failure` in the smoke step.
Acceptance (to close): 1. CI `success` on the deployed commit. 2. A `Deploy to Hugging Face Space` run of `main` at or after `c7c62bd` ends `success`, smoke step included. 3. Live `/version.txt` = that commit SHA. 4. Live `how-it-works.html` no longer says models come from "the same site as the page" (SEC-17). 5. `curl -sI` on one `.bin` shard: 302 target host still ends in `.hf.co` (LIVE-1 scope), every other file 200 from the Space origin. Then R17 ✅ and project-lead gives final sign-off.

### SR-098 Post-deploy host check (SEC-18)
Owner: devops-release-engineer · Reviewers: security-privacy-reviewer, qa-test-engineer · Milestone: M1 (v0.1.x) · Status: todo (optional; not a release gate) · Parallel group: independent of SR-093's redeploy, can follow it
Files: `.github/workflows/deploy.yml` (new step after the smoke test) or `scripts/check-live-hosts.mjs`. Must not change the e2e guard in `tests/e2e/helpers.ts`.
Acceptance: 1. After the smoke test, request every file listed in `dist/` (including the 6 shards in `docs/weights.lock`) on the live host with redirects **not** followed. 2. PASS only if each answers 200 from the Space origin, except `/models/.../*.bin` paths in `docs/weights.lock`, which may answer 302 to an `https:` URL whose host ends in `.hf.co` (csp.md §1.6 rule 3). 3. Any other status, any other redirect, or a redirect to any other host (including `huggingface.co`) fails the job with the path and host in the log. 4. Optional: follow the 6 shard redirects and compare SHA-256 with `docs/weights.lock`. 5. Proven once by a forced-failure test (e.g. a temporary fake host rule) and once green on the live Space.

### SR-096 Mouse drag-to-pan on the zoomed stage (A11Y-110)
Owner: frontend-engineer · Reviewers: accessibility-compat-tester, ux-ui-designer · Milestone: M4 · Status: deferred (v0.2, decision 2026-12-07)
Files: `src/ui/result.ts`, `tests/a11y/keyboard.spec.ts`. Acceptance (when picked up): with Zoom on, a mouse drag that starts away from the divider pans `.stage-scroll` (scrollLeft changes) and leaves the divider value unchanged; drag on the grip still moves the divider; keyboard, wheel and touch paths unchanged; wireframes §5.1/§6 drop "planned v0.2". Do together with A11Y-108 and A11Y-109 (same stage code).

### SR-097 Cross-browser, real-device, GPU and screen-reader pass
Owner: accessibility-compat-tester · Reviewers: browser-performance-engineer, qa-test-engineer · Milestone: M4 · Status: deferred (needs devices not available here)
Acceptance (when picked up): Firefox, Safari/WebKit and one Android + one iOS phone run the sample journey (upload, 2x/4x, compare incl. touch pan, export incl. real-Safari WebP fallback); a real-GPU timing pass decides the provisional `maxInputEdge` caps and the slim 4x 512 px budgets (`docs/perf.md`); NVDA and VoiceOver pass decides A11Y-104 and A11Y-107; results recorded with browser/OS/GPU versions.
