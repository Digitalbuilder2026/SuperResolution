# createImageBitmap() for decoding uploads
Source: https://developer.mozilla.org/en-US/docs/Web/API/Window/createImageBitmap
Retrieved: 2026-12-04
Applies to: Baseline widely available since September 2021 (some options vary); MDN page last modified 2025-06-23

## Notes
- `createImageBitmap(image, options?)` or `(image, sx, sy, sw, sh, options?)` returns a `Promise<ImageBitmap>`. Sources include
  `Blob` (so a `File` works directly), `HTMLImageElement`, `HTMLCanvasElement`, `ImageData`, `OffscreenCanvas`, `VideoFrame`.
- Options:
  - `imageOrientation`: `from-image` (follow EXIF orientation; the default) or `flipY`. Per the compat table, `none` is
    non-standard and unsupported in the major browsers.
  - `premultiplyAlpha`: `none` | `premultiply` | `default`.
  - `colorSpaceConversion`: `none` | `default`.
  - `resizeWidth`, `resizeHeight`, `resizeQuality`: `pixelated` | `low` (default) | `medium` | `high`.
- Compat highlights: Safari 15+ for the method. The `from-image` value needs Chrome 112, Firefox 111 and Safari 16.
  `resizeQuality` is in Firefox only from 149. `premultiplyAlpha` is in Safari from 17.
- A `WorkerGlobalScope.createImageBitmap()` also exists, so decoding can happen inside a worker.

## What this means for SuperResolution
- Decode with `createImageBitmap(file, { imageOrientation: 'from-image' })` inside try/catch. A rejection means the file is
  damaged or unsupported, so show a friendly error. Run the pixel-cap check (`checkPixels`, 25 MP) on `bitmap.width/height`
  before any other work, and `bitmap.close()` on rejection.
- `from-image` is the default, but we pass it explicitly anyway. Our targets (Chrome/Edge 111+, Firefox 114+, Safari 16.4+) all support it.
- `resizeWidth`/`resizeHeight` are a cheap way to downscale to the model input cap. Do not rely on `resizeQuality`
  being honoured in older Firefox. For the **bicubic baseline** (Option A) use a canvas `drawImage` with
  `imageSmoothingQuality: 'high'`. Ask the CV/ML engineer which resampler the PSNR protocol needs, because browser
  "high" quality is not guaranteed to be bicubic. (This is an open question, not a fact from this page.)
- The bitmap can be transferred to the enhance worker, which also has `createImageBitmap`.
