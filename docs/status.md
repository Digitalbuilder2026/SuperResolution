# Status

## 2026-12-07 — P4 fix round
- **Done (P4 reviews):** Ines `docs/security/review-v0.1.md` (BLOCKED on H2), Sam `docs/qa/a11y-review-v0.1.md` (0 axe violations, 2 major), Lena `docs/design/ux-review-v0.1.md` (2 High), Kenji `docs/report/results-v0.1.md` (PSNR/SSIM parity exact).
- **Decided:** SEC-3 accepted with controls; Zoom pans (A11Y-102); `#sr-error` after the drop zone (A11Y-105); fix-round scope; QA gaps must be tested; SEC-7 deferred. See `docs/decisions.md` (2026-12-07).
- **Doing:** Dana (QA local proof), Priya (perf, incl. Kenji M1).
- **Awaiting user:** should the honesty warning also show in Test mode when the model's input is under 64 px? Until answered, the rule stays "upload's longest side < 64 px".
- **Blocked:** v0.1 release on SEC-1 + SEC-2 (H2). Deploy (SR-093) still postponed by the user.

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
- **Kenji L1:** handed to frontend in handoff #35, but its text is not in any repo file. Orchestrator: paste Kenji's L1 finding so I can place it. Kenji's L2/L3 went to Priya and are not part of this triage.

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
