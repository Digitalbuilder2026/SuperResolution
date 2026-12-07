// messages.ts: typed message protocol shared by the main thread (client.ts) and the
// enhance worker (enhance.worker.ts). Plan §4.4. Owner: browser-performance-engineer.
// Based on the verified example knowledge/browser-performance-engineer/examples/worker-protocol/.
// Pure module: no tfjs, no DOM, no worker globals, so both tsconfigs and Vitest (node) can load it.
import { MODELS, type ModelId } from './registry';

export type BackendName = 'webgl' | 'wasm' | 'cpu';

/** Main thread -> worker */
export type ToWorker =
  | {
      type: 'load';
      modelId: ModelId;
      /** Absolute URL of model.json, from resolveModelUrl(entry, document.baseURI). */
      modelUrl: string;
      patchSize: number;
      padding: number;
    }
  | {
      type: 'enhance';
      id: number;
      modelId: ModelId;
      width: number;
      height: number;
      /** RGBA, Uint8, length = width * height * 4. Transferred, not copied. */
      pixels: ArrayBuffer;
    }
  | { type: 'abort'; id: number };

/** Worker -> main thread */
export type FromWorker =
  | {
      type: 'loaded';
      modelId: ModelId;
      backend: BackendName;
      /** true when the model was already loaded; then loadMs and warmupMs are 0. */
      cached: boolean;
      loadMs: number;
      warmupMs: number;
      /** tf.memory().numTensors with the model loaded and warmed up (the leak-check baseline). */
      baselineTensors: number;
    }
  | { type: 'progress'; id: number; pct: number } // 0..1
  | {
      type: 'done';
      id: number;
      width: number;
      height: number;
      /** RGBA, Uint8, length = width * height * 4. Transferred. */
      pixels: ArrayBuffer;
      /** upscale() + pixel readback (await data()) only. */
      enhanceMs: number;
      /**
       * Shader warmup for a tile shape not seen before (an input side < patchSize gives a
       * min(patchSize, side) tile), run BEFORE the enhance timer; 0 when the shape was already warm.
       */
      shapeWarmupMs: number;
      /** Must equal baselineTensors. */
      numTensors: number;
    }
  | { type: 'aborted'; id: number; numTensors: number }
  | { type: 'error'; id?: number; code: WorkerErrorCode; message: string };

export type WorkerErrorCode = 'load-failed' | 'enhance-failed' | 'out-of-memory' | 'bad-request';

/**
 * The tile shape UpscalerJS uses for an input: min(patchSize, side) per axis, so an input side
 * shorter than patchSize gives a smaller tile than the one warmed up at load. Kenji P4 review M1:
 * a new shape costs a second shader compile (2.1 s vs 0.94 s on a repeat run, x2, Test mode), so the
 * worker warms each new shape once, outside the enhance timer (reported as shapeWarmupMs).
 */
export function tileShape(patchSize: number, height: number, width: number): [number, number] {
  return [Math.min(patchSize, height), Math.min(patchSize, width)];
}

/** Exhaustiveness helper: an unhandled message variant becomes a compile error. */
export function assertNever(x: never): never {
  throw new Error(`Unhandled message: ${JSON.stringify(x)}`);
}

/** Largest decoded image the worker accepts (plan PL-06: 25 megapixels). */
export const MAX_PIXELS = 25_000_000;

/** True for one of the registry's model ids (security review F2). */
export function isModelId(x: unknown): x is ModelId {
  return typeof x === 'string' && MODELS.some((m) => m.id === x);
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const isPosInt = (x: unknown): x is number => Number.isInteger(x) && (x as number) > 0;
const isNonNegInt = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0;

/** Same-origin check of a model URL (security review W-2): the URL must be http(s), on
 *  `origin`, and end with the registry's own relative path (e.g. /models/esrgan-slim/x2/model.json),
 *  so the worker never fetches weights from anywhere else. */
export function isAllowedModelUrl(modelUrl: string, modelId: ModelId, origin: string): boolean {
  let u: URL;
  try {
    u = new URL(modelUrl);
  } catch {
    return false;
  }
  const entry = MODELS.find((m) => m.id === modelId);
  return (
    !!entry &&
    (u.protocol === 'http:' || u.protocol === 'https:') &&
    u.origin === origin &&
    u.search === '' &&
    u.hash === '' &&
    u.pathname.endsWith(`/${entry.modelPath}`)
  );
}

/**
 * Runtime shape check for data arriving in the worker. Types are erased at runtime, so the
 * worker validates before touching tfjs and answers 'bad-request' on failure.
 */
export function isToWorker(x: unknown): x is ToWorker {
  if (!isObj(x)) return false;
  switch (x.type) {
    case 'load':
      return (
        isModelId(x.modelId) &&
        typeof x.modelUrl === 'string' &&
        isPosInt(x.patchSize) &&
        isNonNegInt(x.padding) &&
        (x.padding as number) * 2 < (x.patchSize as number) // UpscalerJS rejects padding*2 >= patchSize
      );
    case 'enhance':
      return (
        isNonNegInt(x.id) &&
        isModelId(x.modelId) &&
        isPosInt(x.width) &&
        isPosInt(x.height) &&
        (x.width as number) * (x.height as number) <= MAX_PIXELS &&
        x.pixels instanceof ArrayBuffer &&
        x.pixels.byteLength === (x.width as number) * (x.height as number) * 4
      );
    case 'abort':
      return isNonNegInt(x.id);
    default:
      return false;
  }
}

/**
 * Map a failure message to a WorkerErrorCode. GPU memory exhaustion and lost contexts
 * surface as plain Errors from tfjs/WebGL, so they are recognised by their text.
 * See the tfjs-memory-backends skill: "context lost" / "Failed to compile fragment shader"
 * mean the input or patch is too large.
 */
export function classifyError(message: string, phase: 'load' | 'enhance'): WorkerErrorCode {
  if (/out of memory|context lost|context_lost|failed to compile fragment shader|unable to create|allocat/i.test(message)) {
    return 'out-of-memory';
  }
  return phase === 'load' ? 'load-failed' : 'enhance-failed';
}

// ---- Bicubic "Before" worker (P4) -------------------------------------------------------------
// The Before image (cv2 INTER_CUBIC enlargement, src/lib/bicubic.ts) used to be computed on the
// main thread after the AI result: 1.5-2.3 s in one task for 1024 px at 4x (docs/perf.md, P4).
// It now runs in its own small worker (bicubic.worker.ts, no tfjs), in parallel with the enhance.

/** Largest Before image the bicubic worker will produce (4096 x 4096 = slim 1024 px at 4x fits). */
export const MAX_BICUBIC_OUTPUT_PIXELS = 4096 * 4096;

/** Main thread -> bicubic worker */
export interface BicubicRequest {
  type: 'bicubic';
  id: number;
  width: number;
  height: number;
  /** Integer enlargement factor, 1..8. */
  scale: number;
  /** RGBA, Uint8, length = width * height * 4. Transferred. */
  pixels: ArrayBuffer;
}

/** Bicubic worker -> main thread */
export type BicubicReply =
  | {
      type: 'bicubic-done';
      id: number;
      width: number;
      height: number;
      /** RGBA, Uint8, length = width * height * 4. Transferred. */
      pixels: ArrayBuffer;
      /** Time spent in upscaleBicubic, in the worker. */
      ms: number;
    }
  | { type: 'bicubic-error'; id?: number; message: string };

/** Runtime shape check for the bicubic worker (same rules as isToWorker). */
export function isBicubicRequest(x: unknown): x is BicubicRequest {
  if (!isObj(x) || x.type !== 'bicubic') return false;
  if (!isNonNegInt(x.id) || !isPosInt(x.width) || !isPosInt(x.height) || !isPosInt(x.scale)) return false;
  const w = x.width as number;
  const h = x.height as number;
  const s = x.scale as number;
  return (
    s <= 8 &&
    w * h <= MAX_PIXELS &&
    w * s * h * s <= MAX_BICUBIC_OUTPUT_PIXELS &&
    x.pixels instanceof ArrayBuffer &&
    x.pixels.byteLength === w * h * 4
  );
}
