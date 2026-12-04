---
name: github-actions-cicd
description: "GitHub Actions CI/CD for this project: install, typecheck, test, build, and deploy dist/ to the Hugging Face Space with an HF token secret. Use when creating or editing workflows in .github/workflows."
---
# CI/CD with GitHub Actions

## ci.yml (on pull_request and push to main)
Steps: checkout → setup-node **22** (`node-version: 22`, needs ≥ 22.12 for current Vitest/Vite; decision 2026-12-04) with npm cache → `npm ci` → `npm run build` (includes `tsc --noEmit`) → `npm test` → `npx playwright install --with-deps chromium` → `npm run e2e` → `npm audit --omit=dev --audit-level=high`.

## deploy.yml (on push to main, after CI passes; also workflow_dispatch)
```yaml
- run: npm ci && npm run build
- run: pip install "huggingface_hub==2.6.0"   # provides the `hf` CLI; `huggingface-cli` no longer exists
- run: hf upload Digitalbuilder2026/superresolution dist . --repo-type=space --commit-message "Deploy ${{ github.sha }}"
  env:
    HF_TOKEN: ${{ secrets.HF_TOKEN }}
```
- Upload the Space `README.md` (with front-matter) alongside `dist/` contents.
- `hf upload` **creates the repo if it does not exist**: check the Space exists first (`HfApi().repo_info(..., repo_type="space")`) so a typo can't create a new public repo. Add `--delete="*"` to make the Space mirror `dist/` exactly.
- Worked, linted examples: `knowledge/devops-release-engineer/examples/`.
- `HF_TOKEN` = fine-grained write token for that Space only, stored as a repository secret. Never echo it.
- Use `concurrency: deploy` so deploys don't overlap; pin actions to major versions (`actions/checkout@v4`).
