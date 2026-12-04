# TensorFlow.js backends, memory and warm-up
Source: https://www.tensorflow.org/js/guide/platform_environment
Retrieved: 2026-12-04
Applies to: @tensorflow/tfjs 4.11.0 (page last updated 2022-11-01; not version-specific)

## Notes
- Only one backend is active at a time; `tf.getBackend()` / `tf.setBackend(name)`.
- `webgl`: "currently the most powerful backend for the browser", up to 100x faster than `cpu`. Tensors live in WebGL textures, which the browser does **not** garbage-collect: use `dispose()` or `tf.tidy()`.
- Prefer async `data()` / `array()` over `dataSync()` / `arraySync()` so the UI thread is not blocked.
- Mobile WebGL may only support 16-bit float textures; check `tf.ENV.getBool('WEBGL_RENDER_FLOAT32_CAPABLE')`.
- Shaders compile lazily on the main thread on first use and are cached per shape; weights upload to the GPU on the first prediction. The guide recommends warming up with an input of the same shape.
- `wasm`: portable 32-bit float, can beat WebGL on tiny models; needs its `.wasm` files served (`setWasmPath`).
- `cpu`: slowest, blocks the UI thread; useful for tests or no-WebGL devices.
- `tf.enableProdMode()` removes correctness checks for speed; `tf.enableDebugMode()` logs every op (never in production).

## What this means for SuperResolution
- Timing split: "model load" = `await upscaler.ready`; "enhance" = `upscale()`. The first enhance includes shader compilation unless we warm up; record which.
- Leak check: `tf.memory().numTensors` returned to its baseline (0 -> 0) after `upscale` + `dispose()` in our smoke test.
- 16-bit-float mobile GPUs may give slightly different outputs; PSNR in Test mode can differ by device. Record the backend with every metric.
