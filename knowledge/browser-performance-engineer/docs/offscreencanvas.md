# OffscreenCanvas
Source: https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas
Retrieved: 2026-12-04
Applies to: current browsers (MDN living documentation as of the retrieval date; compat data as shown on the page)

## Notes
- `OffscreenCanvas` is a canvas that is not tied to the DOM. It is **available in Web Workers** and is a **transferable** object.
- The page marks it **Baseline "widely available"** (across browsers since March 2023), with a note that some parts vary in support.
- API: `new OffscreenCanvas(w, h)`, `width`/`height`, `getContext()` (returns `null` if the context type is unsupported or a different type was already obtained), `convertToBlob()` (encode to a `Blob`), `transferToImageBitmap()`. Events: `contextlost` / `contextrestored` (for the 2D context).
- Two usage patterns: (1) render offscreen, then `transferToImageBitmap()` and show it in a `bitmaprenderer` canvas; (2) `canvas.transferControlToOffscreen()` on the main thread, `postMessage({ canvas }, [canvas])` to a worker, and draw there. `requestAnimationFrame` also works in workers.
- Compat table on the page (first versions with full support):
  - `OffscreenCanvas`: Chrome 69, Edge 79, Firefox 105, Safari 16.4, Safari iOS 16.4, Chrome Android 69, Samsung 10.
  - **`webgl` context** (and `webgl2`) on OffscreenCanvas: Chrome 69, Edge 79, Firefox 105, **Safari 17 / Safari iOS 17**.

## What this means for SuperResolution
- tfjs webgl inside a worker needs a WebGL context on an `OffscreenCanvas`. According to this compat table, **Safari 16.4 to 16.x has OffscreenCanvas but not its `webgl` context**. Our skill text says "Safari ≥ 16.4" for the worker + webgl path. Based on this page the worker-webgl path needs **Safari 17+**. On Safari 16.4 to 16.x, use either worker + cpu/wasm (slow) or the main-thread fallback with `awaitNextFrame: true`. Feature-detect, don't sniff: in the worker, try `new OffscreenCanvas(1,1).getContext('webgl')`, and check which backend `tf.getBackend()` actually reports after init. I have not tested this on a real Safari, so the accessibility/compat tester should confirm it.
- Output encoding in the worker: `convertToBlob({ type, quality })` lets the worker return a ready-to-download Blob (transferable path), so the main thread does no encoding.
- Handle context loss: our `tfjs-memory-backends` skill (not this page) says a lost GPU context usually means "input or patch too large". Report it as a typed `error` and suggest a smaller `patchSize` / input cap.
