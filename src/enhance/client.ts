// client.ts: main-thread side of the enhance worker. Plan §4.5. Owner: browser-performance-engineer.
// No tfjs here: tfjs and upscaler live only in the worker chunk.
//
// - One long-lived worker, created lazily on the first enhance() (keeps first paint light).
// - Jobs run one at a time, in call order. Each job: 'load' (answered 'loaded', maybe cached),
//   then 'enhance' with a COPY of the input pixels (the copy is transferred, the caller keeps its image).
// - cancel(): before the enhance starts the job is dropped; during it an 'abort' is sent and the
//   promise rejects with EnhanceCancelledError once the worker confirms ('aborted') or finishes.
// - A crashed worker (error event) rejects the job with EnhanceError and is replaced on the next job.
import { longestSide, makeImage, type RGBAImage } from '../lib/image';
import { getModel, resolveModelUrl, type ModelId } from './registry';
import type { BackendName, FromWorker, ToWorker, WorkerErrorCode } from './messages';

export interface EnhanceTimings {
  /** Model fetch + parse; 0 when cached. */
  loadMs: number;
  /** First-use shader compile (dummy upscale at the load shape, plus any new smaller tile shape); 0 when warm. */
  warmupMs: number;
  /** upscale + pixel readback only. */
  enhanceMs: number;
  /** true when the model was already loaded in the worker. */
  modelCached: boolean;
  /** ModelEntry.downloadBytes (UI: "downloaded 2.7 MB" vs "cached"). */
  modelBytes: number;
  backend: BackendName;
}
export interface EnhanceOutput {
  image: RGBAImage;
  timings: EnhanceTimings;
}
export interface EnhanceJob {
  readonly promise: Promise<EnhanceOutput>;
  cancel(): void;
}

export class EnhanceCancelledError extends Error {
  override readonly name = 'EnhanceCancelledError' as const;
  constructor(message = 'Enhancement cancelled') {
    super(message);
  }
}

export class EnhanceError extends Error {
  override readonly name = 'EnhanceError';
  readonly code: WorkerErrorCode;
  constructor(code: WorkerErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

type Phase = 'loading-model' | 'enhancing';
type Loaded = Extract<FromWorker, { type: 'loaded' }>;
type Done = Extract<FromWorker, { type: 'done' }>;

const defaultWorker = (): Worker =>
  new Worker(new URL('./enhance.worker.ts', import.meta.url), { type: 'module' });

function baseURI(): string {
  const g = globalThis as { document?: { baseURI?: string }; location?: { href?: string } };
  const uri = g.document?.baseURI ?? g.location?.href;
  if (!uri) throw new Error('No document.baseURI to resolve the model URL against');
  return uri;
}

export class EnhanceClient {
  private readonly createWorker: () => Worker;
  private worker: Worker | null = null;
  private nextId = 1;
  private tail: Promise<unknown> = Promise.resolve();
  /** Listener of the job that is talking to the worker right now (one at a time). */
  private active: ((m: FromWorker) => void) | null = null;
  private activeFail: ((e: Error) => void) | null = null;
  private disposed = false;

  constructor(createWorker: () => Worker = defaultWorker) {
    this.createWorker = createWorker;
  }

  enhance(
    input: RGBAImage,
    modelId: ModelId,
    onProgress: (pct: number) => void,
    onPhase?: (phase: Phase) => void,
  ): EnhanceJob {
    const id = this.nextId++;
    let cancelled = false;
    let sendAbort: (() => void) | null = null;
    let rejectNow: (e: Error) => void = () => undefined;

    const run = async (): Promise<EnhanceOutput> => {
      if (this.disposed) throw new EnhanceCancelledError('Enhance client disposed');
      if (cancelled) throw new EnhanceCancelledError();
      const entry = getModel(modelId); // throws on an unknown id, before any worker traffic
      // Safety net for the per-model input cap (the UI downscales first): never send an
      // oversized image to the worker, where it would be slow or exhaust GPU memory.
      if (longestSide(input) > entry.maxInputEdge) {
        throw new EnhanceError(
          'bad-request',
          `Input ${input.width}x${input.height} exceeds the ${entry.maxInputEdge} px limit for ${entry.id}`,
        );
      }
      this.ensureWorker();

      onPhase?.('loading-model');
      const loaded = await this.exchange<Loaded>(
        { type: 'load', modelId, modelUrl: resolveModelUrl(entry, baseURI()), patchSize: entry.patchSize, padding: entry.padding },
        [],
        (m) => (m.type === 'loaded' && m.modelId === modelId ? m : undefined),
      );
      // Cancelled while loading: the model stays loaded (the next run gets it cached).
      if (cancelled) throw new EnhanceCancelledError();

      onPhase?.('enhancing');
      // Copy before transfer: the caller's image stays usable (e.g. for the bicubic baseline).
      const pixels = input.data.slice().buffer;
      sendAbort = () => this.worker?.postMessage({ type: 'abort', id } satisfies ToWorker);
      const done = await this.exchange<Done>(
        { type: 'enhance', id, modelId, width: input.width, height: input.height, pixels },
        [pixels],
        (m) => {
          if (m.type === 'progress' && m.id === id) {
            if (!cancelled) onProgress(m.pct);
            return undefined;
          }
          if (m.type === 'aborted' && m.id === id) throw new EnhanceCancelledError();
          return m.type === 'done' && m.id === id ? m : undefined;
        },
      );
      if (cancelled) throw new EnhanceCancelledError();
      if (done.width !== input.width * entry.scale || done.height !== input.height * entry.scale) {
        throw new EnhanceError(
          'enhance-failed',
          `Unexpected output ${done.width}x${done.height}; expected ${input.width * entry.scale}x${input.height * entry.scale}`,
        );
      }
      // Kenji P4 review L3: check the buffer too, so a short/long buffer is an EnhanceError, not a RangeError.
      if (done.pixels.byteLength !== done.width * done.height * 4) {
        throw new EnhanceError(
          'enhance-failed',
          `Unexpected output buffer of ${done.pixels.byteLength} bytes; expected ${done.width * done.height * 4}`,
        );
      }
      return {
        image: makeImage(done.width, done.height, new Uint8ClampedArray(done.pixels)),
        timings: {
          loadMs: loaded.loadMs,
          // Includes a first-use tile-shape warmup (inputs with a side < patchSize), M1.
          warmupMs: loaded.warmupMs + done.shapeWarmupMs,
          enhanceMs: done.enhanceMs,
          modelCached: loaded.cached,
          modelBytes: entry.downloadBytes,
          backend: loaded.backend,
        },
      };
    };

    // `settled` is the worker-side lifetime of this job: the next job starts only after it,
    // so two jobs never talk to the worker at once. `promise` is what the caller sees; it
    // rejects at once on cancel().
    const settled = this.tail.then(run, run);
    this.tail = settled.catch(() => undefined);
    const promise = new Promise<EnhanceOutput>((resolve, reject) => {
      rejectNow = reject;
      settled.then(resolve, reject);
    });
    return {
      promise,
      cancel: () => {
        if (cancelled) return;
        cancelled = true;
        sendAbort?.();
        rejectNow(new EnhanceCancelledError());
      },
    };
  }

  /** Terminates the worker; a job still running rejects with EnhanceCancelledError. */
  dispose(): void {
    this.disposed = true;
    this.activeFail?.(new EnhanceCancelledError('Enhance client disposed'));
    this.dropWorker();
  }

  private ensureWorker(): Worker {
    if (this.worker) return this.worker;
    const w = this.createWorker();
    w.addEventListener('message', (ev: MessageEvent<FromWorker>) => this.active?.(ev.data));
    w.addEventListener('error', (ev: ErrorEvent) => {
      ev.preventDefault?.();
      // An uncaught failure leaves the worker in an unknown state: replace it on the next job.
      this.dropWorker();
      this.activeFail?.(new EnhanceError('enhance-failed', ev.message || 'The enhance worker crashed'));
    });
    w.addEventListener('messageerror', () => {
      this.activeFail?.(new EnhanceError('enhance-failed', 'A worker message could not be decoded'));
    });
    this.worker = w;
    return w;
  }

  private dropWorker(): void {
    this.worker?.terminate();
    this.worker = null;
  }

  /**
   * Send one request and resolve with the first reply `pick` accepts. A worker 'error' message
   * (for this job's id, or without an id) rejects with EnhanceError. `pick` may throw to reject.
   */
  private exchange<T extends FromWorker>(
    msg: ToWorker,
    transfer: Transferable[],
    pick: (m: FromWorker) => T | undefined,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const finish = (): void => {
        this.active = null;
        this.activeFail = null;
      };
      this.activeFail = (e) => {
        finish();
        reject(e);
      };
      this.active = (m) => {
        const msgId = 'id' in msg ? msg.id : undefined;
        if (m.type === 'error' && (m.id === undefined || m.id === msgId)) {
          finish();
          reject(new EnhanceError(m.code, m.message));
          return;
        }
        try {
          const hit = pick(m);
          if (hit !== undefined) {
            finish();
            resolve(hit);
          }
        } catch (e) {
          finish();
          reject(e instanceof Error ? e : new Error(String(e)));
        }
      };
      const worker = this.worker;
      if (!worker) {
        finish();
        reject(new EnhanceCancelledError('Enhance client disposed'));
        return;
      }
      worker.postMessage(msg, transfer);
    });
  }
}
