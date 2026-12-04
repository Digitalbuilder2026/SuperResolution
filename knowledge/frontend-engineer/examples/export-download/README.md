# Example: export helper (toBlob, JPEG alpha fill, WebP to PNG fallback, file naming, download)

Files: `export-image.ts` (module), `tsconfig.json` (strict, compiles to `out/`), `verify-export.mjs` (Playwright/Chromium check).

## What it shows
- `exportFileName('cat photo.final.PNG', 4, 'image/png')` gives `cat photo.final_enhanced_4x.png`. Only the last
  extension is dropped. Windows `C:\fakepath\` prefixes are stripped. An empty stem becomes `image`. JPEG uses `.jpg`.
- `encodeForExport()` wraps the callback-style `canvas.toBlob` in a Promise and rejects on a `null` blob.
- **JPEG**: draws onto a white canvas first, because JPEG has no alpha channel. Without this, transparent pixels come out black.
- **Fallback**: MDN says that when a type is unsupported, `toBlob` silently produces PNG. So the code reads `blob.type`
  (not the requested type) to choose the extension, and returns `fellBack: true` so the UI can say "WebP isn't supported
  in this browser, saved as PNG". MDN lists Safari / iOS as having no WebP support in `toBlob`.
- The quality value is clamped to 0.5–1.0 and is passed only for lossy formats.
- `triggerDownload()` creates an `<a download>` for an object URL, clicks it, and revokes the URL after a short delay.

## Verified
Run on 2026-12-04 in a scratch copy: TypeScript 6.0.2, Node v22.23.5, Playwright 1.63.0 (global install),
`chromium.launch()` headless with no options. The page is served from a routed fake origin `http://app.test/`.
The script checks four things:
- `download.suggestedFilename()`
- the MIME type sniffed from the downloaded file's **magic bytes**
- `blob.type`
- a decoded pixel from the canvas's transparent right half

The fallback case simulates Safari by patching `toBlob` to ignore `image/webp`.

```
$ tsc -p tsconfig.json && node verify-export.mjs
png  {
  suggested: 'cat photo.final_enhanced_4x.png',
  sniffed: 'image/png',
  type: 'image/png',
  fileName: 'cat photo.final_enhanced_4x.png',
  fellBack: false,
  rightHalfPixel: [ 0, 0, 0, 0 ]
}
jpeg {
  suggested: 'scan_enhanced_2x.jpg',
  sniffed: 'image/jpeg',
  type: 'image/jpeg',
  fileName: 'scan_enhanced_2x.jpg',
  fellBack: false,
  rightHalfPixel: [ 254, 255, 253, 255 ]
}
webp {
  suggested: 'pixel-art_enhanced_8x.webp',
  sniffed: 'image/webp',
  type: 'image/webp',
  fileName: 'pixel-art_enhanced_8x.webp',
  fellBack: false,
  rightHalfPixel: [ 0, 0, 0, 0 ]
}
webp->png fallback {
  suggested: 'pixel-art_enhanced_8x.png',
  sniffed: 'image/png',
  type: 'image/png',
  fileName: 'pixel-art_enhanced_8x.png',
  fellBack: true,
  rightHalfPixel: [ 0, 0, 0, 0 ]
}
ALL EXPORT CHECKS PASSED
```
The JPEG transparent area decodes as near-white `[254,255,253]` because JPEG is lossy. It is not black, and that is the property being tested.
Only Chromium was run. Real Safari and Firefox behaviour was **not** verified here; that belongs in the accessibility-compat tester's matrix run.
