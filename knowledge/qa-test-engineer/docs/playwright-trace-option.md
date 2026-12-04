# Playwright trace option (and screenshot/video recording)
Source: https://playwright.dev/docs/test-use-options
Retrieved: 2026-12-04
Applies to: Playwright docs "stable" as of 2026-12-04 (cross-checked locally with @playwright/test 1.65.2)

## Key points (section "Recording Options")
- `screenshot`, `video` and `trace` are set under `use` in `playwright.config.ts`. The page says that by default "these are turned off".
- Output goes to the test output directory, typically `test-results`.
- `trace` modes and when a trace is kept:

| Mode | Records on | Kept when |
|---|---|---|
| `'off'` | never | none |
| `'on'` | every run | always |
| `'retain-on-failure'` | every run | that run failed |
| `'retain-on-first-failure'` | first run only | first run failed |
| `'retain-on-failure-and-retries'` | every run | failed, or is a retry |
| `'on-first-retry'` | first retry only | always |
| `'on-all-retries'` | every retry | always |

- The docs' own config example uses `trace: 'on-first-retry'`. That is a suggestion, not the default.
- `video` supports the same modes; `screenshot` supports `'off'`, `'on'`, `'only-on-failure'`.
- Traces are opened later in Trace Viewer.

## What this means for SuperResolution
- Project rule: run e2e with `--trace off` (`npm run e2e` = `playwright test --trace off`), and also set `use.trace: 'off'` in config so a copied `on-first-retry` snippet doesn't silently turn tracing back on.
- To debug one failure, rerun only that test with `--trace on` (or `retain-on-failure`) and do not commit the result. `test-results/` must stay out of git.
- Not stated on this page, so not claimed here: the CLI `--trace` flag syntax is documented in the CLI reference, which was not fetched. `--trace off` was confirmed to work by running it locally (see `../examples/02-upload-download-playwright.md`, where no `test-results/` trace was produced).
