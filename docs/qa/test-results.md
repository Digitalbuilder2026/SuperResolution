# QA test results: local proof run (SR-061, P3)

> **Newer run:** see the section "2026-12-07 re-run on `f017aa1` (P4 fix round, wave 2 row 17)" at the end of this file. The sections above are the earlier `fc40349` proof and are kept as history.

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

---

## 2026-12-07 re-run on `f017aa1` (P4 fix round, wave 2 row 17)

Owner: Dana (qa-test-engineer). Tree: `main` at `f685aa0` (a docs-only commit on top of `f017aa1`); `dist/` built by the orchestrator at 15:11:30 from the `f017aa1` sources and served by the shared `vite preview` at http://127.0.0.1:4173 (QA did **not** rebuild or restart it). Same environment as above (Chrome for Testing, SwiftShader, one worker, `--trace off`). Not a clean `npm ci` run.

### Gate results
| Check | Result |
|---|---|
| `npm run typecheck` | pass, exit 0 (app + worker tsconfig) |
| `npx vitest run` | pass: 11 files, **127 tests**, 0 failed, 0.8 s |
| `npm ls @tensorflow/tfjs` | single `4.11.0` (upscaler, maxim-deblurring: "deduped") |
| CSP `<meta>` first in `<head>` (before `<meta charset>`) | pass on `dist/index.html`, `how-it-works.html`, `resources.html` |
| `dist/THIRD_PARTY_NOTICES.md` and `dist/LICENSE` | present; `cmp` equals the root files; notices contain "TERMS AND CONDITIONS FOR USE" (line 304). `dist/LICENSE` is the MIT text, so that phrase is only in the notices, which is what `ci.yml` and `deploy.yml` grep |
| Startup `main-BEGNPmKZ.js` | 34,139 B raw, **12,255 B gzip** (12.3 kB, budget < 200 kB). Plus CSS 2.6 kB gz and HTML 3.5 kB gz. `main` has no static `import` of another chunk |
| tfjs not in the main chunk | pass: 0 matches for tensorflow/tfjs/ENGINE/registerKernel/webgl in `main-*.js`. tfjs lives only in `enhance.worker-*.js` (1.9 MB raw, 300 kB gz), which `main` references by URL and starts on Enhance |
| `npx playwright test --trace off` (full e2e + a11y) | pass: **45 passed, 0 failed, 0 skipped, 0 flaky**, 6.0 min (28 e2e + 17 a11y) |
| New spec `tests/e2e/zoom-error-original-alt.spec.ts` (added in this round, run on its own) | pass: **4 passed**, 31 s. With it the suite is 49 tests |

Caveats on the counts: (1) the 45-test run loaded the specs as committed at `f017aa1`; Sam's uncommitted edits to `tests/a11y/keyboard.spec.ts` and `axe-states.spec.ts` landed while it ran and are **not** in these counts (Sam reports those). (2) `docs/qa/screenshots/*.png` were regenerated by `security-and-samples.spec.ts` and `git status` shows them unchanged, so the UI did not visibly change for those views and no refresh was needed.

### Specs added since the `fc40349` run
| Spec | Tests | Covers |
|---|---|---|
| `tests/e2e/upload-drop-paste.spec.ts` | 4 | drop of a PNG (loaded, Enhance enabled, drag state cleared); non-image drop error; paste of an image file; text-only paste ignored silently |
| `tests/e2e/export-webp-and-ui.spec.ts` | 4 | WebP download name, `RIFF....WEBP` bytes, quality slider visible; WebP fallback to PNG with the message; U-01 focus on Cancel; U-02 quality field hidden for PNG |
| `tests/e2e/longtask.spec.ts` | 1 | no main-thread long task > 200 ms after the result, 1024 px Fast 4x. **Stubbed worker**, so it measures main-thread handling only, not model speed |
| `tests/e2e/zoom-error-original-alt.spec.ts` | 4 | zoom region `.stage-scroll[role=region][aria-label="Enlarged image, scrollable"]` exists only while Zoom 100% is pressed (and has `tabindex=0`); failed model load (404 on `/models/**`) shows `Technical details: <code>: ...` and Enhance is usable again; Test-mode Original layer has the `Known original: centre crop of your image, W × H px` name and its view button; without Test mode the Original view and layer stay hidden |
| `tests/unit/upload.test.ts`, `export.test.ts` (extended) | +24 / +15 lines | SEC-5 JPEG pre-check, export fallback logic |

### Review of `tests/unit/metrics.test.ts` (Kenji, `ssimReference` and the 1e-12 cases)
Verdict: **confirmed, no blocking issues.**
- `ssimReference` is a faithful inline copy of the pre-`2856da4` `ssim()` (I diffed it against `git show 2856da4^:src/lib/metrics.ts`): same kernel (sigma 1.5, truncate 3.5, radius 5, normalised), same scipy `reflect` boundary, separable horizontal-then-vertical blur of x, y, x^2, y^2, x*y over the whole plane, same C1/C2, same crop of `r` px, same row-major sum and per-channel mean. Only the helpers are inlined.
- Coverage is good: sizes 11x11 (single kept pixel, the minimum), 12x30 and 30x12 (thin, non-square), 64x42, 128x84, 97x61 (odd sizes), seeded LCG so the cases are reproducible, plus the 3 golden crops, plus `ssim(a, a) === reference(a, a)` with `toBe`.
- The existing skimage parity (< 0.001) and 1e-6 drift guards and the PSNR cases are unchanged and still pass.
- Nits (not blocking): (a) the code comment claims "bit-identical" but the assertion is `<= 1e-12`; `toBe` would match the claim, 1e-12 is the safer contract if the loop order is ever touched. (b) The reference is a copy, so it would also hide a bug that was present before `2856da4`; skimage parity is what guards that, and it passes. (c) The test only has random pairs and the 3 goldens; a flat image (zero variance) is not exercised, which is where the C1/C2 terms matter. (d) I did not run a mutation check (changing `pad` or a tap), to avoid editing `src/` while other experts work in parallel.

### Locator spot-check (Tomás)
All four are now asserted by `zoom-error-original-alt.spec.ts` and pass: the zoom region exists only while Zoom 100% is pressed (`aria-pressed=true`) and is removed (including `tabindex`) when released; `Technical details:` text appears on a forced model-load failure; the Test-mode original alt is `Known original: centre crop of your image, W × H px`. The error is forced with `page.route('**/models/**', 404)`, which is a stand-in for a network failure, not a real one.

### Not verified (still open)
- Firefox, WebKit/Safari, Edge, Android/iOS emulation and real devices; real GPU WebGL; any performance claim (SwiftShader). The `longtask` spec uses a stubbed worker.
- Drop and paste are driven with **synthetic** `DragEvent` and `ClipboardEvent` carrying a `DataTransfer`, not an OS drag or a real clipboard. They prove our handlers; they do not prove browser behaviour for real drags (for example a dragged URL or a multi-file drop).
- WebP fallback is simulated by overriding `toBlob` and `convertToBlob` to return PNG (the Safari behaviour); no real Safari run. Real WebP encoding is verified in Chromium only.
- "identical (no error)" in the UI (unit-covered only, no UI route reaches it).
- Visual regression baselines (none exist); tensor count back to baseline in the browser (F4); a clean `npm ci` and the CI workflows themselves (not run here).
- `npm run build` itself was not run by QA; I checked the existing `dist/` (built 6 s before the `f017aa1` commit timestamp, from the same tree). Whether it equals a fresh build of `f017aa1` is trusted from the orchestrator's statement.
- 3x scale in the UI is covered by the a11y zoom state (Sam), not by a QA e2e.

### QA gate verdict: SR-041 and SR-060 (supersedes the table above)
| SR-041 criterion | Verdict | Evidence |
|---|---|---|
| 1 Wireframe flow, copy, locators | PASS (copy not diffed string by string) | all specs use plan locators; new copy strings asserted exactly (fallback message, `Technical details:`, zoom region name, Original alt) |
| 2 Upload by picker, drop, paste, 2 samples | PASS (drop/paste are synthetic events) | `upload-drop-paste.spec.ts`, `export.spec.ts`, `security-and-samples.spec.ts` |
| 3 EnhanceClient only, progress + Cancel | PASS for Cancel; PASS (static) for no tfjs in the main chunk | `cancel.spec.ts`; `main-*.js` has no tfjs strings, tfjs only in the worker chunk. Not a runtime heap check |
| 4 Timings separate, "(cached)" on run 2 | PASS | `enhance-sample.spec.ts` |
| 5 Honesty warning iff needed | PASS | `honesty-warning.spec.ts` |
| 6 Slider vs bicubic, keys, aria-valuenow | PASS | `enhance-sample.spec.ts`, `keyboard.spec.ts` |
| 7 Test-mode table, "identical" for MSE 0 | PASS (identical branch unit-only) | `test-mode.spec.ts`, `metrics.test.ts` |
| 8 Export PNG/JPEG/WebP, WebP fallback | PASS (Chromium; fallback simulated) | `export.spec.ts`, `export-webp-and-ui.spec.ts` |
| 9 CSP on all pages, header nav | PASS: CSP meta first in `<head>` on all 3 built pages; A4 shows 0 violations at runtime on index | `dist/*.html` check above; `security-and-samples.spec.ts`; `pages.spec.ts` |
| 10 Build passes, startup JS < 200 kB gz | PASS: 12.3 kB gz main chunk (tfjs worker chunk 300 kB gz is lazy). Build not re-run by QA, `dist/` inspected | gate table above |

SR-060: config and 14 e2e spec files plus unit tests exist and pass, the request guard runs in every e2e test, downloads are asserted by content (magic bytes, IHDR size), `--trace off` throughout. One `waitForTimeout(300)` exists in `upload-drop-paste.spec.ts` as a deliberate negative assertion (a wrong paste handler needs time to act); it is commented as such. **Verdict: PASS for the Chromium local proof.** Remaining conditions are the "Not verified" list above (other browsers and real devices, real-Safari WebP, visual baselines), none of which this environment can close.

## Live Space check (2026-12-08)

Manual README deploy step 6, run by Dana against the live Space `https://digitalbuilder2026-superresolution.static.hf.space`. `/version.txt` returned `aaf20944945c239cd04f73d356d86d76231fbb4f`. Throwaway Playwright script (not in the repo), Chromium 158 from `/opt/pw-browsers/chromium-1243`, headless, software WebGL (SwiftShader), traces off, `deviceScaleFactor` 2, viewport 1280x900, traffic through the sandbox proxy. One run.

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Page loads, title, main UI | PASS | HTTP 200, `load` event at 789 ms. Title `SuperResolution: enhance images in your browser`. Headings "Enhance an image" and "Drop an image here". `Choose image` input, 5 scale/quality radios and an `Enhance` button present. |
| 1 | Console errors | PASS | 0 console messages of any type and 0 page errors across all three pages and the enhance run. |
| 1 | CSP violations | PASS | 0 (no `Refused to ...` message). CSP meta present on all three pages: `default-src 'self'; script-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'`. |
| 2 | Sample upload, Balanced 2x, Enhance, done | PASS | `public/samples/coffee-128.png`, Balanced + 2x, `#sr-status` = "Done. 256 by 170 pixels in 23.7 seconds." Result size 256 x 170 px (2x of 128 x 85). |
| 2 | Before/after compare | PASS | Slider `Comparison divider` present and visible. |
| 2 | Export | PASS | Download `coffee-128_enhanced_2x.png`, 97,840 bytes, PNG signature OK, IHDR 256 x 170. |
| 3 | All requests to the Space origin | **FAIL (finding, see below)** | 2 hosts contacted. |
| 3 | Models load from `./models/` | PASS | `/models/esrgan-medium/x2/model.json` and `/models/esrgan-medium/x2/group1-shard1of1.bin` requested on the Space origin. No jsDelivr request. |
| 4 | `/how-it-works.html`, `/resources.html` | PASS | Both HTTP 200. Titles `How it works - SuperResolution` and `Resources - SuperResolution`, one `h1` each, CSP meta present. |
| 5 | Screenshot | DONE | `docs/qa/screenshots/live-space-2x.png` (full page, finished 2x result, 1.3 MB). |

### Timings (this environment: headless Chromium, software WebGL, first run, no cache)
| Step | Time |
|---|---|
| Page `load` | 789 ms |
| Model load (shown by the app) | 5.4 s |
| Enhance (shown by the app) | 18.0 s |
| Click Enhance to Done (wall clock) | 24.0 s |

These are SwiftShader timings, not GPU timings, so they are not a performance budget result.

### Hosts contacted (15 requests in total, http/https/ws)
| Host | Requests | What |
|---|---|---|
| `digitalbuilder2026-superresolution.static.hf.space` | 14 | pages, assets, workers, `model.json`, and the first request for `group1-shard1of1.bin` |
| `us.aws.cdn.hf.co` | 1 | the weight file `group1-shard1of1.bin` (see finding) |

### Finding LIVE-1: model weight file is served from another host (E4 says High)
The Space answers `GET /models/esrgan-medium/x2/group1-shard1of1.bin` with **HTTP 302** to a signed URL on `https://us.aws.cdn.hf.co/xet-bridge-us/...` (Hugging Face's own Xet/LFS CDN). Confirmed with `curl -I`. The browser follows it, and the model loads. It is the only request to a host other than the Space origin, and only the weight file takes that path (`model.json` is served directly).
- **Why it happens (likely, not confirmed):** Hugging Face stores large files in a Space with Xet/LFS and redirects to its CDN. The repo's `./models/` copy is therefore not purely same-origin on the live Space.
- **E4 reading:** "any request to another host is High" applies literally. The host is Hugging Face's own infrastructure, the URL carries no user data (only a signed path), and no image bytes leave the browser, so the privacy claim "image never leaves your device" is not contradicted by this request. Whether it is High or an accepted exception is Margo's and Ines's call.
- **Open question:** page CSP is `connect-src 'self'`, yet the redirect target loaded with 0 violations. The model is fetched inside `enhance.worker-*.js`, and the meta CSP covers the document, not the worker. I did not determine which policy applies to the worker fetch, so `docs/security/csp.md` should not claim `connect-src 'self'` protects the weight fetch on the live Space until Ines checks. The worker script is served with `content-security-policy: default-src 'none'; sandbox` (Space header, from `curl -I`).
- **Resolution (2026-12-08):** The user accepted LIVE-1 as a documented exception to E4 (`docs/security/csp.md` section 1.6). Ines's E4 verdict is NOT BLOCKED (`docs/security/review-v0.1.md` section 7). The cause is confirmed: the Space's `.gitattributes` tracks `*.bin` with LFS/Xet. The open question is answered in section 7.2: the `default-src 'none'; sandbox` header is sent on HEAD responses only, never on GET, so no CSP applies to the worker fetch. The `FAIL` in check 3 stands as the record of what this run found.
- **Where the `version.txt`-based smoke test falls short:** `deploy.yml` polls `version.txt` and the page HTML only, so it cannot catch this.

### Not verified here
Real GPU, other browsers, other models or scales, cached second run on the live Space, Test mode on the live Space, mobile emulation, Lighthouse, response headers beyond the two `curl -I` calls, and whether the CDN redirect behaves the same from other regions.
