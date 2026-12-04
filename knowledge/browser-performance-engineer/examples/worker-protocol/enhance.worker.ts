// Module worker: picks a backend, "loads" a model once, then runs a patch-by-patch
// enhancement with progress, abort and a tensor-leak check.
// The "model" here is a stand-in (fixed 3x3 smoothing kernel + 2x bilinear resize) so
// the example runs with no weight download. In the app, the same places hold
// `new Upscaler({ model })` / `await upscaler.ready` (load) and
// `upscaler.upscale(tensor, { patchSize, padding, progress, signal, output: 'tensor' })` (enhance).
import * as tf from '@tensorflow/tfjs';
import { assertNever, type FromWorker, type ToWorker } from './messages.js';

declare const self: DedicatedWorkerGlobalScope;

const SCALE = 2;
let weights: tf.Tensor4D | null = null; // lives for the worker's lifetime (one model per worker)
let patchSize = 32;
let baselineTensors = 0;
const jobs = new Map<number, AbortController>();

function post(msg: FromWorker, transfer: Transferable[] = []): void {
  self.postMessage(msg, transfer);
}

/** webgl first; setBackend resolves false (it does not reject) when init fails, so check both. */
async function pickBackend(): Promise<string> {
  for (const name of ['webgl', 'cpu'] as const) {
    try {
      if (await tf.setBackend(name)) {
        await tf.ready();
        return tf.getBackend();
      }
    } catch {
      /* not registered or threw during init: try next */
    }
  }
  throw new Error('No TensorFlow.js backend could be initialised');
}

function runModel(patch: tf.Tensor3D): tf.Tensor3D {
  return tf.tidy(() => {
    const x = patch.toFloat().expandDims(0) as tf.Tensor4D; // [1,h,w,3]
    const smoothed = tf.depthwiseConv2d(x, weights!, 1, 'same');
    const up = tf.image.resizeBilinear(smoothed, [patch.shape[0] * SCALE, patch.shape[1] * SCALE]);
    return up.clipByValue(0, 255).squeeze([0]) as tf.Tensor3D;
  });
}

async function load(size: number): Promise<void> {
  const t0 = performance.now();
  const backend = await pickBackend();
  patchSize = size;
  weights?.dispose();
  weights = tf.tidy(() => tf.fill([3, 3, 3, 1], 1 / 9) as tf.Tensor4D);
  // Warm up with the real patch shape so shader compilation is part of "load", not "enhance".
  const warmIn = tf.zeros([patchSize, patchSize, 3]) as tf.Tensor3D;
  const warm = runModel(warmIn);
  await warm.data();
  tf.dispose([warmIn, warm]); // both: tensors made outside tf.tidy are ours to free
  tf.disposeVariables();
  baselineTensors = tf.memory().numTensors; // = weights only
  post({ type: 'ready', backend, loadMs: performance.now() - t0, baselineTensors });
}

async function enhance(id: number, width: number, height: number, buf: ArrayBuffer): Promise<void> {
  const controller = new AbortController();
  jobs.set(id, controller);
  const out = new Uint8ClampedArray(width * SCALE * height * SCALE * 4);
  let rgb: tf.Tensor3D | null = null;
  const t0 = performance.now();
  let completed = false;
  try {
    rgb = tf.tidy(() =>
      (tf.tensor3d(new Uint8Array(buf), [height, width, 4], 'int32') as tf.Tensor3D).slice([0, 0, 0], [height, width, 3]),
    );
    const total = Math.ceil(height / patchSize) * Math.ceil(width / patchSize);
    let done = 0;
    for (let y = 0; y < height; y += patchSize) {
      for (let x = 0; x < width; x += patchSize) {
        if (controller.signal.aborted) return; // 'aborted' is posted in finally, after cleanup
        const h = Math.min(patchSize, height - y);
        const w = Math.min(patchSize, width - x);
        // Slice + model inside one tidy: the slice is an intermediate and is freed with it.
        const src = rgb;
        const res = tf.tidy(() => runModel(src.slice([y, x, 0], [h, w, 3]) as tf.Tensor3D));
        let data: Float32Array | Int32Array | Uint8Array;
        try {
          data = await res.data(); // async read: does not block the worker's event loop
        } finally {
          res.dispose();
        }
        for (let r = 0; r < h * SCALE; r++) {
          for (let c = 0; c < w * SCALE; c++) {
            const s = (r * w * SCALE + c) * 3;
            const d = ((y * SCALE + r) * width * SCALE + (x * SCALE + c)) * 4;
            out[d] = data[s]; out[d + 1] = data[s + 1]; out[d + 2] = data[s + 2]; out[d + 3] = 255;
          }
        }
        done++;
        post({ type: 'progress', id, pct: done / total });
        // Yield a macrotask so a queued 'abort' message can be delivered between patches.
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    rgb.dispose();
    rgb = null;
    completed = true;
    post(
      {
        type: 'done', id, width: width * SCALE, height: height * SCALE, pixels: out.buffer,
        enhanceMs: performance.now() - t0, numTensors: tf.memory().numTensors,
      },
      [out.buffer],
    );
  } finally {
    rgb?.dispose();
    jobs.delete(id);
    if (!completed && controller.signal.aborted) {
      post({ type: 'aborted', id, numTensors: tf.memory().numTensors });
    }
  }
}

self.onmessage = (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data;
  switch (msg.type) {
    case 'load':
      load(msg.patchSize).catch((e: unknown) => post({ type: 'error', message: String(e) }));
      break;
    case 'enhance':
      if (!weights) {
        post({ type: 'error', id: msg.id, message: 'enhance before load' });
        break;
      }
      enhance(msg.id, msg.width, msg.height, msg.pixels).catch((e: unknown) =>
        post({ type: 'error', id: msg.id, message: String(e) }),
      );
      break;
    case 'abort':
      jobs.get(msg.id)?.abort();
      break;
    default:
      assertNever(msg);
  }
};
