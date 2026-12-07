// client.test.ts: EnhanceClient against a fake Worker (plan §4.5, backlog SR-020 acceptance 2).
// Owner: browser-performance-engineer.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EnhanceCancelledError, EnhanceClient, EnhanceError } from '../../src/enhance/client';
import type { FromWorker, ToWorker } from '../../src/enhance/messages';
import { makeImage, type RGBAImage } from '../../src/lib/image';
import { getModel } from '../../src/enhance/registry';

type Listener = (ev: { data?: unknown; message?: string; preventDefault?: () => void }) => void;

/** Scripted stand-in for the module worker: answers load/enhance asynchronously like the real one. */
class FakeWorker {
  readonly sent: { msg: ToWorker; transfer: Transferable[] }[] = [];
  private readonly listeners = new Map<string, Listener[]>();
  terminated = false;
  loadedModel: string | null = null;
  /** When true, 'enhance' only emits one progress event and waits (for cancel tests). */
  hold = false;
  /** Output size multiplier the fake uses (the real worker returns input * entry.scale). */
  outScale = 2;
  /** Reported shapeWarmupMs on 'done' (M1: first use of a smaller tile shape). */
  shapeWarmupMs = 0;
  /** When set, the 'done' buffer has this many bytes instead of width * height * 4 (L3). */
  badBytes: number | null = null;
  /** When set, the next load answers with this error. */
  failLoad: { code: 'load-failed' | 'out-of-memory'; message: string } | null = null;

  addEventListener(type: string, fn: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]);
  }
  removeEventListener(): void {}
  terminate(): void {
    this.terminated = true;
  }
  emit(msg: FromWorker): void {
    for (const fn of this.listeners.get('message') ?? []) fn({ data: msg });
  }
  crash(message: string): void {
    for (const fn of this.listeners.get('error') ?? []) fn({ message, preventDefault: () => undefined });
  }
  postMessage(msg: ToWorker, transfer: Transferable[] = []): void {
    this.sent.push({ msg, transfer });
    setTimeout(() => this.reply(msg), 0);
  }
  private reply(msg: ToWorker): void {
    if (msg.type === 'load') {
      if (this.failLoad) {
        const f = this.failLoad;
        this.failLoad = null;
        this.emit({ type: 'error', code: f.code, message: f.message });
        return;
      }
      const cached = this.loadedModel === msg.modelId;
      this.loadedModel = msg.modelId;
      this.emit({
        type: 'loaded', modelId: msg.modelId, backend: 'webgl', cached,
        loadMs: cached ? 0 : 31, warmupMs: cached ? 0 : 900, baselineTensors: 24,
      });
    } else if (msg.type === 'enhance') {
      this.emit({ type: 'progress', id: msg.id + 1000, pct: 0.99 }); // a stale job id: must be ignored (F3)
      this.emit({ type: 'progress', id: msg.id, pct: 0.5 });
      if (this.hold) return;
      const w = msg.width * this.outScale;
      const h = msg.height * this.outScale;
      const out = new Uint8ClampedArray(this.badBytes ?? w * h * 4).fill(200);
      this.emit({ type: 'done', id: msg.id + 1000, width: 1, height: 1, pixels: new ArrayBuffer(4), enhanceMs: 1, shapeWarmupMs: 0, numTensors: 24 });
      this.emit({ type: 'done', id: msg.id, width: w, height: h, pixels: out.buffer, enhanceMs: 1234, shapeWarmupMs: this.shapeWarmupMs, numTensors: 24 });
    } else if (msg.type === 'abort') {
      const job = this.sent.find((s) => s.msg.type === 'enhance' && s.msg.id === msg.id);
      if (job) this.emit({ type: 'aborted', id: msg.id, numTensors: 24 });
    }
  }
}

function image(w = 4, h = 3): RGBAImage {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i++) data[i] = i % 251;
  return makeImage(w, h, data);
}

let workers: FakeWorker[];
let client: EnhanceClient;
/** Applied to each new FakeWorker before the client can talk to it (avoids racing its replies). */
let configure: (w: FakeWorker) => void = () => undefined;
const types = (w: FakeWorker) => w.sent.map((s) => s.msg.type);

beforeEach(() => {
  vi.stubGlobal('document', { baseURI: 'http://127.0.0.1:4173/app/index.html' });
  workers = [];
  configure = () => undefined;
  client = new EnhanceClient(() => {
    const w = new FakeWorker();
    configure(w);
    workers.push(w);
    return w as unknown as Worker;
  });
});
afterEach(() => {
  client.dispose();
  vi.unstubAllGlobals();
});

describe('EnhanceClient', () => {
  it('creates the worker lazily, loads, then enhances', async () => {
    expect(workers).toHaveLength(0);
    const phases: string[] = [];
    const progress: number[] = [];
    const out = await client.enhance(image(), 'esrgan-slim-x2', (p) => progress.push(p), (p) => phases.push(p)).promise;

    expect(workers).toHaveLength(1);
    const w = workers[0]!;
    expect(types(w)).toEqual(['load', 'enhance']);
    expect(w.sent[0]!.msg).toEqual({
      type: 'load', modelId: 'esrgan-slim-x2',
      modelUrl: 'http://127.0.0.1:4173/app/models/esrgan-slim/x2/model.json',
      patchSize: getModel('esrgan-slim-x2').patchSize, padding: getModel('esrgan-slim-x2').padding,
    });
    expect(phases).toEqual(['loading-model', 'enhancing']);
    expect(progress).toEqual([0.5]); // the stale-id progress was ignored
    expect(out.image.width).toBe(8);
    expect(out.image.height).toBe(6);
    expect(out.image.data[0]).toBe(200);
    expect(out.timings).toEqual({
      loadMs: 31, warmupMs: 900, enhanceMs: 1234, modelCached: false, modelBytes: 900_636, backend: 'webgl',
    });
  });

  it('second run of the same model is cached with loadMs 0', async () => {
    await client.enhance(image(), 'esrgan-slim-x2', () => {}).promise;
    const out = await client.enhance(image(), 'esrgan-slim-x2', () => {}).promise;
    expect(out.timings.modelCached).toBe(true);
    expect(out.timings.loadMs).toBe(0);
    expect(out.timings.warmupMs).toBe(0);
    expect(workers).toHaveLength(1); // one long-lived worker
    expect(types(workers[0]!)).toEqual(['load', 'enhance', 'load', 'enhance']);
  });

  it('adds a new tile shape warmup (M1) to warmupMs, outside enhanceMs', async () => {
    await client.enhance(image(), 'esrgan-slim-x2', () => {}).promise;
    workers[0]!.shapeWarmupMs = 1100;
    const out = await client.enhance(image(), 'esrgan-slim-x2', () => {}).promise;
    expect(out.timings.modelCached).toBe(true);
    expect(out.timings.loadMs).toBe(0);
    expect(out.timings.warmupMs).toBe(1100);
    expect(out.timings.enhanceMs).toBe(1234);
  });

  it('rejects a done buffer whose length does not match width * height * 4 (L3)', async () => {
    configure = (w) => {
      w.badBytes = 12;
    };
    const err = await client.enhance(image(), 'esrgan-slim-x2', () => {}).promise.catch((e: unknown) => e);
    expect(err).toBeInstanceOf(EnhanceError);
    expect((err as EnhanceError).code).toBe('enhance-failed');
    expect((err as EnhanceError).message).toMatch(/buffer of 12 bytes; expected 192/);
  });

  it('copies the input pixels before transferring them', async () => {
    const img = image();
    const before = Array.from(img.data);
    await client.enhance(img, 'esrgan-slim-x2', () => {}).promise;
    const sent = workers[0]!.sent[1]!;
    expect(sent.msg.type).toBe('enhance');
    const pixels = (sent.msg as Extract<ToWorker, { type: 'enhance' }>).pixels;
    expect(sent.transfer).toEqual([pixels]);
    expect(pixels).not.toBe(img.data.buffer);
    expect(Array.from(new Uint8ClampedArray(pixels))).toEqual(before);
    expect(Array.from(img.data)).toEqual(before); // the caller's image is untouched
    // copies a view onto a larger buffer correctly (only the image bytes)
    const big = new Uint8ClampedArray(100).fill(9);
    const view = makeImage(2, 2, big.subarray(10, 26));
    await client.enhance(view, 'esrgan-slim-x2', () => {}).promise;
    const sent2 = (workers[0]!.sent[3]!.msg as Extract<ToWorker, { type: 'enhance' }>).pixels;
    expect(sent2.byteLength).toBe(16);
  });

  it('cancel during enhance sends abort and rejects with EnhanceCancelledError', async () => {
    configure = (w) => {
      w.hold = true;
    };
    const job = client.enhance(image(), 'esrgan-slim-x2', () => job.cancel()); // cancel on first progress
    await expect(job.promise).rejects.toBeInstanceOf(EnhanceCancelledError);
    const w0 = workers[0]!;
    await vi.waitFor(() => expect(types(w0)).toEqual(['load', 'enhance', 'abort']));
    const enh = w0.sent[1]!.msg as Extract<ToWorker, { type: 'enhance' }>;
    expect(w0.sent[2]!.msg).toEqual({ type: 'abort', id: enh.id });
    // a new job still works afterwards, on the same worker, with the model cached
    w0.hold = false;
    const out = await client.enhance(image(), 'esrgan-slim-x2', () => {}).promise;
    expect(out.timings.modelCached).toBe(true);
    expect(workers).toHaveLength(1);
  });

  it('cancel of a queued job rejects at once and never sends its enhance', async () => {
    const first = client.enhance(image(), 'esrgan-slim-x2', () => {});
    const second = client.enhance(image(), 'esrgan-medium-x2', () => {});
    second.cancel();
    await expect(second.promise).rejects.toBeInstanceOf(EnhanceCancelledError);
    await first.promise;
    await new Promise((r) => setTimeout(r, 5));
    expect(types(workers[0]!)).toEqual(['load', 'enhance']);
  });

  it('a worker error message rejects with EnhanceError carrying the code', async () => {
    configure = (w) => {
      w.failLoad = { code: 'out-of-memory', message: 'WebGL context lost' };
    };
    const job = client.enhance(image(), 'esrgan-slim-x2', () => {});
    const err = await job.promise.catch((e: unknown) => e);
    expect(err).toBeInstanceOf(EnhanceError);
    expect((err as EnhanceError).code).toBe('out-of-memory');
    expect((err as EnhanceError).message).toBe('WebGL context lost');
    expect(types(workers[0]!)).toEqual(['load']); // no enhance after a failed load
  });

  it('a crashed worker rejects the job and is replaced on the next job', async () => {
    configure = (w) => {
      w.hold = true;
    };
    const job = client.enhance(image(), 'esrgan-slim-x2', () => workers[0]!.crash('boom')); // crash mid-enhance
    configure = () => undefined;
    const err = await job.promise.catch((e: unknown) => e);
    expect(err).toBeInstanceOf(EnhanceError);
    expect((err as EnhanceError).code).toBe('enhance-failed');
    expect(workers[0]!.terminated).toBe(true);
    const out = await client.enhance(image(), 'esrgan-slim-x2', () => {}).promise;
    expect(workers).toHaveLength(2);
    expect(out.timings.modelCached).toBe(false); // fresh worker reloads the model
  });

  it('an unknown model id throws before any worker traffic', async () => {
    await expect(client.enhance(image(), 'esrgan-thick-x4' as never, () => {}).promise).rejects.toThrow(/unknown model/);
    expect(workers).toHaveLength(0);
  });

  it('dispose terminates the worker and later jobs reject as cancelled', async () => {
    await client.enhance(image(), 'esrgan-slim-x2', () => {}).promise;
    client.dispose();
    expect(workers[0]!.terminated).toBe(true);
    await expect(client.enhance(image(), 'esrgan-slim-x2', () => {}).promise).rejects.toBeInstanceOf(EnhanceCancelledError);
  });
  it('rejects inputs over the model maxInputEdge with bad-request, before any worker traffic', async () => {
    const slim = getModel('esrgan-slim-x2').maxInputEdge; // 1024
    const medium = getModel('esrgan-medium-x2').maxInputEdge; // 768
    const tooWide = makeImage(slim + 1, 1);
    const err = await client.enhance(tooWide, 'esrgan-slim-x2', () => {}).promise.catch((e: unknown) => e);
    expect(err).toBeInstanceOf(EnhanceError);
    expect((err as EnhanceError).code).toBe('bad-request');
    const tooTall = makeImage(1, medium + 1);
    const err2 = await client.enhance(tooTall, 'esrgan-medium-x2', () => {}).promise.catch((e: unknown) => e);
    expect((err2 as EnhanceError).code).toBe('bad-request');
    expect(workers).toHaveLength(0);
    // exactly at the cap is allowed (medium 768 is under slim's 1024)
    const out = await client.enhance(makeImage(medium, 1), 'esrgan-medium-x2', () => {}).promise;
    expect(out.image.width).toBe(medium * 2);
  });

  it('rejects with enhance-failed when the worker output is not input * scale', async () => {
    configure = (w) => {
      w.outScale = 3; // the x2 model must return exactly 2x
    };
    const err = await client.enhance(image(), 'esrgan-slim-x2', () => {}).promise.catch((e: unknown) => e);
    expect(err).toBeInstanceOf(EnhanceError);
    expect((err as EnhanceError).code).toBe('enhance-failed');
  });
});
