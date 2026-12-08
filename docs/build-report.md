# Build report: who did what, and where work changed hands

Owner: technical-writer (Clara) · Backlog item: SR-053 · Written: 2026-12-07 · State of the repo: `main` at `4c98340` (v0.1 signed off with conditions, not deployed)

This report records how SuperResolution v0.1 was built by a team of 11 expert agents and one orchestrator. It says who built or reviewed what, how work moved between them, what the reviews changed, and what is still open.

Every number comes from a file in this repo. The sources are `docs/handoff-log.md` (the 61-row handoff list, which is the authority for handoffs), `docs/status.md`, `docs/decisions.md`, the review and test files linked in section 6, and `git log`. Timings come from a software GPU (SwiftShader) and are not real-device benchmarks.

## Contents

1. [The app and how to run it](#1-the-app-and-how-to-run-it)
2. [The team](#2-the-team)
3. [What each expert did](#3-what-each-expert-did)
4. [The handoff flow by phase](#4-the-handoff-flow-by-phase)
5. [Peer reviews and what they changed](#5-peer-reviews-and-what-they-changed)
6. [Verification evidence](#6-verification-evidence)
7. [Open items and deferred to v0.2](#7-open-items-and-deferred-to-v02)
8. [Open questions for the user](#8-open-questions-for-the-user)

## 1. The app and how to run it

SuperResolution is a browser-only image enhancer. You choose a pixelated or low-resolution image, pick a scale (2×, 3× or 4×) and a quality (Fast or Balanced), and an ESRGAN model enlarges it in your browser. The app shows a bicubic baseline next to the AI result, offers a Test mode that measures PSNR and SSIM against a known original, and exports PNG, JPEG or WebP. There is no server-side inference. The app ships its own model files. On the live Space, Hugging Face redirects the weight `.bin` files to its own CDN (a host ending in `.hf.co`), an accepted exception (LIVE-1; see [csp.md section 1.6](security/csp.md)). It runs on UpscalerJS 1.0.0 and TensorFlow.js 4.11.0 (pinned). The plan is a public static Hugging Face Space, but the deploy is postponed by the user, so there is no public link yet.

To run it (Node.js 22.12 or newer; see the [README](../README.md#run-locally)):

```bash
npm ci                   # install exact versions from the lockfile
npm ls @tensorflow/tfjs  # must show a single 4.11.0
npm run dev              # dev server
npm run build && npm run preview   # production build at http://127.0.0.1:4173/
```

Use `npm run preview` to see the production behaviour, because the Content Security Policy (CSP) is added at build time.

## 2. The team

The following table lists the 11 experts. It is copied from [agent-brains.md](agent-brains.md), which also gives each agent's personality. The orchestrator is the main session. It starts the experts, relays every handoff, and makes no product decisions of its own.

| Agent | Name | Model |
|---|---|---|
| `project-lead` | Margo | opus |
| `research-analyst` | Ravi | opus |
| `ux-ui-designer` | Lena | sonnet |
| `cv-ml-engineer` | Kenji | opus |
| `frontend-engineer` | Tomás | sonnet |
| `browser-performance-engineer` | Priya | opus |
| `qa-test-engineer` | Dana | sonnet |
| `accessibility-compat-tester` | Sam | sonnet |
| `security-privacy-reviewer` | Ines | opus |
| `devops-release-engineer` | Otto | sonnet |
| `technical-writer` | Clara | sonnet |

Totals: 5 opus, 6 sonnet, no haiku. Experts cannot start each other. Every handoff goes through the orchestrator, and work passes between experts as files in the repo. Ines is read-only by design, so the orchestrator wrote her review files from her reports (handoff rows 12, 30, 37, 53, 55).

## 3. What each expert did

In this section, "gave" and "received" are handoff-log row numbers. "Gave" means the expert is in the From column. "Received" means the expert is in the To column (including "orchestrator → expert"). Backlog IDs (SR-nnn) are in [backlog.md](backlog.md).

### Margo (project-lead, opus)
- **Built:** the build plan, backlog, traceability matrix and decisions log. Ruled on contract changes and findings. Signed off v0.1.
- **Files:** `docs/plan.md`, `docs/backlog.md`, `docs/traceability.md`, `docs/status.md`, `docs/decisions.md`. Commits `0cdcca6`, `95a9a23`, `8567643`, `4c98340`.
- **Key results:**
  - Split P1 into 10 parallel tasks (rows 2 to 11).
  - Approved the same-origin model-path contract, tiling padding 4 and the provisional input caps (slim 1024 px, medium 768 px).
  - Accepted the worker-CSP risk (SEC-3) with four conditions.
  - Set the P4 fix-round scope.
  - Signed off v0.1 on 2026-12-07 (SR-095) with four conditions (section 8 and `docs/status.md`).
- **Handoffs:** gave 2 to 11, 18, 44. Received 1, 14, 16, 17, 23, 37, 38, 55, 59, 60, 61.

### Ravi (research-analyst, opus)
- **Built:** sample photo licences, sample images, third-party notices.
- **Files:** `docs/assets-sources.md`, `samples/`, `scripts/make-samples.py`, `THIRD_PARTY_NOTICES.md`. Commits `26a0420`, `5ceb693`.
- **Key results:**
  - Two CC0 sample photos (coffee cup, Chelsea the cat) from scikit-image.
  - After Ines's review, added the full Apache-2.0 text (SEC-2) and corrected the notices (SEC-6, SEC-11). Ines closed all three.
  - Made the notices wording independent of build hashes (SEC-13, `155e013`).
- **Handoffs:** gave 40. Received 6, 37, 55.

### Lena (ux-ui-designer, sonnet)
- **Built:** wireframes, copy deck, the UX review of the finished UI.
- **Files:** `docs/design/wireframes.md`, `docs/design/copy.md`, `docs/design/ux-review-v0.1.md`. Commits `73a5ad6`, `463d8b6`, `c7da36c`, `b58e59f`.
- **Key results:** reviewed Tomás's UI against her design and found U-01 to U-09 (2 High: U-01 focus lost when Enhance is pressed, U-02 quality slider visible for PNG). Approved 6 new strings and decisions. Updated wireframes for the zoom and error-position decisions, then reworded them to shipped behaviour (A11Y-105b, A11Y-110).
- **Handoffs:** gave 34, 46, and (with Sam) 60 on the wording. Received 5, 27, 31, 36, 44, 60.

### Kenji (cv-ml-engineer, opus)
- **Built:** model registry and definitions, cv2-compatible bicubic, PSNR/SSIM, Test-mode logic with golden tests. Later, a faster SSIM.
- **Files:** `src/enhance/{registry,definitions}.ts`, `src/lib/{image,bicubic,metrics,testMode}.ts`, `tests/unit/*`, `tests/fixtures/golden/`, `docs/report/results-v0.1.md`. Commits `5cc9977`, `8178bd8`, `536b81e`, `3ac41af`, `2856da4`.
- **Key results:**
  - **Parity with OpenCV and scikit-image.** The app's crop and bicubic output differ from `cv2.resize(INTER_CUBIC)` by 0 in every pixel. PSNR matches `cv2.PSNR` and SSIM matches scikit-image to the displayed precision, well inside the 0.02 dB and 0.001 limits (`docs/report/results-v0.1.md`).
  - **Our own results.** ESRGAN slim scored 0.6 dB to 1.1 dB below bicubic in PSNR on both sample photos at ×2 and ×4, and lower in SSIM ("sharper is not closer").
  - **SSIM speed.** SSIM became 12 times faster with the same results as before (row 47). Dana's test compares the two implementations within 1e-12.
  - **Review catches.** Found that the worker had to use `loadModelDefinition` (row 14) and that the client needed an input cap and output-size check (row 24). Found M1: shader compile counted as Enhance time in Test mode.
- **Handoffs:** gave 14, 16, 24, 26, 35, 47. Received 3, 12, 15, 19, 22, 25, 27, 33, 41, 43.

### Tomás (frontend-engineer, sonnet)
- **Built:** the Vite + TypeScript app: scaffold, upload, export, format libraries, the full UI (upload, controls, compare slider, zoom, Test mode, export), the CSP build plugin, and the fix-round changes.
- **Files:** `package.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/ui/**`, `src/styles/**`, `src/lib/{upload,export,format,downscale}.ts`. Commits `5a93dbf`, `a66ff96`, `f017aa1` (shared with Dana and Otto).
- **Key results:** fixed the must-fix list in one round: SEC-1 (licence files now in `dist/`), BicubicClient wired in, U-01 to U-04 and U-06, A11Y-101, 102, 103, 105, 106, SEC-5 (JPEG pre-check rejects a header that claims more than 25 MP before decode), SEC-10, Kenji L1. Result: 45/45 Playwright tests (row 49).
- **Handoffs:** gave 27 to 32, 49. Received 2, 12, 14, 19, 20, 24, 25, 34 to 37, 38, 39, 41, 42, 45, 46.

### Priya (browser-performance-engineer, opus)
- **Built:** the enhancement worker, client and message protocol, model-weight copy script with a hash lock, the bicubic worker, and `docs/perf.md`.
- **Files:** `src/enhance/{messages,enhance.worker,client,bicubic.worker,bicubicClient}.ts`, `scripts/copy-models.mjs`, `docs/weights.lock`, `docs/perf.md`. Commits `71f7388`, `536b81e`, `cd8fabe`, `52c599a`.
- **Key results:**
  - **Main-thread long task, 1024 px Fast ×4:** 2836 ms before, 97 ms, 117 ms and 125 ms after (budget: none above 200 ms).
  - **768 px Balanced ×4:** 932 ms before, 56 ms to 71 ms after.
  - **Test mode, 256 px upload:** 245 ms before, 79 ms to 141 ms after.
  - **Startup JavaScript:** 12.3 KB gzipped (budget under 200 KB). TensorFlow.js loads only in the worker, after the first Enhance click.
  - **Tensors:** the count stays at 24 over 3 enhances and 1 cancel, so there are no leaks.
  - **M1:** the first Test-mode enhance is now within noise of a repeat.
- **Handoffs:** gave 19, 21 (with Clara), 22, 25, 33, 41, 43, 56. Received 4, 14, 18, 24, 32, 35, 47, 54.

### Dana (qa-test-engineer, sonnet)
- **Built:** the Playwright configuration, fixtures, e2e specs and the QA gate reports.
- **Files:** `playwright.config.ts`, `scripts/make-fixtures.mjs`, `tests/e2e/**`, `docs/qa/test-results.md`, `docs/qa/screenshots/`. Commits `9411771`, `38c6037`, `f017aa1` (shared), `c47c5dc`.
- **Key results:**
  - **First proof (`fc40349`):** 97 unit tests and 36/36 Playwright tests.
  - **Final gate (`f017aa1`):** 127/127 unit tests and 45/45 Playwright tests (28 e2e and 17 a11y), plus 4 new zoom, error and alt-text specs. SR-041 criteria 1 to 10 and SR-060 pass.
  - **Added specs:** drop and paste upload, WebP export and fallback, the long-task budget (stubbed worker), and a network guard that fails any request outside 127.0.0.1:4173.
  - **Reviewed Kenji's SSIM tests:** confirmed, no blocking issues.
- **Handoffs:** gave 38, 48, 58. Received 8, 14, 18, 27, 28, 34 to 36, 41, 44, 47, 51, 56, 59.

### Sam (accessibility-compat-tester, sonnet)
- **Built:** the WCAG 2.2 AA checklist, axe state tests and keyboard tests, and the accessibility review.
- **Files:** `docs/qa/a11y-checklist.md`, `docs/qa/a11y-review-v0.1.md`, `tests/a11y/{axe-states,keyboard}.spec.ts`. Commits `da2994e`, `fc40349`, `2dd7f1e`, `6a72ddd`.
- **Key results:**
  - **First review (`a66ff96`):** 0 axe violations in 18 state and colour-scheme combinations. 9 findings (A11Y-101 to 109), 2 of them major: no skip link on the docs pages, and the zoomed stage was not keyboard operable.
  - **Re-test after the fix round:** 28/28 a11y tests pass. A11Y-101, 102, 103, 105 and 106 are fixed. axe shows 0 serious or critical violations in 10 states, light and dark (20 scans).
  - **New findings:** A11Y-105b (acceptance wording) and A11Y-110 (mouse drag-to-pan). Neither is a WCAG failure, and the decisions are in `docs/decisions.md`.
- **Handoffs:** gave 36, 59, 60. Received 9, 27, 29, 35, 52, 56.

### Ines (security-privacy-reviewer, opus; read-only)
- **Built:** the CSP and threat checklist, and the security, privacy and licence review.
- **Files:** `docs/security/csp.md`, `docs/security/review-v0.1.md` (both written by the orchestrator from her reports). Commits `66d8005`, `babd83e`, `73e8b14`.
- **Key results:**
  - **Release decision.** First review: v0.1 BLOCKED on H2 (SEC-1, SEC-2: licence files not shipped, Apache-2.0 text missing). Re-review on `f017aa1`: NOT BLOCKED, with no open High or Critical finding.
  - **Browser checks.** A full browser journey made 46 requests, all to 127.0.0.1:4173. `npm audit --omit=dev` found 0 vulnerabilities, and `npm ls @tensorflow/tfjs` shows a single 4.11.0.
  - **Worker CSP (SEC-3).** She found that the page's meta CSP does not cover the workers, so the privacy claim rests on controls W-1, W-2 and W-3 and the e2e network guard.
  - **Delta review.** The bicubic worker passes the SEC-3 conditions: no `fetch`, `importScripts` or dynamic `import()`, and 13 hostile messages were all rejected.
- **Handoffs:** gave 12, 37, 55. Received 10, 14, 19, 23, 27, 30, 41, 44, 53.

### Otto (devops-release-engineer, sonnet)
- **Built:** CI and deploy workflows, the Space card, release policy and rollback steps.
- **Files:** `.github/workflows/{ci,deploy}.yml`, `space/README.md`, `docs/releases.md` (with Clara). Commits `6db2c82`, `62aff7b`, `f82972e`, `8625c8d`, and `f017aa1` (shared).
- **Key results:**
  - **Workflows.** CI runs `npm ci`, the tfjs pin check, typecheck, unit tests, build, licence-file check, e2e and `npm audit`. Deploy is `workflow_dispatch` only, from `main` or a `v*` tag, and reruns every gate before upload.
  - **SEC-14 (after the review).** Deploy now fails a `v*` tag whose commit is not on `main`.
  - **CI result.** GitHub CI is `success` on `f017aa1` and every later commit through `c47c5dc` (`docs/status.md`).
- **Handoffs:** gave 23, 50, 57 (with Clara). Received 11, 19, 21, 36, 37, 39, 40, 55.

### Clara (technical-writer, sonnet)
- **Built:** the README, the MIT LICENSE, the "How it works" and "Resources" pages, the lab report, `docs/releases.md`, the CSP document updates, and this report.
- **Files:** `README.md`, `LICENSE`, `how-it-works.html`, `resources.html`, `docs/report/lab-report.md`, `docs/releases.md`, `docs/security/csp.md` (prose), `docs/build-report.md`. Commits `b48a3c1`, `46b7c5b`, `0472c7f`, `53e84f6`, `4f4a63d`.
- **Key results:** README with run, use and deploy steps ("not yet deployed"), and a lab report that labels the course lab's OpenCV numbers as lab results and keeps them apart from our measurements. After Ines's review she added skip links on both docs pages (A11Y-101), marked csp.md §1.5 verified for Chromium, wrote that the CSP does not protect the workers, and named both workers (SEC-12).
- **Handoffs:** gave 17, 21 (with Priya), 39, 45, 57 (with Otto). Received 7, 13, 18, 23, 35, 37, 44, 55.

## 4. The handoff flow by phase

The log uses these phase labels. Row numbers are from [handoff-log.md](handoff-log.md). "O" is the orchestrator.

```text
P0  Plan (1 row)
    1   user -> O -> Margo: plan the build

P1  Foundations (16 rows)
    2-11   Margo -> Tomas, Kenji, Priya, Lena, Ravi, Clara, Dana, Sam, Ines, Otto   (10 parallel tasks)
    12     Ines -> O -> all: CSP plugin, worker controls W-1..W-3, checklist A-H
    14-16  Kenji -> O -> Priya, Margo, Ines, Dana, Tomas: loadModelDefinition, padding 4;
           O -> Kenji: W-1 test fix (15); Kenji -> Margo: ruling request (16)
    18     Margo -> O -> Priya, Dana, Clara: approved the contract change
    19     Priya -> O -> Kenji, Ines (review), Tomas, Otto (review): worker, client, copy-models

P2  Integration (10 rows; log labels 13, 17, 20-27 as P2)
    13     O -> Clara: README, LICENSE
    17     Clara -> O -> Otto, Margo, Dana: README deploy section review, releases.md
    20     O (from Kenji, Priya, Lena, Ines, Sam, Dana, Clara, Ravi) -> Tomas: full UI (SR-041)
    21-23  Clara+Priya -> Otto (deploy review); Priya -> Kenji (peer review); Otto -> Ines, Margo, Clara (CI gates)
    24-25  Kenji -> Priya, Tomas (review of SR-020); Priya -> Kenji, Tomas (fixes)
    26     Kenji -> O: knowledge upkeep
    27     Tomas -> O -> Dana, Lena, Kenji, Priya, Sam, Ines: UI built, review requests

P3  Local proof (2 rows)
    28     Tomas -> Dana: local proof
    38     Dana -> O -> Tomas, Otto, Margo: 36/36 green, gate PASS with conditions

P4  Reviews, then the fix round (21 rows)
    Reviews:  29 Tomas -> Sam   30 devops etc. -> Ines   31 Tomas -> Lena
              32 Tomas -> Priya  33 Priya+Tomas -> Kenji
              34 Lena (U-01..09)  35 Kenji (parity)  36 Sam (A11Y-101..109)
              37 Ines (BLOCKED on H2)  39 Clara (lab report, csp.md)
    Fix round: 40 Ravi  41 Priya  42 combined list -> Tomas  43 Priya -> Kenji
               44 Margo (scope, SEC-3 accepted)  45 Clara  46 Lena  47 Kenji
               48 Dana  49 Tomas (must-fix done)  50 Otto

Wave 2  Re-checks on f017aa1 (9 rows, still P4)
    51 O -> Dana   52 O -> Sam   53 O -> Ines   54 O -> Priya
    55 Ines (NOT BLOCKED)   56 Priya (budgets pass)   57 Clara+Otto (SEC-12, SEC-14)
    58 Dana (127/127, 45/45 + 4)   59 Sam (28/28)

P5  Sign-off (2 rows)
    60     Sam -> Lena, Margo: docs reworded to shipped behaviour
    61     all experts (via O) -> Margo: SR-095 sign-off
```

Row counts: P0 1, P1 16, P2 10, P3 2, P4 21, wave 2 9, sign-off 2. The total is 61.

The pipeline in `CLAUDE.md` was followed in order. The log does not mark which tasks ran in parallel, but rows 2 to 11 were issued in one step, and so were the wave-1 fixes (rows 40 to 50) and the wave-2 re-checks (rows 51 to 54).

## 5. Peer reviews and what they changed

Each row below is one review, with its handoff row and the change it caused.

| Reviewer | Reviewed | Row | What changed because of it |
|---|---|---|---|
| Ines | Plan, CSP, all P1 work | 12 | CSP is injected at build time. Worker controls W-1 to W-3 became mandatory. Kenji added the same-origin model path (decision 2026-12-07). |
| Kenji | Priya's worker and client | 19, 24 | Client now enforces `maxInputEdge` and checks output size. The UI must downscale before enhancing. Priya fixed it (row 25), and Kenji's Node-leak claim was retracted after checking. |
| Priya, with Kenji | Worker, client and messages (peer review) | 22 | The registry tile-count comment was corrected (`8178bd8`). Kenji later fixed the patch-size note in his knowledge folder (row 26). |
| Otto | Clara's README deploy section and Priya's copy-models | 21, 23 | Added the weights-lock CI gate and the licence gate. Otto confirmed deploys run by hand only. |
| Clara | Otto's deploy steps and release notes | 17 | Created `docs/releases.md`, re-ran the README commands, and added the rollback caveat. |
| Lena | Tomás's UI | 31, 34 | Findings U-01 to U-09. Two High (U-01 focus to Cancel, U-02 hidden quality field) were fixed in the fix round. She approved 6 strings and reworded 4 of them. |
| Sam | Tomás's UI | 29, 36 | Findings A11Y-101 to 109. Fixed: skip links, zoom keyboard pan, focus to Cancel, error position, border contrast. Deferred: A11Y-104, 107, 108, 109. |
| Kenji | Test-mode UI and Priya's fixes | 33, 35 | Confirmed PSNR and SSIM parity. Found M1 (shader compile counted as Enhance) and L1 to L5. Priya fixed M1, and Tomás fixed L1. L5 (Firefox and Safari smoothing) is a known gap. |
| Dana | Tomás's UI (local proof) | 28, 38 | Found the `choose()` race in test helpers, fixed. Reported gaps in drop, paste, WebP and build size. Margo ruled these must be tested (decision 2026-12-07), so Dana wrote 9 new specs (row 48). |
| Ines | The full `dist/` and `src/` | 30, 37 | Release BLOCKED on H2 (SEC-1, SEC-2). Fixes: licence files in `dist/` (Tomás), full Apache-2.0 text (Ravi), CI and deploy gates (Otto), JPEG pre-check (Tomás). |
| Ines | Fix round, bicubic worker | 53, 55 | H2 closed; the bicubic worker passes the SEC-3 conditions; release NOT BLOCKED. Three Info findings followed: SEC-12 (Clara), SEC-13 (Ravi), SEC-14 (Otto). All three were fixed (`4f4a63d`, `155e013`, `8625c8d`). |
| Dana | Kenji's SSIM tests | 47, 51 | Confirmed, with four non-blocking nits (for example, no flat-image case). |
| Priya | Fix round, re-measure on `f017aa1` | 54, 56 | All budgets pass. Long tasks dropped from 2836 ms to 125 ms or less. |
| Sam | Fix round, re-test | 52, 59 | 28/28 a11y tests. Found A11Y-105b and A11Y-110. Margo accepted both with docs reworded (rows 60 and 61, commits `6a72ddd`, `b58e59f`). |
| Margo | Every contested call | 16, 18, 44, 61 | Approved the contract change and tiling padding. Accepted SEC-3 with conditions. Set the fix-round scope and the v0.2 deferrals. |

## 6. Verification evidence

The following table lists the gates and where to read the evidence. Counts are from the files named, not rerun for this report.

| Gate | Result | Evidence |
|---|---|---|
| Typecheck and unit tests | pass; 127/127 unit tests on `f017aa1` (97 at the first proof) | [qa/test-results.md](qa/test-results.md) |
| End-to-end and accessibility tests (Playwright, Chromium, `--trace off`) | 45/45 on `f017aa1` (28 e2e + 17 a11y), plus 4 new zoom, error and alt specs; the first proof had 36/36 | [qa/test-results.md](qa/test-results.md) |
| QA acceptance | SR-041 criteria 1 to 10 pass; SR-060 passes | [qa/test-results.md](qa/test-results.md), "QA gate verdict" |
| Accessibility (WCAG 2.2 AA) | 28/28 a11y tests; axe 0 serious or critical in 10 states, light and dark | [qa/a11y-review-v0.1.md](qa/a11y-review-v0.1.md) §6 |
| Security, privacy, licences | NOT BLOCKED; SEC-1, 2, 4, 5, 6, 10, 11 closed; SEC-12 to 14 fixed after the review; SEC-3 accepted with controls | [security/review-v0.1.md](security/review-v0.1.md) §6 |
| Performance | all budgets pass; long task 2836 ms to 125 ms or less; startup 12.3 KB gzipped; tensors at 24 | [perf.md](perf.md), "Wave-2 re-measure" |
| PSNR and SSIM parity | in-app values match `cv2` and scikit-image; pixel difference 0 for crop and bicubic | [report/results-v0.1.md](report/results-v0.1.md) |
| UX review | U-01 to U-09; 2 High fixed | [design/ux-review-v0.1.md](design/ux-review-v0.1.md) |
| Lab report | written, with lab numbers labelled as lab results | [report/lab-report.md](report/lab-report.md) |
| GitHub CI | `success` on `f017aa1` and later commits through `c47c5dc` | [status.md](status.md), "Done" table |
| Traceability | 34 rows done, R19 and R20 open (conditions 1 and 2), R17 postponed | [traceability.md](traceability.md) |
| Decisions | every contested call recorded with its reason | [decisions.md](decisions.md) |

## 7. Open items and deferred to v0.2

This list follows [status.md](status.md).

### Open items (this environment cannot close them)
- **E4 after the first deploy.** Ines checks on the live Space that only its own origin is contacted, and records the response headers. Any other host is High and blocks the release, except the accepted LIVE-1 redirect of the weight `.bin` files to a host ending in `.hf.co` ([csp.md section 1.6](security/csp.md)). Status: done on 2026-12-08, NOT BLOCKED ([review-v0.1.md section 7](security/review-v0.1.md)); the Lighthouse run is still open. Then the deploy smoke test and a Lighthouse run.
- **Real devices and GPUs.** Every timing so far is on SwiftShader. The `esrgan-slim` ×4 512 px budgets (under 5 s desktop, under 20 s phone) and the provisional input caps (slim 1024 px, medium 768 px) need a real-GPU pass. Touch panning of the zoom region needs a real phone.
- **Firefox and Safari.** Not run (Chromium only). This includes real-Safari WebP fallback (simulated today), `imageSmoothingQuality` (Kenji L5), and worker CSP behaviour.
- **Screen readers.** No NVDA or VoiceOver pass. This blocks the choice on A11Y-104.

### Deferred to v0.2
| ID | What |
|---|---|
| A11Y-104 | Possible double announcement of upload errors |
| A11Y-107 | Repeated identical status not re-announced |
| A11Y-108 | Slider focus ring clipped by the scroll box |
| A11Y-109 | Before and After captions overlap at 320 px with zoom |
| A11Y-110 | Mouse drag-to-pan on the zoomed stage (scrollbar, wheel, keys and touch pan today) |
| U-08 | `--muted` on `--danger-bg` contrast not measured |
| SEC-7 | `license: mit` in the Space front-matter (key not documented for Spaces) |
| SEC-8, SEC-9 | Info: worker CSP header test; action pins, pip hashes, unused CDN fallback string |
| Kenji L4 | Show download time apart from first-use setup in the detail line |
| SR-090, SR-091 | `esrgan-thick` "Best" quality; MAXIM Blurry mode (deferred, not rejected) |
| QA nits | Flat-image SSIM case; mutation check of new assertions; visual-regression baselines |

## 8. Open questions for the user

1. **Test-mode honesty warning.** Kenji asked whether the warning should also show in Test mode when the model's input is under 64 px. In Test mode the app shrinks the image first, so the model's input can be below 64 px even for a larger upload. Today's rule, which you set on 2026-12-04, shows it only when the upload's longest side is under 64 px. Until you answer, the rule stays. If you want a change, it ships as a v0.1.x change with its own test (sign-off condition 4).
2. **Branch and tag protection.** Please set protection for `main` and `v*` tags in the GitHub repository settings (Settings > Rules). This stops a release tag from being moved or deleted. The deploy job already refuses a `v*` tag that is not on `main` (SEC-14), but only a repository setting can restrict who creates or moves tags (Ines §6.7; handoff row 57).

Two other actions are also yours: create the Space and add the `HF_TOKEN` secret when you want to deploy (SR-093). Never paste the token into chat, code or an issue.

— Clara (technical-writer)
