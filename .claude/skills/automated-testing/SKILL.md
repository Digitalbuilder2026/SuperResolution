---
name: automated-testing
description: "Automated test strategy for this repo: Vitest unit tests, Playwright e2e (run with --trace off), fixture images, metric and memory-leak assertions, and visual regression. Use when writing tests, adding CI test steps, or verifying a change."
---
# Automated testing

## Layers
- **Unit (Vitest)**: `metrics.ts` (PSNR/SSIM known values), `image.ts` (resize caps, file naming, format fallback), message protocol types.
- **Integration (Vitest + jsdom or browser mode)**: upscaler wrapper with the small default model on a 16×16 fixture → output is 2× size; `tf.memory().numTensors` back to baseline.
- **E2E (Playwright)**: upload fixture → enhance (slim 2×) → slider moves → download event has expected filename and MIME; cancel works; oversize file rejected; axe has no serious violations.
- **Visual regression**: `expect(page).toHaveScreenshot()` for main UI states (not for model output pixels, which vary by GPU).

## Rules
- Run e2e with `--trace off` (use `--trace on` only to debug a failure).
- Fixtures in `tests/fixtures/` (tiny, committed, licence-free; generated or own photos).
- Model weights in CI: allow the jsDelivr fetch or serve from `node_modules` via Vite; never hit third-party APIs.
- Never skip or delete a failing test to get green; fix or escalate.
