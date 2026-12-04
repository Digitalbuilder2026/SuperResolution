---
name: git-github-workflow
description: "Team Git/GitHub workflow for this repo: branches, commits, pull requests, reviews and how work products are recorded. Use when committing, opening a PR, reviewing, or handing off work."
---
# Git / GitHub workflow

- Repo: `Digitalbuilder2026/SuperResolution`. `main` is always deployable.
- Branch per task: `feat/<slug>`, `fix/<slug>`, `docs/<slug>`, `chore/<slug>`.
- Commits: imperative subject ≤ 72 chars ("Add compare slider"), body explains why.
- PRs: small (< 400 lines changed where possible), link the backlog item, include screenshots for UI, list tests run.
- Review: at least one other expert reviews (code → FE/BP/QA; security-relevant → SP; docs → TW).
- Do not push directly to `main` unless the Project Lead/user explicitly allows it.
- Never commit secrets, `node_modules/`, `dist/`, or large binaries (> 10 MB → Git LFS or don't commit).
- Hand-offs: write outputs to files in the repo (`docs/…`, code, tests) and summarise them in your report to the orchestrator.
