# QA test results: local proof run (SR-061, P3)

Owner: Dana (qa-test-engineer) · Date: 2026-12-07 · Commit: `fc40349` (UI at `a66ff96`). The working tree also held other experts' uncommitted edits to `src/enhance/*`, `tsconfig*.json` and a new `bicubic*.ts` while this ran, so the results are for "fc40349 plus those edits", not for a clean commit. Re-run on the final commit before release.

## Environment
- Google Chrome for Testing 158.0.8127.88 (preinstalled chromium-1243), headless, Linux, one Playwright worker, `--trace off`.
- Software WebGL (SwiftShader), no GPU. **Timings are not benchmarks.**
- App served by the shared `vite preview` build at http://127.0.0.1:4173 (not rebuilt by QA). Not a clean `npm ci` run: the existing `node_modules` was used.

## Commands
| Command | Result |
|---|---|
| `npm run typecheck` | pass (app + worker tsconfig, 0 errors) |
| `npx vitest run` | pass: 10 files, 97 tests, 0 failed, 0.9 s |
| `npm ls @tensorflow/tfjs` | single `4.11.0` (upscaler, maxim-deblurring: "deduped") |
| `npx playwright test --trace off` | pass: **36 passed, 0 failed, 0 skipped**, 4.9 min |

## Specs
| Spec | Tests | Covers |
|---|---|---|
| `tests/e2e/cancel.spec.ts` | 1 | Cancel 4x Balanced, then 2x works (helpers race fixed) |
| `tests/e2e/enhance-sample.spec.ts` | 2 | 2x size, timings, "(cached)" on run 2, upload path, slider keys |
| `tests/e2e/export.spec.ts` | 2 | PNG + JPEG name, magic bytes, IHDR/SOF size |
| `tests/e2e/honesty-warning.spec.ts` | 2 | warning iff longest side < 64 px |
| `tests/e2e/offline.spec.ts` | 1 | only 127.0.0.1:4173 contacted, `/models/` fetched |
| `tests/e2e/pages.spec.ts` | 2 | header nav, resources links |
| `tests/e2e/test-mode.spec.ts` | 1 | bicubic + model rows with dB |
| `tests/e2e/upload-reject.spec.ts` | 3 | SVG as .png, zero-byte, sniffed bytes |
| `tests/e2e/security-and-samples.spec.ts` (new) | 5 | E1/W-3 and A4 journey; both samples x (button, file) x (2x, 4x) with PNG export |
| `tests/a11y/*` (Sam) | 17 | axe (light/dark, states), keyboard, slider |
| Auto fixture in `helpers.ts` | all e2e | fails any request outside 127.0.0.1:4173 |

Security items (docs/security/csp.md): **E1/W-3** pass (host set equals `{127.0.0.1:4173}` and a `/models/.../model.json` request was seen, during upload, 2x, 4x, Test mode, export). **A4** pass (0 `securitypolicyviolation` events via an init-script listener, 0 console/pageerror messages matching "Content Security Policy"). Caveat: Playwright's request event is trusted to include the worker's fetches, which the model.json assertion confirms.

## Two-sample results (Chromium, SwiftShader)
Both samples are 128 x 85 px. Via button and via file upload, each at 2x and 4x: result size = input x scale (256x170, 512x340) and the exported PNG has the agreed name (`<stem>_enhanced_<n>x.png`), PNG signature and matching IHDR size. All 4 combinations passed.

Test mode, esrgan Fast 2x (one run each, `docs/qa/screenshots` are from the 2x runs):
| Sample | Test-mode crop | Model load | Enhance | Bicubic PSNR / SSIM | AI Fast 2x PSNR / SSIM |
|---|---|---|---|---|---|
| chelsea-128 | 128 x 84 | 2.8 s | 1.7 s | 32.02 dB / 0.9152 | 31.42 dB / 0.9024 |
| coffee-128 | 128 x 84 | 2.8 s | 1.7 s | 28.60 dB / 0.8932 | 27.62 dB / 0.8598 |

The AI model scores slightly lower than bicubic on PSNR/SSIM on both samples. This matches the expectation in the image-quality-metrics skill (ESRGAN looks sharper but can lose PSNR); report it, do not hide it. In Test mode the result is the 128x84 crop (shrunk 2x, restored), not 256x170, by design (basis line in UI).

Screenshots (stage element, deviceScaleFactor 1, all under 300 KB), regenerated on every run of the new spec:
`docs/qa/screenshots/chelsea-128-before.png`, `chelsea-128-after-2x.png`, `coffee-128-before.png`, `coffee-128-after-2x.png`. Visually checked: the after image is a clean 2x with no tile seams or colour shift.

## Not verified
- Firefox, WebKit/Safari, Edge, Android/iOS emulation and real devices (config has Chromium only).
- Real GPU WebGL; any performance claim (SwiftShader).
- Drag-and-drop and paste upload (SR-041 #2): no spec drives them; only picker and sample buttons are covered.
- 3x scale, WebP export and the WebP-fallback message, the JPEG/WebP quality slider, "identical (no error)" UI path (unit-covered only).
- Startup JS < 200 kB gzip (SR-041 #10) and `npm run build` (not run: shared dist/ must not be rebuilt); tfjs absent from the main thread was not measured.
- Visual regression (`toHaveScreenshot`) baselines: none exist.
- Tensor-count-at-baseline (F4) in the browser: not asserted by any e2e.
- Clean `npm ci` run; the CI workflow itself.

## QA gate verdict: SR-041 and SR-060
| SR-041 criterion | Verdict | Evidence |
|---|---|---|
| 1 Wireframe flow, copy, locators | PASS (partial: copy not diffed string by string) | all specs use plan locators |
| 2 Upload by picker, drop, paste, 2 samples | PARTIAL | picker and samples pass; drop and paste untested |
| 3 EnhanceClient only, progress + Cancel | PASS for Cancel; "no tfjs on main thread" not verified by QA | cancel.spec |
| 4 Timings separate, "(cached)" on run 2 | PASS | enhance-sample.spec |
| 5 Honesty warning iff needed | PASS | honesty-warning.spec |
| 6 Slider vs bicubic, keys, aria-valuenow | PASS | enhance-sample, keyboard.spec |
| 7 Test-mode table, "identical" for MSE 0 | PASS (identical branch unit-only) | test-mode.spec |
| 8 Export PNG/JPEG/WebP, WebP fallback | PARTIAL | PNG, JPEG pass; WebP and fallback untested |
| 9 CSP on all pages, header nav | PASS for index at runtime (A4); docs pages' CSP not asserted by QA | security-and-samples, pages.spec |
| 10 Build passes, startup JS < 200 kB gz | NOT VERIFIED | build not run (shared dist/) |

SR-060: config and 9+ specs exist and pass, request guard present, downloads asserted by content, no `waitForTimeout` added. **Verdict: PASS with conditions.** Gate is green for the Chromium local proof; SR-041 can be signed off only after #2 (drop/paste), #8 (WebP) and #10 (build + gzip size) are verified or the Project Lead accepts them as gaps.
