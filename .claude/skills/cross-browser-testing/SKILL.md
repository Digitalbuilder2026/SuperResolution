---
name: cross-browser-testing
description: "Browser and device compatibility matrix and procedure for an in-browser ML app (WebGL, OffscreenCanvas, WebP encoding, memory limits). Use when planning compatibility testing or triaging a browser-specific bug."
---
# Cross-browser & device testing

## Matrix (must pass)
| Browser | Platforms | Notes |
|---|---|---|
| Chrome / Edge latest | Win, macOS, Android | Reference platform |
| Firefox latest | Win, macOS | Check worker + webgl |
| Safari ≥ 16.4 | macOS, iOS | Lower canvas/memory limits, WebP encoding |
| Low-end Android (≈4 GB RAM) | Chrome | slim model only; verify graceful errors |

## Feature checks per run
WebGL backend active (else fallback message), OffscreenCanvas worker path or main-thread fallback, upload via picker/drop/paste, each export format, cancel mid-run, 8× disabled on oversized inputs.

## Automation
Playwright projects: `chromium`, `firefox`, `webkit`, plus `devices['Pixel 7']` and `devices['iPhone 14']` emulation. Emulation does not reproduce real GPU limits — do at least one real-device pass per release and log results in `docs/qa/compat.md`.
