# TensorFlow.js tensors and memory (dispose, tf.tidy, tf.memory)
Source: https://www.tensorflow.org/js/guide/tensors_operations
Retrieved: 2026-12-04
Applies to: @tensorflow/tfjs 4.x (the page says it was last updated 2022-11-01); the project pins 4.11.0

## Notes
- A `tf.Tensor` has `rank`, `shape` and `dtype`. The default dtype is `float32`. `bool`, `int32`, `complex64` and `string` also exist.
- Tensors are **immutable**. Every op returns a **new** tensor, so chained ops create intermediates.
- Reading values: `array()` / `data()` are async. `arraySync()` / `dataSync()` exist but "will cause performance issues". Prefer async in production.
- Memory: on webgl, "it is **not sufficient** to let a tf.Tensor go out of scope for its memory to be released". Free tensors with `t.dispose()` or `tf.dispose(t)`.
- `tf.tidy(fn)` disposes every tensor created inside `fn` **except the one it returns**. In the guide's example, the `square()` and `log()` results are freed and the `neg()` result survives.
- `tf.memory()` reports what is currently allocated, including the tensor count (`numTensors`).

## What this means for SuperResolution
- Wrap synchronous op chains (pre/post-processing, slicing patches) in `tf.tidy`. `tf.tidy` cannot cover an `await`. Tensors from async code (`upscaler.upscale(..., { output: 'tensor' })`, `tf.browser.fromPixels` before an await) must be disposed in `finally`.
- Leak assertion for tests and dev builds: record `tf.memory().numTensors` after model load/warmup (the baseline, which holds the model weights), then check that it is equal after every enhance **and after an abort**. Working code: `../examples/tensor-leak-check.md` (Node, cpu) and `../examples/worker-protocol/README.md` (Chromium worker, webgl). The worker example's first draft leaked one tensor per patch (an un-tidied `slice`), and this check caught it.
- `await upscaler.dispose()` when switching model. In the timing example the count went from 25 (slim x4 loaded) to 0.
