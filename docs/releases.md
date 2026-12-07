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
Not tagged and not deployed. Built so far (from `docs/status.md`, P1 done on 2026-12-07):
- Vite + TypeScript app scaffold, config and scripts (SR-001); upload validation, decode and the honesty rule (SR-002); export and formatting helpers (SR-003).
- Bicubic baseline and shared image type (SR-010); model registry and definitions for esrgan-slim and esrgan-medium at x2/x3/x4 (SR-011); PSNR/SSIM and Test mode math (SR-031).
- Self-hosted model weights copied from the pinned npm packages, hashed in `docs/weights.lock` (SR-021); worker protocol, worker and client (SR-020, finishing).
- Wireframes and copy (SR-040); sample photos and licences (SR-005); third-party notices (SR-006); "How it works" and "Resources" pages (SR-050, SR-051).
- Playwright config, fixtures and e2e specs (SR-060); accessibility checklist and axe spec (SR-070); CSP and threat checklist (SR-080).
- CI and deploy workflows and the Space card (SR-085); README with deploy steps (SR-052, in progress).

Not in v0.1.0: esrgan-thick "Best" quality (SR-090), MAXIM Blurry mode (SR-091), lab report (SR-092), the Space deploy (SR-093).
