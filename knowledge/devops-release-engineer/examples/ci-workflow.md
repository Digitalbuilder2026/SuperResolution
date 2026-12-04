# Example: `ci.yml` (pull requests + pushes to main)

Target path when adopted: `.github/workflows/ci.yml` (not created by this note). Based on
`docs/github-actions-workflow-syntax.md` and the `github-actions-cicd` skill's step list.

Why it looks like this:
- `permissions: contents: read`: least privilege. CI needs no secrets, so Dependabot and fork PRs work.
- The concurrency group uses `github.head_ref || github.run_id`, so superseded PR runs are cancelled and
  `main` runs are never cancelled (each run id is unique).
- `npm ls @tensorflow/tfjs` fails the build if a second tfjs version sneaks in (pinned-stack rule).
- `npm run e2e` maps to `playwright test --trace off` (repo rule), per the `typescript-vite-frontend` skill.
- Actions use the major tags shown in the current official examples (`checkout@v6`, `setup-node@v7`).

Prerequisite: `package.json` currently has **no `scripts`**. `build`, `test` and `e2e` must exist
before this workflow can pass (frontend-engineer / qa-test-engineer).

```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ${{ github.workflow }}-${{ github.head_ref || github.run_id }}
  cancel-in-progress: true

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v7
        with:
          node-version: 20
          cache: npm
      - name: Install (lockfile only)
        run: npm ci
      - name: Check single tfjs 4.11.0
        run: npm ls @tensorflow/tfjs
      - name: Typecheck and build
        run: npm run build
      - name: Unit tests
        run: npm test
      - name: Install Playwright Chromium
        run: npx playwright install --with-deps chromium
      - name: E2E tests
        run: npm run e2e
      - name: Audit runtime dependencies
        run: npm audit --omit=dev --audit-level=high
```

## Verified
Run on 2026-12-04 in the scratch dir `/tmp/claude-0/s/384962249436/scratchpad/knowledge-work/devops-release-engineer/ex`,
with actionlint 1.7.12 (PyPI `actionlint-py` 1.7.12.25) and ShellCheck 0.11.0 (PyPI `shellcheck-py`) on PATH:

```
$ actionlint ci.yml deploy.yml
exit=0

$ python -I -c "yaml.safe_load(...)"      # PyYAML 6.0.4
ci.yml OK; top-level keys: ['name', True, 'permissions', 'concurrency', 'jobs'] | jobs: ['test']
```
(PyYAML reads the `on` key as boolean `True` because of YAML 1.1. That's normal, and GitHub and
actionlint read it as `on`.)

Not verified: an actual GitHub Actions run (no `.github/workflows` in the repo yet, and no app scripts).
