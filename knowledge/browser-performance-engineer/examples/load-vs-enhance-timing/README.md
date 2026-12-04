# Example: timing model load and enhance separately (performance.mark / measure)

This example supports Option A, the user decision to show timing split into **model load** and **enhance**. It follows the course lab's rule (lab pages 3 to 5, "Cell 7b: timing what you mean to time"): load a model once, then time the upsampling alone. Timing them together hides which cost the user actually pays on every image.

Files:
- `timing.html`: loads the repo's pinned UMD builds (tfjs 4.11.0, `@upscalerjs/default-model`, `upscaler` 1.0.0, `@upscalerjs/esrgan-slim` 4x) and `timing.js`.
- `timing.js`: the harness. A `timed(name, fn)` helper puts `performance.mark` before and after the work and creates one `performance.measure`. Spans: `model-load` (`new Upscaler` + `await ready`), `warmup`, `enhance-1..3`, and a deliberately naive `naive-load-plus-enhance` for contrast. It also checks for leaks with `tf.memory().numTensors`.
- `run-in-chromium.mjs`: a test harness only. It is a tiny static server (this folder at `/`, the repo's `node_modules` at `/nm/`) plus Playwright headless Chromium. The model loads from the local copy `node_modules/@upscalerjs/esrgan-slim/models/x4/model.json` through `path`, so there is no CDN call.

Rules the code follows:
1. **Load outside the enhance timing.** `model-load` and `enhance-N` are separate measures. Report both in the UI (Option A).
2. **Include the readback in the enhance span.** On webgl, work is queued asynchronously. `upscale(..., { output: 'tensor' })` followed by `await out.data()` is the honest end point, and the app needs the pixels anyway.
3. **Warm up with one real upscale of a dummy input of the same shape and options**, not only `upscaler.warmup([{ patchSize }])` (measured below).
4. Dispose the output tensor in `finally` and the `Upscaler` with `await upscaler.dispose()`. `numTensors` returns to the post-warmup baseline after every run and to 0 after disposal.

## Verified

Ran on 2026-12-04: Node v22.23.5, Playwright 1.63.0 `chromium.launch()` with no options (headless Chromium 158), and the repo's pinned packages. `timing.html`, `timing.js` and `run-in-chromium.mjs` were copied unchanged to the scratch folder.

Command:

```
cd /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/browser-performance-engineer/timing \
  && timeout 320 node run-in-chromium.mjs . /home/user/SuperResolution/node_modules timing.html; echo "exit=$?"
```

Output (final `timing.js` in this folder):

```
chromium 158.0.8127.88
{
  "tfjs": "4.11.0",
  "backend": "webgl",
  "glRenderer": "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)",
  "input": "64x64x3",
  "output": "256x256x3",
  "ms": {
    "model-load": 31.8,
    "warmup": 2619,
    "enhance-1": 1731.3,
    "enhance-2": 1787.3,
    "enhance-3": 1860.3,
    "naive-load-plus-enhance": 1819.9
  },
  "numTensors": {
    "baselineAfterWarmup": 25,
    "afterThreeRuns": 25,
    "final": 0
  }
}
exit=0
```

How to read it:
- The backend that ran was **webgl**, but the GL renderer is **SwiftShader**, a software GPU on the CPU. These numbers are a correctness check of the harness, **not** performance figures and not comparable with the budgets. Real numbers need a real GPU and belong in `docs/perf.md`.
- `model-load` is small here (about 32 ms) because the 0.9 MB slim weights come from localhost. From jsDelivr on a real network, and for thick (about 28 MB) or maxim (about 112 MB), load grows and separating it matters more. That matches the lab's point that the split matters little for tiny models and a lot for large ones.
- `naive-load-plus-enhance` is about the same as one enhance here, for the same reason. Also, compiled shaders are cached per backend, so the second instance did not pay compile cost again.

### Experiment: `upscaler.warmup()` alone vs a dummy upscale

The first version of `timing.js` used `await upscaler.warmup([{ patchSize: 64, padding: 2 }])` as the warmup step, with everything else the same as above. Same command, output:

```
chromium 158.0.8127.88
{
  "tfjs": "4.11.0",
  "backend": "webgl",
  "input": "64x64x3",
  "output": "256x256x3",
  "ms": {
    "model-load": 39,
    "warmup": 608.4,
    "enhance-1": 4916.5,
    "enhance-2": 1989.1,
    "enhance-3": 1865.2,
    "naive-load-plus-enhance": 1896.3
  },
  "numTensors": {
    "baselineAfterWarmup": 25,
    "afterThreeRuns": 25,
    "final": 0
  }
}
```

I also tried warmup `patchSize` 64, 68 and 72 (`grep` of the key lines). Each run gave `enhance-1` of about 3.5 to 3.8 s against `enhance-2` of about 1.6 s, so changing the warmup size did not remove the first-run cost. With the dummy-upscale warmup (final code), `enhance-1` is the same as later runs (1731 ms vs 1787 and 1860 ms above). I have not checked whether this holds on a hardware GPU. It needs a recheck on a real device before it becomes a rule in `src/enhance/`.
