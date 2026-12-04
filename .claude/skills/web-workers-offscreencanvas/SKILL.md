---
name: web-workers-offscreencanvas
description: "Running UpscalerJS inference off the main thread with a module Web Worker and OffscreenCanvas, with progress and cancel messages. Use when moving enhancement into a worker or fixing a frozen UI."
---
# Web Workers / OffscreenCanvas

## Why
Inference on the main thread freezes the page. Run it in a module worker; tfjs `webgl` works in workers where `OffscreenCanvas` exists (Chrome, Edge, Firefox, Safari ≥ 16.4). Otherwise fall back to main thread with `awaitNextFrame: true`.

## Pattern
```ts
// main
const worker = new Worker(new URL('./enhance.worker.ts', import.meta.url), { type: 'module' });
const bitmap = await createImageBitmap(file);
worker.postMessage({ type: 'enhance', bitmap, model: 'medium', scale: 4 }, [bitmap]);
worker.onmessage = ({ data }) => { /* {type:'progress',pct} | {type:'done',blob} | {type:'error',message} */ };
// cancel: worker.postMessage({ type: 'abort' })
```
```ts
// worker: draw bitmap to OffscreenCanvas → tf.browser.fromPixels → upscaler.upscale(tensor, {output:'tensor', ...})
// → tf.browser.toPixels into OffscreenCanvas → canvas.convertToBlob() → postMessage({type:'done', blob})
// dispose input & output tensors in finally{}
```
- Transfer `ImageBitmap`/`ArrayBuffer`, don't copy.
- Message protocol is typed in `src/enhance/messages.ts` and shared by both sides.
- One worker, one loaded model; keep it alive between runs.
