// bicubicClient.test.ts: the "Before" bicubic worker protocol and client (P4), and tileShape (M1).
// Owner: browser-performance-engineer.
import { afterEach, describe, expect, it } from 'vitest';
import { BicubicClient } from '../../src/enhance/bicubicClient';
import { EnhanceCancelledError } from '../../src/enhance/client';
import {
  MAX_BICUBIC_OUTPUT_PIXELS,
  isBicubicRequest,
  tileShape,
  type BicubicReply,
  type BicubicRequest,
} from '../../src/enhance/messages';
import { upscaleBicubic } from '../../src/lib/bicubic';
import { makeImage, type RGBAImage } from '../../src/lib/image';

type Listener = (ev: { data?: unknown; message?: string; preventDefault?: () => void }) => void;

/** Runs the same code as bicubic.worker.ts (validate, upscaleBicubic, transfer back), asynchronously. */
class FakeBicubicWorker {
  readonly sent: { msg: BicubicRequest; transfer: Transferable[] }[] = [];
  private readonly listeners = new Map<string, Listener[]>();
  terminated = false;
  hold = false;
  /** Reply with the wrong size (to test the client's check). */
  wrongSize = false;

  addEventListener(type: string, fn: Listener): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]);
  }
  removeEventListener(): void {}
  terminate(): void {
    this.terminated = true;
  }
  emit(msg: BicubicReply): void {
    for (const fn of this.listeners.get('message') ?? []) fn({ data: msg });
  }
  crash(message: string): void {
    for (const fn of this.listeners.get('error') ?? []) fn({ message, preventDefault: () => undefined });
  }
  postMessage(msg: BicubicRequest, transfer: Transferable[] = []): void {
    this.sent.push({ msg, transfer });
    if (this.hold) return;
    setTimeout(() => {
      if (!isBicubicRequest(msg)) {
        this.emit({ type: 'bicubic-error', message: 'malformed message' });
        return;
      }
      const out = upscaleBicubic(makeImage(msg.width, msg.height, new Uint8ClampedArray(msg.pixels)), msg.scale);
      const w = this.wrongSize ? out.width - 1 : out.width;
      const buf = this.wrongSize ? new ArrayBuffer(w * out.height * 4) : (out.data.buffer as ArrayBuffer);
      this.emit({ type: 'bicubic-done', id: msg.id, width: w, height: out.height, pixels: buf, ms: 1 });
    }, 0);
  }
}

function image(w = 7, h = 5): RGBAImage {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < data.length; i++) data[i] = (i * 37) % 256;
  return makeImage(w, h, data);
}

let workers: FakeBicubicWorker[] = [];
let client: BicubicClient;
const make = (configure: (w: FakeBicubicWorker) => void = () => undefined): BicubicClient =>
  new BicubicClient(() => {
    const w = new FakeBicubicWorker();
    configure(w);
    workers.push(w);
    return w as unknown as Worker;
  });

afterEach(() => {
  client?.dispose();
  workers = [];
});

describe('isBicubicRequest', () => {
  const req = (w: number, h: number, scale: number, bytes = w * h * 4): Record<string, unknown> => ({
    type: 'bicubic', id: 1, width: w, height: h, scale, pixels: new ArrayBuffer(bytes),
  });
  it('accepts a well-formed request', () => {
    expect(isBicubicRequest(req(4, 3, 4))).toBe(true);
  });
  it('rejects wrong types, sizes, scales and buffers', () => {
    expect(isBicubicRequest(null)).toBe(false);
    expect(isBicubicRequest({ ...req(4, 3, 4), type: 'enhance' })).toBe(false);
    expect(isBicubicRequest(req(4, 3, 0))).toBe(false);
    expect(isBicubicRequest(req(4, 3, 2.5))).toBe(false);
    expect(isBicubicRequest(req(4, 3, 9))).toBe(false);
    expect(isBicubicRequest(req(4, 3, 4, 47))).toBe(false);
    expect(isBicubicRequest({ ...req(4, 3, 4), pixels: new Uint8Array(48) })).toBe(false);
    expect(isBicubicRequest({ ...req(4, 3, 4), id: -1 })).toBe(false);
  });
  it('caps the output at MAX_BICUBIC_OUTPUT_PIXELS (1024 px at 4x fits, 1025 does not)', () => {
    expect(MAX_BICUBIC_OUTPUT_PIXELS).toBe(4096 * 4096);
    const fake = (bytes: number): ArrayBuffer => Object.create(ArrayBuffer.prototype, { byteLength: { value: bytes } });
    expect(isBicubicRequest({ ...req(1, 1, 4), width: 1024, height: 1024, pixels: fake(1024 * 1024 * 4) })).toBe(true);
    expect(isBicubicRequest({ ...req(1, 1, 4), width: 1025, height: 1024, pixels: fake(1025 * 1024 * 4) })).toBe(false);
  });
});

describe('BicubicClient', () => {
  it('returns exactly upscaleBicubic, computed in the worker, from a transferred copy', async () => {
    client = make();
    const img = image();
    const before = Array.from(img.data);
    const out = await client.upscale(img, 3).promise;
    const ref = upscaleBicubic(img, 3);
    expect(out.width).toBe(21);
    expect(out.height).toBe(15);
    expect(Array.from(out.data)).toEqual(Array.from(ref.data));
    const sent = workers[0]!.sent[0]!;
    expect(sent.transfer).toEqual([sent.msg.pixels]);
    expect(sent.msg.pixels).not.toBe(img.data.buffer);
    expect(Array.from(img.data)).toEqual(before); // caller's image untouched
  });

  it('keeps one worker for several jobs in flight', async () => {
    client = make();
    const [a, b] = await Promise.all([client.upscale(image(), 2).promise, client.upscale(image(3, 3), 4).promise]);
    expect([a.width, b.width]).toEqual([14, 12]);
    expect(workers).toHaveLength(1);
  });

  it('cancel rejects at once and terminates the idle worker; the next job starts a new one', async () => {
    let hold = true;
    client = make((w) => {
      w.hold = hold;
    });
    const job = client.upscale(image(), 4);
    job.cancel();
    await expect(job.promise).rejects.toBeInstanceOf(EnhanceCancelledError);
    expect(workers[0]!.terminated).toBe(true);
    hold = false;
    const out = await client.upscale(image(), 2).promise;
    expect(out.width).toBe(14);
    expect(workers).toHaveLength(2);
  });

  it('cancel of one job does not terminate a worker that still has another job', async () => {
    client = make((w) => {
      w.hold = true;
    });
    const a = client.upscale(image(), 2);
    const b = client.upscale(image(), 2);
    a.cancel();
    await expect(a.promise).rejects.toBeInstanceOf(EnhanceCancelledError);
    expect(workers[0]!.terminated).toBe(false);
    b.cancel();
    await expect(b.promise).rejects.toBeInstanceOf(EnhanceCancelledError);
    expect(workers[0]!.terminated).toBe(true);
  });

  it('rejects a reply of the wrong size', async () => {
    client = make((w) => {
      w.wrongSize = true;
    });
    await expect(client.upscale(image(), 2).promise).rejects.toThrow(/Unexpected bicubic output 13x10; expected 14x10/);
  });

  it('a crashed worker rejects jobs in flight', async () => {
    client = make((w) => {
      w.hold = true;
    });
    const job = client.upscale(image(), 2);
    workers[0]!.crash('boom');
    await expect(job.promise).rejects.toThrow('boom');
    expect(workers[0]!.terminated).toBe(true);
  });

  it('falls back to the main thread when there is no Worker', async () => {
    client = new BicubicClient(null);
    const img = image();
    const out = await client.upscale(img, 2).promise;
    expect(Array.from(out.data)).toEqual(Array.from(upscaleBicubic(img, 2).data));
  });

  it('rejects after dispose', async () => {
    client = make();
    client.dispose();
    await expect(client.upscale(image(), 2).promise).rejects.toBeInstanceOf(EnhanceCancelledError);
  });
});

describe('tileShape (M1)', () => {
  it('is patchSize x patchSize for inputs at least patchSize on both sides', () => {
    expect(tileShape(64, 128, 85)).toEqual([64, 64]);
    expect(tileShape(64, 64, 64)).toEqual([64, 64]);
  });
  it('shrinks each axis shorter than patchSize', () => {
    expect(tileShape(64, 48, 40)).toEqual([48, 40]);
    expect(tileShape(64, 32, 200)).toEqual([32, 64]);
  });
});
