---
name: upscalerjs-api
description: "How to use UpscalerJS 1.0.0 in this project: constructor, model imports, upscale() options (patchSize, padding, progress, signal, output, awaitNextFrame), warmup, abort and dispose. Use whenever writing or reviewing code that loads a model or enhances an image."
---
# UpscalerJS API (upscaler@1.0.0)

Pinned versions (do not change without the Project Lead): `upscaler@1.0.0`, `@tensorflow/tfjs@4.11.0` (peer dependency is `~4.11.0`; newer tfjs is NOT supported), `@upscalerjs/esrgan-{slim,medium,thick}@1.0.0`, `@upscalerjs/maxim-deblurring@0.1.0`.

## Load a model
```ts
import * as tf from '@tensorflow/tfjs';          // must be imported once so a backend registers
import Upscaler from 'upscaler';
import x4 from '@upscalerjs/esrgan-medium/4x';    // subpaths: /2x /3x /4x /8x
import deblur from '@upscalerjs/maxim-deblurring';

const upscaler = new Upscaler({ model: x4 });
await upscaler.ready;                              // model weights downloaded
await upscaler.warmup([{ patchSize: 64, padding: 2 }]); // optional, avoids first-run jank
```
Default `new Upscaler()` uses `@upscalerjs/default-model` (small 2×).

## Enhance
```ts
const controller = new AbortController();
const src: string = await upscaler.upscale(imageElOrUrlOrTensor, {
  output: 'base64',          // or 'tensor' (caller must dispose it)
  patchSize: 64,             // tile size; smaller = less GPU memory, slower
  padding: 2,                // overlap to hide tile seams; keep > 0 when patching
  awaitNextFrame: true,      // yields to the UI between patches
  signal: controller.signal, // controller.abort() cancels
  progress: (pct, slice) => setProgress(pct), // pct is 0..1
});
```
`upscaler.abort()` cancels all in-flight work; an aborted call rejects with an AbortError — catch it and reset UI.

## Lifecycle rules
- One `Upscaler` instance per model; reuse it. Switching scale/model → `await old.dispose()` then create a new one.
- Inputs accepted: `HTMLImageElement`, image URL / data URL, `tf.Tensor3D`.
- Weights load from jsDelivr (`cdn.jsdelivr.net/npm/<pkg>@<ver>/models/...`) by default; see `model-weight-hosting` to self-host.
- Cap input size (default max 1024 px long edge for slim/medium, 512 px for thick/maxim) before calling `upscale`.
