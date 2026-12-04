# UpscalerJS `execute()` / `upscale()` options
Source: https://upscalerjs.com/documentation/api/execute (also fetched https://upscalerjs.com/documentation/api/upscale, which only says "Alias for execute")
Retrieved: 2026-12-04
Applies to: UpscalerJS docs "current" version as served on 2026-12-04 (our pin: upscaler 1.0.0; the page does not state a version number)

## Notes
- `upscale` and `execute` are aliases: "Processes a given image through a specified neural network."
- Returns `Promise<Tensor3D | string>`, an enhanced image.
- Options:
  - `signal?: AbortSignal`: aborts the operation. (The docs text says "abort the warmup process", which looks copied
    from the warmup page; the linked guide is about cancelling requests.)
  - `awaitNextFrame?: boolean`: awaits `tf.nextFrame()` on each cycle, so the UI thread is released more often and
    abort signals are noticed sooner.
  - `output?: 'base64' | 'tensor'`: defaults to `"base64"` in the browser and `"tensor"` in Node.js.
  - `patchSize?: number` and `padding?: number`: tiling. See the docs' patch-size guide.
  - `progress?: Progress`: callback, used "if `execute` is called with a `patchSize` argument".
  - `progressOutput?: 'base64' | 'tensor'`: the type of the partial result passed to `progress`.
- Doc example: `upscaler.execute(image, { output: 'base64', patchSize: 64, padding: 2, progress })`.

## What this means for SuperResolution
- **The progress bar only works when `patchSize` is set.** Without it there is no progress callback, so always pass `patchSize`
  (the default and fallback values belong to the browser-performance engineer).
- Pass an `AbortController.signal` for Cancel, together with `awaitNextFrame: true` on the main-thread path, so Cancel and the UI stay responsive.
- In the browser, the default output is a base64 string. For export, draw it into an `Image`, then onto a canvas, then call `toBlob`
  (see `canvas-toblob-export.md`). Do not hand out the data URL as the download.
- If `output: 'tensor'` is used (worker path), the caller owns the tensor and must dispose it.
- For the "load vs enhance" timing (Option A): time model construction/`ready` separately from the `upscale()` call. The
  lazy-chunk load is a third, separate phase (`../examples/vite-lazy-upscaler/`).
- This page does not document the cancellation error type or the `progress` argument signature. Check the cancel/progress
  guides or `node_modules/upscaler` types before relying on details. They are not recorded here.
