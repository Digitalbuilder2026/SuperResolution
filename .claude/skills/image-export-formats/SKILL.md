---
name: image-export-formats
description: "Reading uploads and exporting enhanced images: canvas, Blob, PNG/JPEG/WebP encoding, quality, EXIF orientation, file naming and download. Use when building upload decoding, the export button, or format/size options."
---
# Image formats, canvas & export

## Decode uploads
- Accept `image/png`, `image/jpeg`, `image/webp` (and `image/gif`, first frame only).
- Use `createImageBitmap(file, { imageOrientation: 'from-image' })` so EXIF rotation is applied.
- Downscale to the input cap on a canvas before inference; keep the original for the "before" view.

## Export
```ts
function download(canvas: HTMLCanvasElement, name: string, type = 'image/png', quality = 0.92) {
  canvas.toBlob(b => {
    if (!b) throw new Error('encode failed');
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 0);
  }, type, quality);
}
```
- Formats: PNG (lossless, default), JPEG and WebP with quality slider 0.5–1.0. Safari < 14 lacks WebP encoding → fall back to PNG and tell the user.
- File name: `<original-stem>_enhanced_<scale>x.<ext>`.
- JPEG has no alpha: fill white before encoding images with transparency.
- `upscale()` returns a base64 data URL: draw it into an `Image` then a canvas to re-encode; do not offer the data URL directly as the download for large images.
- Canvas limits: keep output ≤ 16384 px per side and ≤ ~268 MP (Safari is stricter, ~16 MP) — block 8× on large inputs.
