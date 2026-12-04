// Main thread: one long-lived module worker, typed send/receive, load once,
// run one full job, then start a second job and abort it after the first progress event.
import type { FromWorker, ToWorker } from './messages.js';

const worker = new Worker(new URL('./enhance.worker.js', import.meta.url), { type: 'module' });

function send(msg: ToWorker, transfer: Transferable[] = []): void {
  worker.postMessage(msg, transfer);
}

/** Resolve on the first message matching `pred`; every message is also logged. */
function waitFor<T extends FromWorker>(pred: (m: FromWorker) => m is T, log: string[]): Promise<T> {
  return new Promise((resolve, reject) => {
    const onMsg = (ev: MessageEvent<FromWorker>) => {
      const m = ev.data;
      log.push(m.type === 'progress' ? `progress ${m.id} ${m.pct.toFixed(3)}` : m.type);
      if (m.type === 'error') { worker.removeEventListener('message', onMsg); reject(new Error(m.message)); }
      else if (pred(m)) { worker.removeEventListener('message', onMsg); resolve(m); }
    };
    worker.addEventListener('message', onMsg);
    worker.addEventListener('error', (e) => reject(new Error(e.message)), { once: true });
  });
}

function testImage(w: number, h: number): ArrayBuffer {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    px[i * 4] = (i * 7) % 256; px[i * 4 + 1] = (i * 13) % 256; px[i * 4 + 2] = 128; px[i * 4 + 3] = 255;
  }
  return px.buffer;
}

async function run() {
  const log: string[] = [];
  send({ type: 'load', patchSize: 16 });
  const ready = await waitFor((m): m is Extract<FromWorker, { type: 'ready' }> => m.type === 'ready', log);

  // Job 1: 64x64 -> 128x128, 16 patches, runs to completion.
  const img1 = testImage(64, 64);
  send({ type: 'enhance', id: 1, width: 64, height: 64, pixels: img1 }, [img1]);
  const transferredAway = img1.byteLength === 0; // true: the buffer moved to the worker
  const done = await waitFor((m): m is Extract<FromWorker, { type: 'done' }> => m.type === 'done' && m.id === 1, log);

  // Job 2: 256x256 (256 patches), aborted as soon as the first progress arrives.
  const img2 = testImage(256, 256);
  let job2Progress = 0;
  const aborted = new Promise<Extract<FromWorker, { type: 'aborted' }>>((resolve) => {
    worker.addEventListener('message', function h(ev: MessageEvent<FromWorker>) {
      const m = ev.data;
      if (m.type === 'progress' && m.id === 2 && ++job2Progress === 1) send({ type: 'abort', id: 2 });
      if (m.type === 'aborted' && m.id === 2) { worker.removeEventListener('message', h); resolve(m); }
    });
  });
  send({ type: 'enhance', id: 2, width: 256, height: 256, pixels: img2 }, [img2]);
  const ab = await aborted;

  const result = {
    backend: ready.backend,
    loadMs: Math.round(ready.loadMs),
    baselineTensors: ready.baselineTensors,
    job1: { out: `${done.width}x${done.height}`, bytes: done.pixels.byteLength, enhanceMs: Math.round(done.enhanceMs),
            numTensorsAfter: done.numTensors, progressEvents: log.filter((l) => l.startsWith('progress 1')).length },
    inputTransferredAway: transferredAway,
    job2: { progressEventsBeforeAbort: job2Progress, of: 256, numTensorsAfterAbort: ab.numTensors },
    noLeak: done.numTensors === ready.baselineTensors && ab.numTensors === ready.baselineTensors,
  };
  (globalThis as unknown as { __result: unknown }).__result = result;
  document.body.textContent = JSON.stringify(result);
}

run().catch((e: unknown) => {
  (globalThis as unknown as { __result: unknown }).__result = { error: String(e) };
});
