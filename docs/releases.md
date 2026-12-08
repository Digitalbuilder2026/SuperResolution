# Releases

Owner: devops-release-engineer (Otto). Deploys are run by hand from GitHub Actions (`deploy.yml`, `workflow_dispatch`), and only from `main` or a `v*` tag (other refs skip the job). No deploy has happened yet (SR-093 is postponed until the Space and the `HF_TOKEN` secret exist).

## Versioning policy
- Semver tags `vX.Y.Z` on `main`. `package.json` `version` matches the tag.
- MAJOR: a breaking change to the user-facing behaviour or the pinned stack (needs Project Lead approval). MINOR: a new feature (for example "Best" quality with esrgan-thick, Blurry mode). PATCH: fixes, docs and copy only.
- Pinned versions (`@tensorflow/tfjs` 4.11.0, `upscaler` 1.0.0, `@upscalerjs/*`) change only with Project Lead approval, and say so in the release notes.
- Release checklist: CI green on `main`; `npm audit --omit=dev --audit-level=high` clean; `git diff --exit-code docs/weights.lock` clean after a build; QA and security sign-off; Project Lead approval; the user has added `HF_TOKEN`. Then tag, add the notes below, and run the deploy workflow.
- The deploy job re-runs its own gates before any upload, so it does not depend on a past CI run (and a rollback to an old tag works): licence-file check (`dist/THIRD_PARTY_NOTICES.md` containing 'TERMS AND CONDITIONS FOR USE', and `dist/LICENSE`), `npm audit --omit=dev --audit-level=high`, unit tests, Chromium e2e. CI runs the same licence check after build.
- `space/README.md` front-matter carries `license: mit` (not listed on the Spaces config reference page; it is general repo-card metadata). Confirm the Hub accepts it at the first deploy.
- Actions stay pinned to major tags (`@v6`, `@v7`); SHA pinning was not done because no trustworthy local source for the SHAs exists (SEC-9, optional).
- Recommended repo setting (the user adds it, Settings > Rules or Tags > tag protection/ruleset for pattern `v*`): restrict who can create, move or delete `v*` tags, so a release tag cannot be re-pointed. The deploy job also fails any `v*` tag whose commit is not an ancestor of `origin/main` (SEC-14).
- Tag only when `.github/workflows/deploy.yml` and `space/README.md` are in the tagged commit, because a rollback runs the workflow file from that tag.

## Rollback
1. In GitHub, go to Actions > "Deploy to Hugging Face Space" > Run workflow.
2. In the ref selector choose the previous good `vX.Y.Z` tag (not `main`).
3. Run it. The job rebuilds that tag, uploads it with `--delete="*"` so the Space mirrors it exactly, and polls until `version.txt` shows that tag's commit.
4. Check the live URL (page loads, 2x enhance works). Record the rollback and its reason under the bad release below.

Choosing a tag in the ref selector is standard GitHub behaviour but has not been rehearsed here. Confirm it on the first rollback drill.

## Unreleased — v0.1.0
Not tagged and not deployed. Signed off by the project lead on 2026-12-07 (SR-095) with four conditions; the deploy (SR-093) is postponed by the user until the Space and the `HF_TOKEN` secret exist. State from `docs/status.md`, on `main` at `f017aa1` plus docs commits.

What v0.1.0 contains:
- Browser-only enhancement with ESRGAN slim ("Fast") and ESRGAN medium ("Balanced") at 2x, 3x and 4x, run in a Web Worker with progress and Cancel (SR-011, SR-020, SR-021, SR-041). Model weights are self-hosted and hashed in `docs/weights.lock`.
- Bicubic baseline shown next to the AI result, with the bicubic image made in a second worker so the page stays responsive. Compare slider with keyboard control and a zoom region.
- Test mode with PSNR and SSIM that match `cv2.PSNR` and scikit-image (SR-010, SR-031), and the honesty warning for images under 64 px on the longest side.
- Upload validation (type sniffing, 20 MB, 25 megapixels, JPEG header pre-check), PNG, JPEG and WebP export, two CC0 sample photos, "How it works" and "Resources" pages.
- Content Security Policy added at build time, licence files shipped in `dist/`, and an end-to-end guard that fails any request outside the app's own origin.
- README with run and deploy steps, MIT LICENSE, third-party notices, the lab report (`docs/report/lab-report.md`, SR-092) and the build report (`docs/build-report.md`, SR-053).

Fix round (done): licence files in `dist/` (SEC-1, SEC-2), bicubic off the main thread, focus, zoom and skip-link fixes (A11Y-101, 102, 103, 105, 106), JPEG pre-check (SEC-5), and CI and deploy gates (SEC-4, SEC-14).

Gates passed on `f017aa1`: 127/127 unit tests; 45/45 Playwright tests plus 4 new specs (Chromium); 28/28 accessibility tests; security review not blocked; performance budgets met (longest main-thread task 125 ms or less, startup JavaScript 12.3 KB gzipped); GitHub CI success. Evidence: `docs/build-report.md` section 6.

Conditions still open (from `docs/status.md`):
1. Push the sign-off commit with CI green (R20).
2. At the first deploy, check on the live Space that only its own origin is contacted (E4), then run the smoke test. The one accepted exception is LIVE-1: the weight `.bin` files are redirected to a host ending in `.hf.co` (`docs/security/csp.md` section 1.6). E4 ran on 2026-12-08 and was NOT BLOCKED (`docs/security/review-v0.1.md` section 7).
3. Apply the user's answer on the Test-mode honesty warning, if it differs from today's rule, as a v0.1.x change.

Known limits: no Firefox, Safari, real-device, real-GPU or screen-reader testing yet; all timings are from a software GPU. Deferred to v0.2: items A11Y-104, 107 to 110, U-08, SEC-7 to 9, `esrgan-thick` "Best" quality (SR-090) and MAXIM Blurry mode (SR-091). See `docs/status.md`.
