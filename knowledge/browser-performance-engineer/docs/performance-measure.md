# Performance.measure() / mark(): User Timing
Source: https://developer.mozilla.org/en-US/docs/Web/API/Performance/measure
Retrieved: 2026-12-04
Applies to: current browsers (MDN living documentation; the page shows it was last modified 2026-09-02). Baseline widely available since September 2017. Available in Web Workers.

## Notes
- `performance.measure(name, startMark?, endMark?)` creates a `PerformanceMeasure` (`entryType: "measure"`, `name`, `startTime`, `duration`) between two marks on the performance timeline. Marks are made with `performance.mark(name)`.
- Forms: `measure(name)` measures from 0 (time origin) to now. `measure(name, startMark)` measures to now. `measure(name, startMark, endMark)`. `measure(name, { start, end | duration, detail })`. Start and end can be mark names or `DOMHighResTimeStamp`s.
- To give only an end mark, pass an empty options object: `measure('x', {}, 'endMark')`.
- Errors: `TypeError` for ambiguous options (for example `duration` without `start`/`end`, or all three given). `SyntaxError` DOMException if a named mark does not exist. `DataCloneError` if `detail` is not structured-cloneable.
- `detail` holds arbitrary cloneable metadata. Chrome 128+ (not Firefox or Safari) reads `detail.devtools` to draw custom tracks in the DevTools Performance panel.
- Returning the measure object needs Chrome 78, Firefox 103, Safari 14.1. The options-object form needs Chrome 77, Firefox 103, Safari 14.1.
- **Available in Web Workers**, so measures can be taken in the worker that does the work.

## What this means for SuperResolution
- Option A timing: mark `model-load:start/end` around `new Upscaler()` + `await ready`, `warmup:*`, and `enhance:start/end` around `upscale()` **including** the pixel readback. Send the durations to the UI in the worker's `ready` (`loadMs`) and `done` (`enhanceMs`) messages. Measure **in the worker**, where the work runs. (I expect worker marks not to appear in the main thread's `getEntriesByType`, because each context has its own timeline. This page does not say so and I have not checked it, so send the numbers in messages and do not rely on cross-context entries.)
- Never time load and enhance in one span. The course lab (cell 7b) and my harness both show why. See `../examples/load-vs-enhance-timing/README.md`.
- Put model, scale, patchSize and backend in `detail` so DevTools traces and `docs/perf.md` rows can be told apart. Optionally add `detail.devtools` for a custom "Enhance" track in Chrome. Other browsers ignore it.
- Use mark names that are unique per job (for example `enhance-3:start`), or clear marks between jobs, so `measure` never pairs the wrong marks.
