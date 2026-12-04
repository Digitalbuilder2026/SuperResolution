# Playwright downloads
Source: https://playwright.dev/docs/downloads
Retrieved: 2026-12-04
Applies to: Playwright docs "stable" as of 2026-12-04 (cross-checked locally with @playwright/test 1.65.2)

## Key points
- Every download emits `page.on('download')`. The `Download` object gives the URL, the suggested file name and the payload.
- Files are saved to a temporary folder and "are deleted when the browser context that produced them is closed". Read or `saveAs()` them inside the test.
- Recommended pattern: create `page.waitForEvent('download')` **before** the click (not awaited), click, then await the promise.
- `download.saveAs(path)` waits for the download to finish; `download.path()` is used in the docs' event variation.
- A bare `page.on('download', ...)` handler forks control flow. The docs warn the scenario "might end while you are downloading a file", so prefer `waitForEvent`.
- `downloadsPath` in `browserType.launch()` sets where downloads are kept.

## What this means for SuperResolution
- Export tests (`R3`) assert `download.suggestedFilename()` equals `<stem>_enhanced_<scale>x.<ext>` (naming from `image-export-formats`).
- Check the content, not only that a download happened. Read the bytes and assert magic bytes (PNG `89 50 4E 47 0D 0A 1A 0A`, JPEG `FF D8 FF`, WebP `RIFF....WEBP`), plus PNG IHDR width/height for the expected scale. Verified pattern: `../examples/02-upload-download-playwright.md`.
- Our export uses an `<a download>` with a blob URL, which Playwright reports as a normal download event (verified in the example).
