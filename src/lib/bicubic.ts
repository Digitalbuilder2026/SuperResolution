// bicubic.ts: RGBA resize that follows OpenCV cv2.resize(..., interpolation=cv2.INTER_CUBIC):
// half-pixel centres, Keys kernel with A = -0.75, edge pixels repeated (clamped),
// no anti-aliasing when shrinking, results rounded and saturated to 0..255.
// We do NOT use canvas drawImage smoothing: its kernel is browser-defined, not INTER_CUBIC.
// Verified against OpenCV 4.10.0: tests/fixtures/golden/bicubic.json (max |diff| <= 1).
import { makeImage, type RGBAImage } from './image';

const A = -0.75;

function cubicWeights(t: number): [number, number, number, number] {
  const w0 = ((A * (t + 1) - 5 * A) * (t + 1) + 8 * A) * (t + 1) - 4 * A;
  const w1 = ((A + 2) * t - (A + 3)) * t * t + 1;
  const w2 = ((A + 2) * (1 - t) - (A + 3)) * (1 - t) * (1 - t) + 1;
  return [w0, w1, w2, 1 - w0 - w1 - w2];
}

/** Per output index: the 4 clamped source indices and their weights. */
function taps(outLen: number, inLen: number): { idx: Int32Array; wts: Float64Array } {
  const scale = inLen / outLen;
  const idx = new Int32Array(outLen * 4);
  const wts = new Float64Array(outLen * 4);
  for (let d = 0; d < outLen; d++) {
    const f = (d + 0.5) * scale - 0.5;
    const s = Math.floor(f);
    const w = cubicWeights(f - s);
    for (let k = 0; k < 4; k++) {
      idx[d * 4 + k] = Math.min(Math.max(s - 1 + k, 0), inLen - 1);
      wts[d * 4 + k] = w[k] ?? 0;
    }
  }
  return { idx, wts };
}

/** Resize all four channels (alpha included) with cv2 INTER_CUBIC rules. */
export function resizeBicubic(src: RGBAImage, outW: number, outH: number): RGBAImage {
  const out = makeImage(outW, outH); // validates outW/outH
  const { width: w, height: h, data } = src;
  if (data.length !== w * h * 4) throw new RangeError('source data must be RGBA (width * height * 4)');
  const tx = taps(outW, w);
  const ty = taps(outH, h);
  // Indexed reads use `?? 0` for noUncheckedIndexedAccess; every index is in range by construction.
  // Horizontal pass into float rows, then a vertical pass; the Uint8ClampedArray
  // store rounds half-to-even and clamps, like OpenCV's saturate_cast.
  const tmp = new Float64Array(outW * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < outW; x++) {
      for (let c = 0; c < 4; c++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += (tx.wts[x * 4 + k] ?? 0) * (data[(y * w + (tx.idx[x * 4 + k] ?? 0)) * 4 + c] ?? 0);
        tmp[(y * outW + x) * 4 + c] = s;
      }
    }
  }
  const o = out.data;
  for (let y = 0; y < outH; y++) {
    for (let x = 0; x < outW; x++) {
      for (let c = 0; c < 4; c++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += (ty.wts[y * 4 + k] ?? 0) * (tmp[((ty.idx[y * 4 + k] ?? 0) * outW + x) * 4 + c] ?? 0);
        o[(y * outW + x) * 4 + c] = s;
      }
    }
  }
  return out;
}

/** Normal-mode baseline: enlarge by an integer scale with INTER_CUBIC. */
export function upscaleBicubic(src: RGBAImage, scale: number): RGBAImage {
  if (!Number.isInteger(scale) || scale < 1) throw new RangeError(`scale must be a positive integer, got ${scale}`);
  return resizeBicubic(src, src.width * scale, src.height * scale);
}

/**
 * Lab protocol (CourseLabs CV-20, page 6, cell 8b): shrink the truth by `scale`
 * with INTER_CUBIC, enlarge back with INTER_CUBIC. `small` is also what the model
 * gets in Test mode, so model and baseline start from the same pixels.
 */
export function degradeThenRestore(truth: RGBAImage, scale: number): { small: RGBAImage; restored: RGBAImage } {
  if (!Number.isInteger(scale) || scale < 2) throw new RangeError(`scale must be an integer >= 2, got ${scale}`);
  if (truth.width % scale !== 0 || truth.height % scale !== 0) {
    throw new RangeError(`truth ${truth.width}x${truth.height} must divide by scale ${scale}`);
  }
  const small = resizeBicubic(truth, truth.width / scale, truth.height / scale);
  return { small, restored: resizeBicubic(small, truth.width, truth.height) };
}
