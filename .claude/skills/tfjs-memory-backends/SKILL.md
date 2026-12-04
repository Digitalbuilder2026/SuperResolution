---
name: tfjs-memory-backends
description: "TensorFlow.js 4.11 backends (webgl, wasm, cpu, webgpu) and tensor memory management (tf.tidy, dispose, tf.memory). Use when debugging slow inference, GPU crashes, memory leaks, or choosing a backend."
---
# TensorFlow.js backends & memory (tfjs 4.11.0)

## Backends
- `webgl` — default in browsers, fastest broadly available. Use it.
- `wasm` — fallback for no-WebGL devices; needs `@tensorflow/tfjs-backend-wasm@4.11.0` (same exact version) and its `.wasm` files served.
- `cpu` — last resort, very slow; warn the user.
- `webgpu` — experimental in 4.11; do not ship as default.
```ts
// In tfjs 4.11, setBackend RESOLVES false when a backend fails to initialise;
// it only throws for an unregistered name. Check the return value.
async function pickBackend(order = ['webgl', 'cpu']) {
  for (const name of order) {
    try { if (await tf.setBackend(name)) return name; } catch { /* not registered */ }
  }
  throw new Error('No TensorFlow.js backend could start');
}
await pickBackend();
await tf.ready();
console.info('backend', tf.getBackend());
```

## Memory rules
- Every tensor you create must be disposed: wrap sync code in `tf.tidy(() => ...)`; call `.dispose()` on tensors returned from async code (e.g. `output: 'tensor'`).
- Check for leaks: `tf.memory().numTensors` must return to its baseline after each enhancement. Add this as a test assertion.
- `tf.env().set('WEBGL_DELETE_TEXTURE_THRESHOLD', 0)` frees GPU textures eagerly on low-memory devices.
- GPU "context lost" or `Failed to compile fragment shader` ⇒ input or patch too large: reduce `patchSize`, cap input dimensions.

## Version guard
Never install a second tfjs copy. `npm ls @tensorflow/tfjs` must show a single `4.11.0` (others "deduped").
