# UpscalerJS execute / upscale options
Source: https://upscalerjs.com/documentation/api/execute
Retrieved: 2026-12-04
Applies to: upscaler 1.0.0 (the docs site is "current"; behaviour below was also checked against node_modules/upscaler 1.0.0)

## Notes
- `upscale` is an alias for `execute`: "Processes a given image through a specified neural network."
- Options:
  - `signal?: AbortSignal` cancels the request (docs text mentions "warmup", but it is the execute option; we verified it aborts `upscale`).
  - `awaitNextFrame?: boolean` awaits `tf.nextFrame()` each cycle, so the UI thread is released more often and aborts are noticed sooner.
  - `output?: 'base64' | 'tensor'`: browser default `"base64"`, Node default `"tensor"`. A returned tensor must be disposed by the caller.
  - `patchSize?`, `padding?`: tiling (see `upscalerjs-patch-sizes.md`).
  - `progress?`: called only "if `execute` is called with a `patchSize` argument".
  - `progressOutput?`: format of the patch passed to `progress`.
- Returns `Promise<Tensor3D | string>`.

## Verified in node_modules/upscaler 1.0.0 (not on the page)
- A model definition with an explicit `path` is loaded from that URL; otherwise UpscalerJS tries jsDelivr then unpkg (`https://cdn.jsdelivr.net/npm/<name>@<version>/<path>`).
- An aborted call rejects with `Upscaler.AbortError`, whose `name` is `"Error"` (message "The upscale request received an abort signal"). Detect it with `instanceof Upscaler.AbortError` (or the `AbortError` export), not `e.name === 'AbortError'`.

## What this means for SuperResolution
- Always pass `patchSize` + `padding` (progress bar works only then) and an `AbortSignal` from the Cancel button.
- Use `output: 'base64'` for display; if the worker needs `'tensor'`, dispose it after reading pixels.
- Registry entries carry `path` when we self-host weights; leaving it out means a CDN fetch (CSP must allow it).
