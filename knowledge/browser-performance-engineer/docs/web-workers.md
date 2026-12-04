# Web Workers (dedicated workers, messaging, transfer, errors)
Source: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers
Retrieved: 2026-12-04
Applies to: current browsers (MDN living documentation as of the retrieval date)

## Notes
- A worker runs a script in a **separate global context** (`DedicatedWorkerGlobalScope`). Use `self`, not `window`. There is no DOM access, but many APIs are available (WebSockets, IndexedDB and others).
- A dedicated worker belongs to the script that created it. Shared workers (`SharedWorker`) need a `port` and same-origin pages. We do not need them.
- Spawning: `new Worker(url)`. MDN notes that bundlers, **Vite included**, recommend `new Worker(new URL('worker.js', import.meta.url))`. The URL is then relative to the current script and the bundler can rename and optimise the file safely.
- Messages are **copied** with structured clone. Each side gets its own duplicate. **Transferable objects** (for example an `ArrayBuffer`) move with zero copy, and the sender's copy becomes unusable (cleared). MDN shows transferring a 32 MB buffer as the high-performance path.
- `worker.terminate()` stops a worker immediately from the main thread.
- Runtime errors in the worker fire `error` (an `ErrorEvent` with `message`, `filename`, `lineno`) on the worker object.
- CSP: a worker script is generally **not** governed by the creating document's CSP. It needs its own `Content-Security-Policy` response header. The exception is `data:` or `blob:` worker URLs, which inherit the creator's CSP.
- Workers can create sub-workers, which must be same-origin. URLs are resolved relative to the parent worker.
- MDN describes workers as mainly for "processor-intensive calculations without blocking the user interface thread".

## What this means for SuperResolution
- `src/enhance/enhance.worker.ts` is created with `new Worker(new URL('./enhance.worker.ts', import.meta.url), { type: 'module' })`. That is the pattern Vite handles.
- **Transfer** pixel buffers and `ImageBitmap`s in both directions (`postMessage(msg, [buffer])`). Never clone multi-MB images. The worker example confirms the input buffer's `byteLength` is 0 on the main thread after sending.
- Keep **one long-lived worker** per loaded model. Do not `terminate()` for normal cancel, because that throws away the loaded model and compiled shaders. Use an `abort` message, and keep `terminate()` + recreate as the last resort for a hung or GPU-lost worker.
- Listen to both `message` (`type: 'error'` that we post ourselves) and the worker's `error` event (uncaught failures), and reset the UI on either.
- CSP is for the security reviewer: our worker is a same-origin module file, so on a static HF Space the headers for the worker script itself are what count. I did not verify which headers HF static Spaces send.
- Working example: `../examples/worker-protocol/README.md`.
