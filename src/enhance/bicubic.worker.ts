// bicubic.worker.ts: module Web Worker that computes the "Before" image (cv2 INTER_CUBIC
// enlargement, src/lib/bicubic.ts) off the main thread. Owner: browser-performance-engineer.
// No tfjs here: this chunk is a few KB and starts in milliseconds.
//
// Why (docs/perf.md, P4): upscaleBicubic of a 1024 px input at 4x took 1.5-2.3 s in ONE main-thread
// task (headless Chromium, Xeon 2.1 GHz), far over the 200 ms long-task budget. Here it runs on
// another core, in parallel with the enhance worker, so the main thread only draws the result.
import { upscaleBicubic } from '../lib/bicubic';
import { makeImage } from '../lib/image';
import { isBicubicRequest, type BicubicReply } from './messages';

declare const self: DedicatedWorkerGlobalScope;

function post(msg: BicubicReply, transfer: Transferable[] = []): void {
  self.postMessage(msg, transfer);
}

self.onmessage = (ev: MessageEvent<unknown>) => {
  const msg = ev.data;
  if (!isBicubicRequest(msg)) {
    const id = typeof (msg as { id?: unknown } | null)?.id === 'number' ? (msg as { id: number }).id : undefined;
    post({ type: 'bicubic-error', id, message: 'malformed message' });
    return;
  }
  try {
    const t0 = performance.now();
    const out = upscaleBicubic(makeImage(msg.width, msg.height, new Uint8ClampedArray(msg.pixels)), msg.scale);
    const ms = performance.now() - t0;
    const buf = out.data.buffer as ArrayBuffer;
    post({ type: 'bicubic-done', id: msg.id, width: out.width, height: out.height, pixels: buf, ms }, [buf]);
  } catch (e) {
    post({ type: 'bicubic-error', id: msg.id, message: e instanceof Error ? e.message : String(e) });
  }
};
