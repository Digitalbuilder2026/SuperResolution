# Status

## 2026-12-08 — v0.1 deployed; E4 NOT BLOCKED; final sign-off after one redeploy

**Call:** the v0.1 deploy is **approved**. Final sign-off (R17 ✅, SR-093 done) waits for **one redeploy** of `main` at or after `c7c62bd` whose deploy run ends green, smoke step included. Nothing else blocks it. Decision records: `docs/decisions.md` (2026-12-08, four rows).

### Done
| Item | Result | Evidence |
|---|---|---|
| Live Space | https://digitalbuilder2026-superresolution.static.hf.space serves `aaf2094` (`/version.txt`, re-checked 2026-12-08) | `docs/qa/test-results.md` "Live Space check (2026-12-08)" |
| Live check (Dana) | PASS: load, sample at Balanced 2×, compare, PNG export, both docs pages, 0 console errors, 0 CSP violations. Finding LIVE-1 (shard redirect) | same, plus `docs/qa/screenshots/live-space-2x.png` |
| E4 (Ines), SR-095 condition 3 | **NOT BLOCKED** with the LIVE-1 exception; headers and Space variables recorded; no High/Critical open | `docs/security/review-v0.1.md` §7, `docs/security/csp.md` §1.4, §1.5, §1.6 |
| LIVE-1 | **User decision 2026-12-08:** accepted exception to E4, scope exactly csp.md §1.6; not to be reopened (SEC-15) | `docs/decisions.md` |
| SEC-3 wording | Privacy basis amended: same-site locally and in e2e; on the live Space only the weight shards redirect to `*.hf.co` | `docs/decisions.md` SEC-3 row |
| SEC-16 (Low) | Accepted as platform behaviour; rule: Space variables never hold secrets | `docs/decisions.md` |
| Deploy fixes (Otto) | Static host from the Hub API (`aaf2094`); 15-minute smoke poll with per-attempt logging (`5f48c8d`) | `.github/workflows/deploy.yml` |
| SEC-17 copy fix (Clara, Tomás) | README and How it works no longer say models come from the same site; committed `c7c62bd`, **not live yet** (live page still says "same site as the page", curl 2026-12-08) | `README.md`, `how-it-works.html` |

### Blocking final sign-off (one item)
- **Redeploy (SR-093 acceptance 1–5).** All three deploy runs so far (47983083011, 47984578496, 47987214875) ended `failure` in the smoke step; the 15-minute poll has not yet run. Needed: CI green on the deployed commit, deploy run green, `/version.txt` = that commit, SEC-17 copy live, one shard's 302 target still ends in `.hf.co`. Before the redeploy, the orchestrator commits the uncommitted records (`docs/security/csp.md`, `docs/security/review-v0.1.md`, and this round's docs) so the deployed commit carries them. (devops-release-engineer runs it; qa-test-engineer confirms)

### Next
- SR-098 (SEC-18) optional post-deploy host check: devops-release-engineer, v0.1.x, not a gate.
- After the redeploy: QA confirms SR-093 acceptance; traceability R17 ✅ (technical-writer/QA with project-lead); project-lead final sign-off.

### Still open (unchanged)
- (a) Test-mode honesty warning: **CLOSED 2026-12-08**, rule unchanged (upload's longest side < 64 px); no build or test work (SR-095 condition 4, `docs/decisions.md`).
- (b) Branch/tag protection: **done-pending-user.** Steps given to the user 2026-12-08 (Settings → Rules → Rulesets): branch ruleset "protect-main" (Include default branch; Active; Restrict deletions + Block force pushes only); tag ruleset "protect-release-tags" (Include by pattern `v*`; Active; Restrict deletions + Restrict updates; Restrict creations off; no bypass). Close when the user confirms both rulesets show Active.
- Real devices/GPUs, Firefox/Safari, screen readers (SR-097). E4 tested from one US egress only; other CDN regions not seen (review §7.7).

## 2026-12-07 — v0.1 SIGNED OFF (SR-095, with conditions)

**Sign-off:** v0.1 is signed off by the project lead for release from `main`, **with the four conditions below**. The deploy itself stays postponed by the user; nothing was sent to the Hub. Decision record: `docs/decisions.md` (2026-12-07, SR-095).

### Conditions (must hold; owners in brackets)
1. **Build report first.** `docs/build-report.md` (SR-053) is written before the sign-off commit is pushed; then R19 turns ✅. (technical-writer, then project-lead ticks R19)
2. **Push with CI green.** The orchestrator commits these sign-off docs plus the build report and pushes to `main`; GitHub CI must be `success` on that commit; then R20 turns ✅. (orchestrator)
3. **E4 at the first deploy.** When the user unblocks SR-093, Ines checks on the live Space that only its own origin is contacted and records the response headers; any other host is High and blocks the release. Then the deploy smoke test, and R17 turns ✅. (devops-release-engineer, security-privacy-reviewer)
4. **Test-mode honesty warning.** If the user's answer differs from today's rule (upload's longest side < 64 px), it ships as a v0.1.x change with its own test. (user decides; then ux-ui-designer copy, frontend-engineer, qa-test-engineer)

### Done (evidence on `main`)
| Gate | Result | Evidence |
|---|---|---|
| QA (SR-061, SR-041, SR-060) | PASS on `f017aa1`: typecheck, 127/127 unit, 45/45 Playwright + 4 new zoom/error/alt specs, SR-041 criteria 1–10, SR-060; startup JS 12.3 kB gz; tfjs only in the worker chunk | `docs/qa/test-results.md` "2026-12-07 re-run on f017aa1" |
| Accessibility (SR-071) | 28/28 a11y tests, axe 0 serious/critical in 10 states × light/dark; A11Y-101, 102, 103, 105, 106 fixed | `docs/qa/a11y-review-v0.1.md` §6 |
| Security (SR-081) | Not blocked: SEC-1, 2, 4, 5, 6, 10, 11 closed; SEC-12, 13, 14 fixed after the review (`4f4a63d`, `155e013`, `8625c8d`); SEC-3 accepted with controls, conditions 1–4 verified for both workers | `docs/security/review-v0.1.md` §6 |
| Performance (SR-022) | All budgets pass: no main-thread long task > 200 ms, startup JS 12.3 kB gz, FCP < 1.5 s, tensors back at 24, Kenji M1 fixed | `docs/perf.md` "Wave-2 re-measure on main" |
| Results and report (SR-092) | PSNR/SSIM parity with cv2/skimage exact; results table; lab report draft | `docs/report/results-v0.1.md`, `docs/report/lab-report.md` |
| README, deploy prepared (SR-052, SR-085) | Run, use and deploy steps ("not yet deployed"); deploy workflow dispatch-only from `main`/`v*` on main, all gates rerun before upload | `README.md`, `.github/workflows/deploy.yml` |
| CI on GitHub | `success` on `f017aa1` and every later commit through `c47c5dc` (`npm ci`, pins, typecheck, unit, build, licence files, e2e, `npm audit`) | `gh run list` 2026-12-07 |
| Traceability | 36 rows ✅ (R6 unit-only, R18 local only, L7 doc only), incl. R19/R20 after conditions 1–2 were met; R17 ⏸; D-FUT deferred | `docs/traceability.md` |
| Decisions at sign-off | A11Y-105b: accept "one Shift+Tab reaches Choose image" (wireframes S2 and checklist D6 reworded); A11Y-110: mouse drag-to-pan → v0.2 (wireframes §5.1/§6 reworded) | `docs/decisions.md` 2026-12-07 |

### Deferred to v0.2
| ID | What | Why |
|---|---|---|
| A11Y-104 | Possible double announcement of upload errors (`role="alert"` + focus) | Needs NVDA/VoiceOver to choose |
| A11Y-107 | Repeated identical status not re-announced | Minor edge case |
| A11Y-108 | Slider focus ring clipped by the scroll box | Still meets 2.4.7 |
| A11Y-109 | Before/After captions overlap at 320 px with zoom | Cosmetic; info is in labels and toggles |
| A11Y-110 | Mouse drag-to-pan on the zoomed stage | Not a WCAG gap; scrollbar, wheel, keys and touch pan (decision 2026-12-07) |
| U-08 | `--muted` on `--danger-bg` contrast not measured | Measure in v0.2 a11y pass |
| SEC-7 | `license: mit` in the Space front-matter | Key not documented for Spaces |
| SEC-8, SEC-9 | Info: worker CSP header test; action pins / pip hashes / unused CDN fallback string | Info level |
| Kenji L4 | Show download vs first-use setup in the timing detail line | L4 already met by separate timers (R7) |
| SR-090, SR-091 | esrgan-thick "Best"; MAXIM Blurry mode | PL-01; revisit after deploy or on user request |
| QA nits | Flat-image SSIM case; mutation check of new a11y/e2e assertions; visual-regression baselines | Not blocking (Dana, Sam) |

### Open items (not closable in this environment)
- **E4 after the first deploy** (condition 3) and the deploy smoke test; Lighthouse on the Space.
- **Real devices and real GPUs:** every timing so far is SwiftShader; the `esrgan-slim` 4x 512 px budgets (< 5 s desktop, < 20 s phone) and the provisional `maxInputEdge` caps (slim 1024, medium 768) still need a real-GPU pass. Real-phone touch panning of the zoom region.
- **Firefox and Safari/WebKit:** not run (Chromium only). Includes real-Safari WebP fallback (simulated today), `imageSmoothingQuality` (Kenji L5), worker CSP behaviour and guard coverage.
- **Screen readers:** no NVDA/VoiceOver pass (blocks the A11Y-104 choice).
- **User's pending answer:** should the honesty warning also show in Test mode when the model's input is under 64 px? Until answered, the rule stays "upload's longest side < 64 px" (condition 4).
- **Repository settings (user):** branch/tag protection for `main` and `v*` (Ines §6.7; Otto handoff 57).

### Next
- Conditions 1 and 2 **met**: `docs/build-report.md` on `main` at `0049adc` (reviewed by project-lead); sign-off `4c98340` and `0049adc` pushed, GitHub CI `success` on both. R19 and R20 ✅; SR-053 done; SR-095 signed off.
- **Deploy (SR-093): postponed by the user** until the Space exists and `HF_TOKEN` is added.
- **E4 after the first deploy** (condition 3): Ines checks the live Space contacts only its own origin; then smoke test, R17 ✅.
- **User's two open questions:** (a) Test-mode honesty warning when the model's input is under 64 px (condition 4); (b) branch/tag protection for `main` and `v*` in the GitHub settings.

## 2026-12-07 — P4 fix round
- **Done (P4 reviews):** Ines `docs/security/review-v0.1.md` (BLOCKED on H2), Sam `docs/qa/a11y-review-v0.1.md` (0 axe violations, 2 major), Lena `docs/design/ux-review-v0.1.md` (2 High), Kenji `docs/report/results-v0.1.md` (PSNR/SSIM parity exact).
- **Decided:** SEC-3 accepted with controls; Zoom pans (A11Y-102); `#sr-error` after the drop zone (A11Y-105); fix-round scope; QA gaps must be tested; SEC-7 deferred. See `docs/decisions.md` (2026-12-07).
- **Doing:** Dana (QA local proof), Priya (perf, incl. Kenji M1).
- **Awaiting user:** should the honesty warning also show in Test mode when the model's input is under 64 px? Until answered, the rule stays "upload's longest side < 64 px".
- **Blocked:** v0.1 release on SEC-1 + SEC-2 (H2). Deploy (SR-093) still postponed by the user. *(Superseded: SEC-1/SEC-2 closed, see "v0.1 SIGNED OFF" above.)*

### P4 fix round: must-fix for v0.1
Wave 1 runs **in parallel** (each owner edits only the files listed). Wave 2 starts when wave 1 is in.

| # | ID(s) | Fix | Owner | Files | Done when |
|---|---|---|---|---|---|
| 1 | SEC-1 (build) | Vite build emits the root `THIRD_PARTY_NOTICES.md` and `LICENSE` into `dist/` (e.g. `emitFile` in a small plugin; no duplicate copy in `public/`). | frontend-engineer | `vite.config.ts` | `npm run build && cmp THIRD_PARTY_NOTICES.md dist/THIRD_PARTY_NOTICES.md && cmp LICENSE dist/LICENSE` exits 0. |
| 2 | U-01 = A11Y-103 | After `setBusy(true)` in `runEnhance`, call `el.cancel.focus()`. | frontend-engineer | `src/main.ts` | After Enter on Enhance, `document.activeElement` is Cancel (keyboard test, row 15). |
| 3 | U-02 | `.field[hidden] { display: none; }` | frontend-engineer | `src/styles/base.css` | With PNG selected the Export quality field is hidden (`toBeHidden`). |
| 4 | U-03 | Visible marker on "What do these mean?" (`summary::before` ▸/▾, decorative). | frontend-engineer | `src/styles/base.css` | Marker visible closed and open; axe still 0. |
| 5 | A11Y-101 | `<main id="main" tabindex="-1">` on `index.html`. | frontend-engineer | `index.html` | Skip link moves focus into main. |
| 6 | A11Y-101 | Skip link as first child of `<body>` and `tabindex="-1"` on `<main>` in both docs pages (file owner per plan §3). | technical-writer | `how-it-works.html`, `resources.html` | First Tab on each page focuses "Skip to main content"; Enter moves focus into main. |
| 7 | A11Y-102 + U-04 | Zoom behaviour as decided 2026-12-07: focusable labelled scroll region while zoomed, `touch-action: auto` on `.stage.zoom`, pointerdown moves the divider only from `.divider` while zoomed. | frontend-engineer | `src/ui/result.ts`, `src/styles/base.css`, `index.html` | With an output wider than the column: Tab reaches the scroll region, arrow keys pan it; axe `scrollable-region-focusable` passes; non-zoom wipe unchanged. Real-phone check stays open. |
| 8 | A11Y-105 | Move `#sr-error` directly after the `#dropzone` block. | frontend-engineer | `index.html` | After an upload error, focus is on the error heading and one Tab reaches Choose image. |
| 9 | A11Y-106 | Light `--border: #6f7888`. | frontend-engineer | `src/styles/base.css` | ≥ 3:1 on bg, surface and tint (Sam's figures 4.45 / 4.11 / 3.80). |
| 10 | SEC-5 | JPEG pre-check: scan SOFn markers in the first 64 KB, reject > 25 MP before decode with the existing "too large" copy. | frontend-engineer | `src/lib/upload.ts`, `tests/unit/upload.test.ts` | Unit test with a crafted JPEG header claiming 50000×50000 is rejected without decode; normal JPEG still accepted. |
| 11 | Kenji M1 | Shader compile for inputs < 64 px no longer counted as Enhance (warm-up for the job's tile shape, or count it as setup). | browser-performance-engineer | `src/enhance/*` | Kenji's repro (Test mode, chelsea ×2, model cached): first enhance within about 1.2× of a repeat on SwiftShader; `client.test.ts` passes. |
| 12 | SEC-2, SEC-6, SEC-11 | Full Apache-2.0 text appended verbatim; default-model bundled; tfjs-layers CodeSmith LLC MIT header; remove stale line 21; note idealo has no NOTICE; record dev-only MPL-2.0. | research-analyst | `THIRD_PARTY_NOTICES.md` | File contains "TERMS AND CONDITIONS"; Ines confirms SEC-6 lines. |
| 13 | SEC-1 (CI), SEC-4 | CI and deploy check `test -f dist/THIRD_PARTY_NOTICES.md && test -f dist/LICENSE && grep -q "TERMS AND CONDITIONS" dist/THIRD_PARTY_NOTICES.md`; deploy adds `npm audit --omit=dev --audit-level=high` and runs only from `main` (or runs e2e first). | devops-release-engineer | `.github/workflows/ci.yml`, `deploy.yml` | Workflows parse; steps present; no secret echoed. |
| 14 | SEC-3 (docs), Kenji L5 | `csp.md` §1.5/§6: "verified 2026-12-07 (Chromium): the meta CSP does not cover workers; W-1..W-3 are the controls". README "Limits and honesty" and How it works must not say the CSP protects the worker. Add L5 as a known gap: `imageSmoothingQuality` in Firefox/Safari not tested. | technical-writer | `docs/security/csp.md`, `README.md`, `how-it-works.html` | Wording matches decision 2026-12-07 SEC-3. |
| 15 | A11Y-102, A11Y-105 (spec) | Update wireframes for zoom pan and error position (S2, S8). | ux-ui-designer | `docs/design/wireframes.md` | Matches decisions 2026-12-07. |
| 16 | QA gaps | Specs for drop upload, paste upload, WebP export and the WebP fallback message; assertions for rows 2 and 3. Can be written in wave 1, pass after wave 1 lands. | qa-test-engineer | `tests/e2e/**` | Specs pass in Chromium, `--trace off`. |

**Wave 2 (in parallel, after wave 1):**
| # | ID(s) | Task | Owner | Done when |
|---|---|---|---|---|
| 17 | SR-041 #10, all | `npm run build`, startup JS < 200 kB gzip, full e2e + a11y run; update `docs/qa/test-results.md`. | qa-test-engineer | All green; size recorded. |
| 18 | A11Y-101..106 | Re-test and add keyboard assertions (skip link on 3 pages, focus to Cancel, error → Choose image, zoom region). | accessibility-compat-tester | `tests/a11y/keyboard.spec.ts` green; review doc updated. |
| 19 | H2, delta | Re-review SEC-1/SEC-2 on a fresh `dist/`; delta review of the bicubic worker and M1 changes against decision SEC-3 condition (3). | security-privacy-reviewer | Release decision changes to "not blocked". |

Then project-lead sign-off (SR-095) once the traceability rows are ✅.

### Deferred to v0.2
| ID | Why deferred |
|---|---|
| A11Y-104 (double announcement) | Needs a real screen-reader pass (NVDA/VoiceOver) to choose; current behaviour is usable. |
| A11Y-107 (repeat status not announced) | Minor; edge case. |
| A11Y-108 (slider focus ring clipped) | Still meets 2.4.7. |
| A11Y-109 (captions overlap at 320 px zoom) | Cosmetic; info is in labels and toggles. |
| U-06 (Result focus ring width) | Cosmetic. |
| U-08 (`--muted` on `--danger-bg`) | Sam to measure in wave 2 if time; otherwise v0.2. |
| SEC-7 (`license: mit`) | Key not documented for Spaces (decision 2026-12-07). |
| SEC-8, SEC-9, SEC-10 | Info level; SEC-8 only applies if a worker CSP header ever exists. |
| Kenji L4 (show download vs first-use setup in the detail line) | Lab lesson L4 is already met by the separate load and enhance timers (R7). |
| Kenji L5 (Firefox/Safari `imageSmoothingQuality`) | Cannot be tested here; recorded as a known gap (row 14). |
| Firefox/WebKit in CI, real devices, screen readers, real GPUs | No browsers or devices here; stays in "Not verified" of each review. |

### Not triaged
- **Kenji L1:** handed to frontend in handoff #35, but its text is not in any repo file. Orchestrator: paste Kenji's L1 finding so I can place it. Kenji's L2/L3 went to Priya and are not part of this triage. *(Closed: Tomás reports L1 fixed in the fix round, handoff 49.)*

## 2026-12-07
- **Done (P1):** Otto (devops), Clara (writer), Sam (accessibility), Dana (QA), Tomás (frontend), Lena (UX), Ravi (research), Ines (security), Kenji (cv-ml: SR-010/011/031).
- **Decided:** `loadModelDefinition` always returns a same-origin `path` (plan §4.3, W-1); tiling padding 4 / patchSize 64; `maxInputEdge` slim 1024 / medium 768 (provisional); clickjacking accepted risk confirmed. See `docs/decisions.md`.
- **Doing:** Priya (performance) finishing P1 (worker, client, `docs/perf.md`). P2 started: Clara on the README.
- **Next:** rest of P2 once Priya's P1 lands; Priya's real-device timings decide whether the provisional input caps stand.
- **Blocked:** deploy (SR-093), postponed by the user until the Space and `HF_TOKEN` exist.

## 2026-12-04
- **Done:** decisions recorded (Option A, pins, Node 22, 64 px warning, "identical (no error)", BlueOak); build plan `docs/plan.md`, backlog `docs/backlog.md`, traceability `docs/traceability.md`.
- **Next:** Phase P1 (Foundations), 10 experts in parallel: SR-001/002/003 (frontend), SR-010/011/031 (cv-ml), SR-020/021 (performance), SR-040 (UX), SR-005/006 (research), SR-050/051 (writer), SR-060 (QA), SR-070 (accessibility), SR-080 (security), SR-085 (devops).
- **Blocked:** deploy (SR-093), postponed by the user until the Space and `HF_TOKEN` exist.
