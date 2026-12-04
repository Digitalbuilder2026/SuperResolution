# Playwright visual comparisons (toHaveScreenshot)
Source: https://playwright.dev/docs/test-snapshots
Retrieved: 2026-12-04
Applies to: Playwright docs "stable" as of 2026-12-04 (cross-checked locally with @playwright/test 1.65.2)

## Key points
- `await expect(page).toHaveScreenshot()` compares against a stored reference. On the first run there is no reference: the test fails with "A snapshot doesn't exist ... writing actual" and writes one.
- Generation takes screenshots "until two consecutive screenshots matched", then saves the last one.
- Snapshots go in `<test file>-snapshots/`, named `<name>-<project/browser>-<platform>.png`. Different browsers and platforms need different baselines. Name a snapshot explicitly with `toHaveScreenshot('landing.png')`; `.webp` names store lossless WebP.
- Warning from the docs: rendering "can vary based on the host OS, version, settings, hardware, power source ..., headless mode". Generate and compare baselines in the same environment.
- Update baselines with `npx playwright test --update-snapshots`.
- Hover effects get captured; move the mouse away (`page.mouse.move(-1, -1)`) first.
- Tolerances (pixelmatch): `threshold` (0 strict to 1 lax, default `0.2`) and `maxDiffPixels` (unset by default). Set them per call or in `expect.toHaveScreenshot` in config.
- `stylePath` injects CSS during the screenshot to hide volatile elements.
- `expect(value).toMatchSnapshot(name)` compares text or binary data. Snapshot folders should be committed and reviewed.

## What this means for SuperResolution
- Use visual regression for **UI states only** (empty state, loaded, progress, compare slider, error banner), not for model output pixels, which vary by GPU (rule from the `automated-testing` skill, and consistent with the docs' environment warning).
- Generate baselines in CI's Linux Chromium, not on a laptop, or the `-linux` versus `-darwin` names and rendering will not match.
- Hide the enhanced canvas and any timing or progress text with `stylePath` or `mask` so screenshots stay deterministic.
- Model quality is checked numerically (PSNR in Test mode, lab convention within 0.02 dB), not by screenshot.
