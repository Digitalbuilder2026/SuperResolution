# TensorFlow.js platform, backends and flags
Source: https://www.tensorflow.org/js/guide/platform_environment
Retrieved: 2026-12-04
Applies to: @tensorflow/tfjs 4.x (the page says it was last updated 2022-11-01); the project pins 4.11.0

## Notes
- The "environment" is **one global backend** plus a set of flags. Only one backend is active at a time. tfjs usually picks one itself. `tf.getBackend()` reports which one, and `tf.setBackend(name)` switches.
- **webgl**: the guide calls it the most powerful browser backend, "up to 100x faster than the vanilla CPU backend". Tensors live in WebGL textures and ops run as shaders.
  - Ops return a tensor handle **before the GPU work is finished**. Use async `data()` / `array()` instead of `dataSync()` / `arraySync()` so the UI thread is not blocked.
  - The browser does **not** garbage-collect WebGL textures. Free them with `dispose()` or `tf.tidy()` (see `tfjs-tensors-and-memory.md`).
  - Precision: some mobile GPUs only support 16-bit float textures, range about `[0.000000059605, 65504]`. Check with `tf.ENV.getBool('WEBGL_RENDER_FLOAT32_CAPABLE')`. `WEBGL_RENDER_FLOAT32_ENABLED` shows whether 32-bit is in use.
  - Shaders are compiled **lazily on first use**, on the CPU, on the main thread. They are cached, so a second call with the **same input/output shapes** is much faster. Weights are uploaded to the GPU on first use. The guide recommends **warming up** with an input of the same shape before real data.
- **wasm**: CPU acceleration through XNNPACK. You need `setWasmPath` if the `.wasm` files are served from elsewhere. The guide says it is 10 to 30 times faster than plain `cpu` and can beat webgl on **small** models, because each webgl op has a fixed overhead. WebGL wins for most larger models. It has portable 32-bit float precision.
- **cpu**: plain JS, the slowest. It blocks the UI thread. It is useful for tests or when WebGL is missing.
- **node** (tfjs-node): uses the TF C API. Ops complete synchronously and block, so use worker threads in production.
- Flags: `tf.enableProdMode()` removes validation and NaN checks for speed. `tf.enableDebugMode()` logs every op with timing and memory. It is very slow and must never ship.

## What this means for SuperResolution
- Backend order in the worker: `webgl`, then (if we add the exact-version `@tensorflow/tfjs-backend-wasm@4.11.0` and serve its `.wasm`) `wasm`, then `cpu` with a "slow device" warning. ESRGAN models are not "tiny", so webgl should stay first. Measure before changing this.
- Always read results with `await t.data()`, never `dataSync()`, including inside the worker.
- First-run cost is shader compile plus weight upload. Count it under "model load / warmup", not "enhance" (Option A). My timing example shows that for UpscalerJS a warmup with **one real upscale of the same shape** worked better than `upscaler.warmup()` alone. See `../examples/load-vs-enhance-timing/README.md`.
- Fixed patch sizes keep shapes constant, so cached shaders are reused (see `upscalerjs-patch-sizes.md`).
- Phones with float16-only textures may produce wrong output with ESRGAN. Log `WEBGL_RENDER_FLOAT32_CAPABLE` in the dev perf panel and the compat log.
- In tfjs-core 4.11.0, `tf.setBackend()` **resolves `false`** when a backend fails to initialise, and only throws for an unregistered name (from reading `node_modules/@tensorflow/tfjs-core/dist/engine.js`, not from this page). A fallback must check the return value, not only `.catch()`.
