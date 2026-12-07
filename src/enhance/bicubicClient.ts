// bicubicClient.ts: main-thread side of bicubic.worker.ts (the "Before" image). Owner: browser-performance-engineer.
//
// Usage (main.ts, Normal mode): start it at the same time as EnhanceClient.enhance(), await both.
//   const before = bicubic.upscale(fitted, scale);   // starts at once, runs on another core
//   const out = await current.promise;                 // AI result
//   const beforeImg = await before.promise;            // usually already resolved
//   on cancel / error of the enhance: before.cancel()
//
// - One worker, created lazily, kept between jobs; several jobs may be in flight (matched by id).
// - The input pixels are COPIED and the copy is transferred; the caller keeps its image.
// - cancel() rejects with EnhanceCancelledError at once. If no other job is in flight the worker is
//   terminated (stops the wasted CPU; it has no state, so the next job just starts a new one).
// - No Worker in this environment (tests, very old browsers): falls back to the main thread after a
//   macrotask, so the result is the same, only slower to the UI.
import { upscaleBicubic } from '../lib/bicubic';
import { makeImage, type RGBAImage } from '../lib/image';
import { EnhanceCancelledError } from './client';
import type { BicubicReply, BicubicRequest } from './messages';

export interface BicubicJob {
  readonly promise: Promise<RGBAImage>;
  cancel(): void;
}

interface Pending {
  resolve(img: RGBAImage): void;
  reject(e: Error): void;
  expectW: number;
  expectH: number;
}

const defaultWorker = (): Worker =>
  new Worker(new URL('./bicubic.worker.ts', import.meta.url), { type: 'module' });

export class BicubicClient {
  private readonly createWorker: (() => Worker) | null;
  private worker: Worker | null = null;
  private nextId = 1;
  private readonly pending = new Map<number, Pending>();
  private disposed = false;

  /** `createWorker` null = always compute on the main thread (fallback). */
  constructor(createWorker: (() => Worker) | null = typeof Worker === 'undefined' ? null : defaultWorker) {
    this.createWorker = createWorker;
  }

  upscale(input: RGBAImage, scale: number): BicubicJob {
    const id = this.nextId++;
    let settled = false;
    let reject: (e: Error) => void = () => undefined;
    const promise = new Promise<RGBAImage>((res, rej) => {
      reject = rej;
      if (this.disposed) {
        rej(new EnhanceCancelledError('Bicubic client disposed'));
        return;
      }
      const done = (img: RGBAImage): void => {
        if (settled) return;
        settled = true;
        this.pending.delete(id);
        res(img);
      };
      const fail = (e: Error): void => {
        if (settled) return;
        settled = true;
        this.pending.delete(id);
        rej(e);
      };
      if (!this.createWorker) {
        setTimeout(() => {
          if (settled) return;
          try {
            done(upscaleBicubic(input, scale));
          } catch (e) {
            fail(e instanceof Error ? e : new Error(String(e)));
          }
        }, 0);
        return;
      }
      let worker: Worker;
      try {
        worker = this.ensureWorker();
      } catch (e) {
        fail(e instanceof Error ? e : new Error(String(e)));
        return;
      }
      this.pending.set(id, { resolve: done, reject: fail, expectW: input.width * scale, expectH: input.height * scale });
      const pixels = input.data.slice().buffer;
      worker.postMessage(
        { type: 'bicubic', id, width: input.width, height: input.height, scale, pixels } satisfies BicubicRequest,
        [pixels],
      );
    });
    return {
      promise,
      cancel: () => {
        if (settled) return;
        settled = true;
        this.pending.delete(id);
        reject(new EnhanceCancelledError());
        if (this.pending.size === 0) this.dropWorker();
      },
    };
  }

  /** Terminates the worker; jobs in flight reject with EnhanceCancelledError. */
  dispose(): void {
    this.disposed = true;
    this.failAll(new EnhanceCancelledError('Bicubic client disposed'));
    this.dropWorker();
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    if (!this.createWorker) throw new Error('No worker factory');
    const w = this.createWorker();
    w.addEventListener('message', (ev: MessageEvent<BicubicReply>) => this.onReply(ev.data));
    w.addEventListener('error', (ev: ErrorEvent) => {
      ev.preventDefault?.();
      this.dropWorker();
      this.failAll(new Error(ev.message || 'The bicubic worker crashed'));
    });
    this.worker = w;
    return w;
  }

  private onReply(m: BicubicReply): void {
    if (m.type === 'bicubic-error') {
      if (m.id === undefined) this.failAll(new Error(m.message));
      else this.pending.get(m.id)?.reject(new Error(m.message));
      return;
    }
    const p = this.pending.get(m.id);
    if (!p) return; // cancelled or stale
    if (m.width !== p.expectW || m.height !== p.expectH) {
      p.reject(new Error(`Unexpected bicubic output ${m.width}x${m.height}; expected ${p.expectW}x${p.expectH}`));
      return;
    }
    try {
      p.resolve(makeImage(m.width, m.height, new Uint8ClampedArray(m.pixels)));
    } catch (e) {
      p.reject(e instanceof Error ? e : new Error(String(e)));
    }
  }

  private failAll(e: Error): void {
    for (const p of [...this.pending.values()]) p.reject(e);
    this.pending.clear();
  }

  private dropWorker(): void {
    this.worker?.terminate();
    this.worker = null;
  }
}
