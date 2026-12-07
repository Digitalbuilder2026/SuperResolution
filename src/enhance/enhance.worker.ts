// enhance.worker.ts: module Web Worker that owns TensorFlow.js and UpscalerJS. Plan §4.4.
// Owner: browser-performance-engineer.
// Based on the verified examples in knowledge/browser-performance-engineer/examples/
// (worker-protocol/ and load-vs-enhance-timing/).
//
// Rules implemented here (plan §4.4):
// - backend: webgl, then cpu; tf.setBackend RESOLVES false on init failure (tfjs 4.11), so check it.
// - at most one loaded model; a load for the loaded model answers cached: true, loadMs 0, warmupMs 0.
// - warmup = one real dummy upscale at patchSize x patchSize with the same options (timed as warmupMs).
// - enhance = upscale(..., { output: 'tensor' }) + await data() inside the enhanceMs span.
// - awaitNextFrame: true yields between patches, so a queued 'abort' message is delivered.
//   Measured 2026-12-04 (headless Chromium, SwiftShader, slim x2, 128 px): false is ~20% faster
//   (8.7 s vs 10.9 s) but the abort is never seen and the job runs to the end. Keep true.
// - every tensor disposed; 'aborted' posted from finally; numTensors after a job === baselineTensors.
// - cancellation detected with `instanceof AbortError` (its .name is "Error" in upscaler 1.0.0).
import * as tf from '@tensorflow/tfjs';
import Upscaler, { AbortError } from 'upscaler';
import { loadModelDefinition } from './definitions';
import { getModel, type ModelId } from './registry';
import { assertNever, classifyError, isAllowedModelUrl, isToWorker, tileShape, type BackendName, type FromWorker, type ToWorker } from './messages';

declare const self: DedicatedWorkerGlobalScope;

type UpscalerInstance = InstanceType<typeof Upscaler>;

interface Loaded {
  modelId: ModelId;
  upscaler: UpscalerInstance;
  patchSize: number;
  padding: number;
  baselineTensors: number;
  /** Tile shapes ("HxW") whose shaders are compiled: patchSize x patchSize after load, plus any smaller ones. */
  warmShapes: Set<string>;
}

/** Dummy upscale at the given tile shape (same options), so its shaders compile. Returns ms. */
async function warmShape(upscaler: UpscalerInstance, h: number, w: number, patchSize: number, padding: number): Promise<number> {
  const t0 = performance.now();
  const dummy = tf.zeros([h, w, 3], 'int32') as tf.Tensor3D;
  try {
    await upscaleToRgb(upscaler, dummy, { patchSize, padding });
  } finally {
    dummy.dispose();
  }
  return performance.now() - t0;
}

let loaded: Loaded | null = null;
let backendPromise: Promise<BackendName> | null = null;
/** Jobs run strictly one after another; abort is handled immediately, outside the queue. */
let queue: Promise<void> = Promise.resolve();
const controllers = new Map<number, AbortController>();
/** Abort received before the job started (still queued). */
const abortedEarly = new Set<number>();

function post(msg: FromWorker, transfer: Transferable[] = []): void {
  self.postMessage(msg, transfer);
}

const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** webgl first, cpu last. setBackend resolves false when init fails and throws for unknown names. */
async function pickBackend(): Promise<BackendName> {
  for (const name of ['webgl', 'cpu'] as const) {
    try {
      if (await tf.setBackend(name)) {
        await tf.ready();
        return name;
      }
    } catch {
      /* not registered or threw during init: try the next one */
    }
  }
  throw new Error('No TensorFlow.js backend could be initialised');
}

function backend(): Promise<BackendName> {
  backendPromise ??= pickBackend().catch((e: unknown) => {
    backendPromise = null; // allow a retry on the next load
    throw e;
  });
  return backendPromise;
}

/** One upscale of a [h, w, 3] tensor to RGB int32 values, read back. The caller owns `input`. */
async function upscaleToRgb(
  upscaler: UpscalerInstance,
  input: tf.Tensor3D,
  opts: { patchSize: number; padding: number; signal?: AbortSignal; progress?: (pct: number) => void },
): Promise<{ rgb: Int32Array; width: number; height: number }> {
  const out = await upscaler.upscale(input, {
    output: 'tensor',
    patchSize: opts.patchSize,
    padding: opts.padding,
    awaitNextFrame: true,
    signal: opts.signal,
    progress: opts.progress,
  });
  let ints: tf.Tensor3D | null = null;
  try {
    ints = tf.tidy(() => out.clipByValue(0, 255).round().toInt() as tf.Tensor3D);
    const [height = 0, width = 0] = ints.shape;
    const rgb = (await ints.data()) as Int32Array; // readback: the honest end of the GPU work
    return { rgb, width, height };
  } finally {
    out.dispose();
    ints?.dispose();
  }
}

async function load(msg: Extract<ToWorker, { type: 'load' }>): Promise<void> {
  // Security review W-2: weights only from our own origin, at the registry's path.
  if (!isAllowedModelUrl(msg.modelUrl, getModel(msg.modelId).id, self.location.origin)) {
    post({ type: 'error', code: 'bad-request', message: 'model URL is not a same-origin /models/ path' });
    return;
  }
  try {
    const be = await backend();
    if (loaded && loaded.modelId === msg.modelId && loaded.patchSize === msg.patchSize && loaded.padding === msg.padding) {
      post({
        type: 'loaded', modelId: msg.modelId, backend: be, cached: true,
        loadMs: 0, warmupMs: 0, baselineTensors: loaded.baselineTensors,
      });
      return;
    }
    performance.clearMarks(`load-${msg.modelId}:start`);
    performance.mark(`load-${msg.modelId}:start`);
    // Plan §4.3: definitions.ts sets the same-origin `path` itself and throws otherwise (W-1).
    let model: Awaited<ReturnType<typeof loadModelDefinition>>;
    try {
      model = await loadModelDefinition(msg.modelId, msg.modelUrl);
    } catch (e) {
      post({ type: 'error', code: 'bad-request', message: errText(e) });
      return;
    }
    // Defence in depth: without `path` UpscalerJS falls back to jsDelivr/unpkg. Never allow that.
    if (typeof model.path !== 'string' || model.path.length === 0) {
      post({ type: 'error', code: 'bad-request', message: 'model definition has no self-hosted path' });
      return;
    }
    // One model at a time: free the old weights (after the new request passed validation).
    if (loaded) {
      const old = loaded;
      loaded = null;
      await old.upscaler.dispose();
    }
    const upscaler = new Upscaler({ model });
    try {
      await upscaler.ready;
    } catch (e) {
      await upscaler.dispose().catch(() => undefined);
      throw e;
    }
    performance.mark(`load-${msg.modelId}:end`);
    const loadMs = performance.measure(`load-${msg.modelId}`, `load-${msg.modelId}:start`, `load-${msg.modelId}:end`).duration;
    performance.clearMarks(`load-${msg.modelId}:start`);
    performance.clearMarks(`load-${msg.modelId}:end`);
    performance.clearMeasures(`load-${msg.modelId}`);

    // Warmup: one real upscale of a dummy input with the same patch shape and options.
    // Measured: upscaler.warmup() alone left the first real enhance ~2x slower (see the
    // load-vs-enhance-timing example README).
    let warmupMs: number;
    try {
      warmupMs = await warmShape(upscaler, msg.patchSize, msg.patchSize, msg.patchSize, msg.padding);
    } catch (e) {
      await upscaler.dispose().catch(() => undefined);
      throw e;
    }

    loaded = {
      modelId: msg.modelId, upscaler, patchSize: msg.patchSize, padding: msg.padding,
      baselineTensors: tf.memory().numTensors,
      warmShapes: new Set([`${msg.patchSize}x${msg.patchSize}`]),
    };
    post({
      type: 'loaded', modelId: msg.modelId, backend: be, cached: false,
      loadMs, warmupMs, baselineTensors: loaded.baselineTensors,
    });
  } catch (e) {
    const message = errText(e);
    post({ type: 'error', code: classifyError(message, 'load'), message });
  }
}

async function enhance(msg: Extract<ToWorker, { type: 'enhance' }>): Promise<void> {
  const { id } = msg;
  if (abortedEarly.delete(id)) {
    post({ type: 'aborted', id, numTensors: tf.memory().numTensors });
    return;
  }
  const model = loaded;
  if (!model || model.modelId !== msg.modelId) {
    post({ type: 'error', id, code: 'bad-request', message: `model ${msg.modelId} is not loaded` });
    return;
  }
  const controller = new AbortController();
  controllers.set(id, controller);
  const src = new Uint8ClampedArray(msg.pixels);
  let input: tf.Tensor3D | null = null;
  let finished = false;
  try {
    // M1: compile shaders for a new (smaller) tile shape before the enhance timer starts.
    let shapeWarmupMs = 0;
    const [th, tw] = tileShape(model.patchSize, msg.height, msg.width);
    const key = `${th}x${tw}`;
    if (!model.warmShapes.has(key)) {
      shapeWarmupMs = await warmShape(model.upscaler, th, tw, model.patchSize, model.padding);
      model.warmShapes.add(key);
    }
    if (controller.signal.aborted) return; // aborted during the shape warmup: 'aborted' is posted in finally
    performance.mark(`enhance-${id}:start`);
    // RGBA -> RGB int32 inside tidy; only the returned tensor survives.
    input = tf.tidy(() => tf.tensor3d(new Uint8Array(msg.pixels), [msg.height, msg.width, 4], 'int32').slice([0, 0, 0], [-1, -1, 3]));
    const res = await upscaleToRgb(model.upscaler, input, {
      patchSize: model.patchSize,
      padding: model.padding,
      signal: controller.signal,
      progress: (pct: number) => post({ type: 'progress', id, pct }),
    });
    input.dispose();
    input = null;
    performance.mark(`enhance-${id}:end`);
    const enhanceMs = performance.measure(`enhance-${id}`, `enhance-${id}:start`, `enhance-${id}:end`).duration;

    // Pack RGB -> RGBA. Alpha is carried over from the input by nearest neighbour,
    // so transparent PNGs stay transparent (the models only see RGB).
    const out = new Uint8ClampedArray(res.width * res.height * 4);
    const sx = msg.width / res.width;
    const sy = msg.height / res.height;
    for (let y = 0, s = 0, d = 0; y < res.height; y++) {
      const rowA = Math.min(msg.height - 1, Math.floor(y * sy)) * msg.width;
      for (let x = 0; x < res.width; x++, s += 3, d += 4) {
        out[d] = res.rgb[s] ?? 0;
        out[d + 1] = res.rgb[s + 1] ?? 0;
        out[d + 2] = res.rgb[s + 2] ?? 0;
        out[d + 3] = src[(rowA + Math.min(msg.width - 1, Math.floor(x * sx))) * 4 + 3] ?? 255;
      }
    }
    finished = true;
    post(
      {
        type: 'done', id, width: res.width, height: res.height, pixels: out.buffer,
        enhanceMs, shapeWarmupMs, numTensors: tf.memory().numTensors,
      },
      [out.buffer],
    );
  } catch (e) {
    if (e instanceof AbortError || controller.signal.aborted) return; // 'aborted' is posted in finally
    finished = true;
    const message = errText(e);
    post({ type: 'error', id, code: classifyError(message, 'enhance'), message });
  } finally {
    input?.dispose();
    controllers.delete(id);
    abortedEarly.delete(id);
    performance.clearMarks(`enhance-${id}:start`);
    performance.clearMarks(`enhance-${id}:end`);
    performance.clearMeasures(`enhance-${id}`);
    // After cleanup, so the reported count is the real one.
    if (!finished) post({ type: 'aborted', id, numTensors: tf.memory().numTensors });
  }
}

function enqueue(job: () => Promise<void>): void {
  queue = queue.then(job, job);
}

self.onmessage = (ev: MessageEvent<unknown>) => {
  const msg = ev.data;
  // Security review F1/F2: validate type and fields before anything reaches tfjs.
  if (!isToWorker(msg)) {
    const id = typeof (msg as { id?: unknown } | null)?.id === 'number' ? (msg as { id: number }).id : undefined;
    post({ type: 'error', id, code: 'bad-request', message: 'malformed message' });
    return;
  }
  switch (msg.type) {
    case 'load':
      enqueue(() => load(msg));
      break;
    case 'enhance':
      enqueue(() => enhance(msg));
      break;
    case 'abort': {
      const c = controllers.get(msg.id);
      if (c) c.abort();
      else abortedEarly.add(msg.id);
      break;
    }
    default:
      assertNever(msg);
  }
};
