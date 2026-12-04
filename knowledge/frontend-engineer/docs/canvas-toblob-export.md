# HTMLCanvasElement.toBlob() for export
Source: https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob
Retrieved: 2026-12-04
Applies to: all evergreen browsers (Baseline widely available since January 2020); MDN page last modified 2026-10-12

## Notes
- Signature: `toBlob(callback, type?, quality?)`. It returns `undefined`; the result comes through the callback.
- The callback may receive **`null`** "if the image cannot be created for any reason".
- `type` defaults to `image/png`. If the given format is not supported, the data is exported as `image/png`. There is no
  error: the fallback is silent. Browsers must support PNG; "many" also support JPEG and WebP.
- `quality` is a number 0–1, used only for lossy formats (JPEG, WebP). If it is missing or out of range, the browser uses its default.
- Throws `SecurityError` if the canvas is not origin-clean (it was drawn from a cross-origin image without CORS).
- The output carries 96 dpi where the format supports resolution metadata.
- Compat table: `image/webp` encoding is supported in Chrome 50, Firefox 96 and Edge 79, but has **No support** in Safari, Safari on
  iOS and WebView on iOS. `image/jpeg` and `image/png` are supported everywhere listed.
- Object URLs: revoke them with `URL.revokeObjectURL()` when they are no longer needed, to free memory.

## What this means for SuperResolution
- Promise-wrap `toBlob` and reject on `null` (large canvases can fail to encode). See `../examples/export-download/export-image.ts`.
- **Decide the extension from `blob.type`, not from the format the user picked.** On Safari, asking for WebP gives a PNG.
  Name it `.png` and tell the user. Verified by simulation in Chromium. Real Safari is not yet verified.
- Clamp the quality slider to the 0.5–1.0 UI range, and pass it only for JPEG/WebP.
- The enhanced canvas is drawn from our own `blob:`/data URLs, so it stays origin-clean. If model output were ever drawn
  from a cross-origin URL without CORS, export would throw `SecurityError`.
- JPEG has no alpha. Fill white before encoding (verified: the transparent area decodes as ~[254,255,253], not black).
- Revoke the download object URL after the click. Revoke the compare-view URLs when the image is replaced.
