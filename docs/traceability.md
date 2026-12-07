# Traceability matrix

A row is ✅ only when the feature exists, its test passes, and the doc section exists. ⬜ = not yet. ⏸ = postponed by the user. Plan: `docs/plan.md`; items: `docs/backlog.md`. Evidence = P4 review docs (2026-12-07); "open:" names a fix-round item from `docs/status.md`. Statuses are not changed until the fix round and Dana's local proof are in.
The lab instructions file (`lab-cv-20-instructions`) is not in the repo; lab rows (L1 to L8) are summarised from `knowledge/project-lead/docs/lab-cv-20-requirements.md`.

## User requirements (build request, 2026-12-04)

| Req ID | Requirement | Feature / file | Test | Doc section | Evidence (reviews) | Status |
|---|---|---|---|---|---|---|
| R1 | Upload a pixelated or blurred image | `src/lib/upload.ts`, `src/ui/**` (SR-002, SR-041) | unit `upload.test.ts` (incl. SEC-5 JPEG 25 MP pre-check); e2e `enhance-sample.spec.ts`, `upload-drop-paste.spec.ts` (drop, paste), `upload-reject.spec.ts` | README "Usage" | `docs/design/ux-review-v0.1.md` (verified as designed); `docs/security/review-v0.1.md` B1–B6; `docs/qa/test-results.md` | ⬜ |
| R2 | Enhance resolution in the browser with UpscalerJS 1.0.0 + tfjs 4.11.0 | `src/enhance/registry.ts`, `definitions.ts`, `enhance.worker.ts`, `client.ts` (SR-011, SR-020) | unit `client.test.ts`, `registry.test.ts`; e2e `enhance-sample.spec.ts` | README "Usage"; How it works "The AI step: ESRGAN" | `docs/report/results-v0.1.md`; `docs/qa/test-results.md` | ⬜ |
| R3 | Compare before and after | compare slider bicubic vs AI (SR-041, PL-07) | e2e `enhance-sample.spec.ts` (keyboard), `zoom-error-original-alt.spec.ts` (zoom region, Original layer name); a11y `keyboard.spec.ts` | README "Usage" | `docs/qa/a11y-review-v0.1.md` §3.3 slider; `docs/design/ux-review-v0.1.md`; open: A11Y-102 | ⬜ |
| R4 | Export the enhanced image | `src/lib/export.ts` (SR-003, SR-041) | unit `export.test.ts`; e2e `export.spec.ts` (PNG, JPEG), `export-webp-and-ui.spec.ts` (WebP, WebP fallback message, U-01, U-02) | README "Usage" | `docs/qa/test-results.md` (PNG, JPEG; WebP untested); open: U-02 | ⬜ |
| R5 | Bicubic baseline + PSNR Test mode (cv2.PSNR convention) | `src/lib/bicubic.ts`, `metrics.ts`, `testMode.ts` (SR-010, SR-031) | unit `metrics.test.ts` (38.9226 dB, parity ≤ 0.02 dB), `testMode.test.ts`; e2e `test-mode.spec.ts` | README "Test mode"; How it works "Test mode and PSNR" | `docs/report/results-v0.1.md` (parity with cv2/skimage exact) | ⬜ |
| R6 | "identical (no error)" when MSE = 0 | `formatPsnr` in `metrics.ts` (SR-031) | unit `metrics.test.ts` identical case | README "Test mode" | `docs/qa/test-results.md` (UI branch untested; unit only) | ⬜ |
| R7 | Model-load time and enhance time shown separately | `EnhanceTimings` in `client.ts`; timings UI (SR-020, SR-041) | unit `client.test.ts` (cached → load 0); e2e `enhance-sample.spec.ts` (`time-load`, `time-enhance`) | README "Usage"; How it works "Two timers: model load and enhance"; `docs/perf.md` | `docs/report/results-v0.1.md` timing; `docs/design/ux-review-v0.1.md`; open: Kenji M1 | ⬜ |
| R8 | Honesty warning when longest side < 64 px | `needsHonestyWarning` in `upload.ts`; warning UI (SR-002, SR-041) | unit `upload.test.ts` (63/64 boundary); e2e `honesty-warning.spec.ts` | How it works "Why small images get a warning"; README "Limits and honesty" | `docs/qa/a11y-review-v0.1.md` §3.1 honesty state; `docs/design/ux-review-v0.1.md` | ⬜ |
| R9 | Node 22 | `package.json` engines `>=22.12`; workflows `node-version: 22` (SR-001, SR-085) | CI run (when enabled); local `node -v` in `docs/qa/test-results.md` | README "Requirements", "Run locally" | — | ⬜ |
| R10 | "How it works" page, linked from the app | `how-it-works.html` (SR-050), header nav | e2e `pages.spec.ts`; a11y `axe.spec.ts` | the page itself | `docs/qa/a11y-review-v0.1.md` §3.1; open: A11Y-101 | ⬜ |
| R11 | "Resources" page with every link (official docs, GitHub repo, CourseLabs CV-20 guide + catalog), linked from the app | `resources.html` (SR-051) | e2e `pages.spec.ts` (repo + catalog links present) | the page itself | `docs/qa/a11y-review-v0.1.md` §3.1; open: A11Y-101 | ⬜ |
| R12 | Two sample photos committed, licences verified | `samples/`, `public/samples/` (SR-005) | e2e `enhance-sample.spec.ts` uses both | `docs/assets-sources.md`; Resources | `docs/security/review-v0.1.md` H4; `docs/qa/test-results.md` | ⬜ |
| R13 | Real-browser test with the samples (Playwright Chromium, `--trace off`) | `playwright.config.ts`, `tests/e2e/**` (SR-060) | the e2e run itself (SR-061) | `docs/qa/test-results.md` | `docs/qa/test-results.md` | ⬜ |
| R14 | App runs locally (proof) | build + preview (SR-001, SR-041) | SR-061 local proof; dist checks in `docs/qa/test-results.md` (2026-12-07 section for `f017aa1`: startup JS 12.3 kB gz, no tfjs in main) | README "Run locally"; `docs/qa/test-results.md` | `docs/qa/test-results.md` (build size not yet verified) | ⬜ |
| R15 | README with deploy steps | `README.md` (SR-052) | review by devops-release-engineer | README "Deploy to Hugging Face Space" | — | ⬜ |
| R16 | Deploy workflow prepared, nothing deployed | `.github/workflows/deploy.yml`, `space/README.md` (SR-085) | workflow lint/parse; not run | README "Deploy to Hugging Face Space" | `docs/security/review-v0.1.md` G5; open: SEC-1, SEC-4 | ⬜ |
| R17 | Publicly deployed Space | Space + `deploy.yml` (SR-093) | smoke test after deploy | README live link | — | ⏸ |
| R18 | Images never leave the device; no external requests | self-hosted weights (PL-02), CSP (SR-080) | e2e `offline.spec.ts` (only 127.0.0.1); `security-and-samples.spec.ts` (E1/W-3, A4) | How it works "Your image stays on your device"; `docs/security/csp.md` | `docs/security/review-v0.1.md` §1, E1–E3; decision SEC-3 (2026-12-07) | ⬜ |
| R19 | Every expert has a real role; peer reviews in parallel; report of who did what and every handoff | plan §6, `docs/handoff-log.md` | review reports (P4) | `docs/build-report.md` (SR-053) | `docs/handoff-log.md`; the four P4 review docs | ⬜ |
| R20 | Everything pushed to `main` | orchestrator commit + push (P5) | `git log origin/main` | `docs/build-report.md` | — | ⬜ |

## Lab lessons (CourseLabs "Computer Vision 20: Super Resolution")

| Req ID | Requirement (lab lesson, summarised) | Feature / file | Test | Doc section | Evidence (reviews) | Status |
|---|---|---|---|---|---|---|
| L1 | Bicubic is the honest baseline every model must beat | `bicubic.ts`; bicubic side of the compare slider; bicubic row first in Test mode | unit `bicubic.test.ts` (≤ 1 vs cv2 INTER_CUBIC); e2e `test-mode.spec.ts` | How it works "The baseline: bicubic" | `docs/report/results-v0.1.md` | ⬜ |
| L2 | Models differ in speed and size; choose for the job | Quality Fast/Balanced = slim/medium with download size (SR-011, SR-041) | unit `registry.test.ts` (sizes from disk) | How it works "The AI step: ESRGAN" | — | ⬜ |
| L3 | Sharper is not closer: score with PSNR (cv2.PSNR, MAX 255, all channels) | `metrics.ts` | unit `metrics.test.ts` golden + parity | README "Test mode"; How it works "Test mode and PSNR" | `docs/report/results-v0.1.md` | ⬜ |
| L4 | Time model load and upsample separately | `EnhanceTimings` (`loadMs`, `warmupMs`, `enhanceMs`) | unit `client.test.ts`; e2e timings visible | How it works "Two timers: model load and enhance"; `docs/perf.md` | `docs/report/results-v0.1.md` timing; open: Kenji M1 | ⬜ |
| L5 | Benchmark on a bicubic-shrunk crop that divides by the scale | `testMode.ts` `cropToMultiple`, `prepareTestCase` | unit `testMode.test.ts`; e2e `test-mode.spec.ts` | README "Test mode" | `docs/report/results-v0.1.md` | ⬜ |
| L6 | On tiny inputs a network invents detail | honesty warning (< 64 px) | e2e `honesty-warning.spec.ts` | How it works "Why small images get a warning" | `docs/qa/a11y-review-v0.1.md` §3.1 | ⬜ |
| L7 | Evidence-consistent shortlist instead of "enhance and read" | Not implemented (out of scope, Option A) | none | How it works "What the app does not claim" | — | ⬜ (doc only) |
| L8 | Do not hand over an enhanced image as evidence | export name `_enhanced_<scale>x`; warning copy | e2e `export.spec.ts` (filename) | How it works "What the app does not claim"; README "Limits and honesty" | — | ⬜ |

## Decisions

| Req ID | Decision | Feature / file | Test | Doc section | Evidence (reviews) | Status |
|---|---|---|---|---|---|---|
| D1 | tfjs pinned 4.11.0, upscaler 1.0.0 | `package.json`, lockfile | `npm ls @tensorflow/tfjs` single 4.11.0 (CI + local proof) | README "Pinned stack" | `docs/security/review-v0.1.md` G2 | ⬜ |
| D2 | Static HF Space, browser-only inference | `vite.config.ts` `base: './'`; `space/README.md` | e2e under preview; deploy smoke later | README "Deploy to Hugging Face Space" | — | ⬜ |
| D3 | Option A (bicubic + PSNR Test mode, split timing, honesty warning) | see R5 to R8 | see R5 to R8 | How it works | — | ⬜ |
| D4 | BlueOak-1.0.0 approved | `THIRD_PARTY_NOTICES.md` | security review | `THIRD_PARTY_NOTICES.md` | `docs/security/review-v0.1.md` H1; open: SEC-1, SEC-2 (H2) | ⬜ |
| PL-01 | Ship slim + medium at x2/x3/x4 only | `registry.ts`, `copy-models.mjs` | unit `registry.test.ts` (6 entries) | How it works "The AI step: ESRGAN" | — | ⬜ |
| PL-02 | Self-hosted weights, no CDN | `scripts/copy-models.mjs`, `modelPath` | e2e `offline.spec.ts` | README "What it does"; How it works "Your image stays on your device" | `docs/security/review-v0.1.md` E1, E2, G4 | ⬜ |
| PL-03 | Separate static pages | `how-it-works.html`, `resources.html`, `vite.config.ts` inputs | e2e `pages.spec.ts`; `dist/` contains both | README "Docs" | — | ⬜ |
| PL-04 | Sample photos from scikit-image (licence verified) | `samples/`, `public/samples/` | e2e uses both | `docs/assets-sources.md` | `docs/security/review-v0.1.md` H4 | ⬜ |
| PL-06 | Upload limits 20 MB / 25 MP, magic bytes, no SVG | `upload.ts` | unit `upload.test.ts` (incl. SEC-5 JPEG 25 MP pre-check) + e2e `upload-reject.spec.ts`, `upload-drop-paste.spec.ts` | README "Limits and honesty" | `docs/security/review-v0.1.md` B1–B5; open: SEC-5 | ⬜ |
| D-FUT | Thick, MAXIM, lab models deferred | SR-090, SR-091 | none | README "Limits and honesty" (to add: "Not yet included") | — | deferred |
