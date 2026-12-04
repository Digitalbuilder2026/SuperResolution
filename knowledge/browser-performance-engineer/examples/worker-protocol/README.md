# Example: typed worker message protocol + module worker (progress, abort, leak check)

Files in this folder:
- `messages.ts`: the shared `ToWorker` / `FromWorker` unions and `assertNever` (in the app this is `src/enhance/messages.ts`).
- `enhance.worker.ts`: a module worker. It picks a backend (webgl, then cpu), runs `load` once (weights plus a warmup at the real patch shape), then runs `enhance` patch by patch with `progress`, `abort` (one `AbortController` per job id), `done`/`aborted`/`error`, and reports `tf.memory().numTensors`.
- `main.ts`: the main-thread side. It keeps one long-lived worker, uses a typed `send()`, transfers the input `ArrayBuffer`, runs one full job, then aborts a second job after its first progress event.
- `index.html`, `tsconfig.main.json` (lib DOM), `tsconfig.worker.json` (lib WebWorker): there are two configs so that each side type-checks against the right globals.
- `run-in-chromium.mjs`: a test harness only. It is a tiny static server plus Playwright that serves the compiled output and the repo's `@tensorflow/tfjs/dist/tf.fesm.js`. It rewrites the bare `'@tensorflow/tfjs'` import, which Vite resolves in the real app.

The "model" is a stand-in (3x3 depthwise smoothing kernel plus 2x bilinear resize), so the example needs no weight download. In the app, `load` holds `new Upscaler({ model })` / `await upscaler.ready` / `warmup`, and the patch loop is replaced by `upscaler.upscale(tensor, { patchSize, padding, progress, signal, output: 'tensor' })`. The protocol, the transfer, the abort wiring and the leak check stay the same.

Points worth copying:
1. `tf.setBackend()` in tfjs-core 4.11.0 **resolves `false`** when a registered backend fails to initialise. It throws only for an unregistered name (see `node_modules/@tensorflow/tfjs-core/dist/engine.js`, `async setBackend`). A fallback that relies only on `.catch()` misses the `false` case. `pickBackend()` handles both.
2. Warm up at the real `patchSize` during `load`, so shader compilation counts as load time and not enhance time (Option A timing split).
3. Yield a macrotask (`setTimeout 0`) between patches, or the worker never sees the queued `abort` message.
4. Post `aborted` from `finally`, after cleanup, so the reported tensor count is the real one.
5. Any tensor made outside `tf.tidy` (warmup input, `slice` of the source) must be disposed by hand. The first run of this example leaked exactly those tensors, and the leak check caught them (see below).

## Verified

Ran on 2026-12-04: tsc 6.0.2 (global), Node v22.23.5, Playwright 1.63.0 `chromium.launch()` with no options (headless), and the repo's `@tensorflow/tfjs@4.11.0`. The files were copied unchanged to a scratch folder whose `node_modules` is a symlink to the repo's `node_modules`.

Command:

```
cd /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/browser-performance-engineer/worker \
  && tsc -p tsconfig.main.json && tsc -p tsconfig.worker.json && echo TSC_OK && cp index.html out/ \
  && timeout 180 node run-in-chromium.mjs out node_modules; echo "exit=$?"
```

Output (final version of the files in this folder):

```
TSC_OK
chromium 158.0.8127.88
{
  "backend": "webgl",
  "loadMs": 275,
  "baselineTensors": 1,
  "job1": {
    "out": "128x128",
    "bytes": 65536,
    "enhanceMs": 267,
    "numTensorsAfter": 1,
    "progressEvents": 16
  },
  "inputTransferredAway": true,
  "job2": {
    "progressEventsBeforeAbort": 1,
    "of": 256,
    "numTensorsAfterAbort": 1
  },
  "noLeak": true
}
exit=0
```

So the **webgl** backend actually ran inside the module worker in headless Chromium 158 (no fallback to cpu). The tensor count stayed at the baseline of 1 (the weights) after both the completed job and the aborted job. The abort stopped job 2 after 1 of 256 patches. Timings come from a headless run of a stand-in model and are not budgets.

The first run, before the fix, had the warmup input and the per-patch `rgb.slice(...)` not disposed. It printed `"baselineTensors": 2`, `"numTensorsAfter": 18`, `"numTensorsAfterAbort": 19` and `"noLeak": false`: one leaked tensor per patch. Wrapping slice and model in one `tf.tidy` and disposing the warmup input fixed it, which gave the output above.
