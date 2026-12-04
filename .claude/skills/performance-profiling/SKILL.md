---
name: performance-profiling
description: "Profiling and budgeting performance of in-browser inference and page load: DevTools Performance/Memory panels, tf.profile, Lighthouse, timing budgets. Use when measuring speed, finding bottlenecks, or setting input-size caps."
---
# Performance profiling

## Budgets (desktop mid-range GPU / mid-range phone)
- First paint < 1.5 s; JS before first enhance < 200 KB gz (tfjs loaded lazily).
- `esrgan-slim` 4×, 512×512 input: < 5 s desktop, < 20 s phone.
- No long task > 200 ms on the main thread during enhancement.
- `tf.memory().numTensors` returns to baseline after each run.

## Tools
- `performance.mark/measure` around model load, warmup, upscale; log in dev builds.
- `await tf.profile(() => ...)` → `peakBytes`, `kernels` (find the expensive ops).
- Chrome DevTools: Performance (long tasks), Memory (heap snapshots before/after), `chrome://gpu`.
- Lighthouse (performance + accessibility) on the built site; record scores in `docs/perf.md`.

## Levers, in order
1. Smaller model (slim > medium > thick). 2. Cap input size. 3. `patchSize` 64→32 on memory errors. 4. Move to worker. 5. Cache weights (HTTP cache / Cache Storage).
