// metrics.ts: PSNR and SSIM over RGBA images.
// PSNR convention (decision Option A, the course lab's cv2.PSNR): R, G and B
// together, alpha ignored, MAX = 255, no Y/luma conversion, no border crop.
// SSIM: skimage.metrics.structural_similarity(truth, test, channel_axis=2,
// data_range=255, gaussian_weights=True, sigma=1.5, use_sample_covariance=False),
// i.e. Wang et al. settings; mean of the R, G, B SSIMs.
// Parity with OpenCV 4.10.0 / scikit-image 0.26.0: tests/fixtures/golden/metrics.json.
import type { RGBAImage } from './image';
// Indexed reads use `?? 0` for noUncheckedIndexedAccess; every index is in range by construction.

export interface PsnrResult {
  /** dB. Identical images give 361.20 (OpenCV's value), never Infinity. */
  readonly psnr: number;
  /** Mean squared error over R, G, B. 0 means identical. */
  readonly mse: number;
}

function assertComparable(a: RGBAImage, b: RGBAImage): void {
  if (a.width !== b.width || a.height !== b.height) {
    throw new RangeError(`size mismatch: ${a.width}x${a.height} vs ${b.width}x${b.height}`);
  }
  if (a.data.length !== a.width * a.height * 4 || b.data.length !== b.width * b.height * 4) {
    throw new RangeError('data must be RGBA (width * height * 4 bytes)');
  }
}

/** Mean squared error over R, G, B (alpha ignored). Throws on size mismatch. */
export function mseRGB(truth: RGBAImage, test: RGBAImage): number {
  assertComparable(truth, test);
  const a = truth.data;
  const b = test.data;
  let sse = 0;
  for (let i = 0; i < a.length; i += 4) {
    const dr = (a[i] ?? 0) - (b[i] ?? 0);
    const dg = (a[i + 1] ?? 0) - (b[i + 1] ?? 0);
    const db = (a[i + 2] ?? 0) - (b[i + 2] ?? 0);
    sse += dr * dr + dg * dg + db * db;
  }
  return sse / (truth.width * truth.height * 3);
}

/**
 * PSNR in dB with OpenCV's formula (cv::PSNR, R = 255):
 * 20 * log10(R / (sqrt(MSE) + DBL_EPSILON)). Identical images give 361.20 dB.
 */
export function psnr(truth: RGBAImage, test: RGBAImage, R = 255): PsnrResult {
  const mse = mseRGB(truth, test);
  return { psnr: 20 * Math.log10(R / (Math.sqrt(mse) + Number.EPSILON)), mse };
}

// 1-D Gaussian taps as scipy.ndimage builds them: radius = int(truncate * sigma + 0.5).
function gaussianKernel(sigma: number, truncate: number): Float64Array {
  const r = Math.trunc(truncate * sigma + 0.5);
  const k = new Float64Array(2 * r + 1);
  let sum = 0;
  for (let i = -r; i <= r; i++) {
    const v = Math.exp((-0.5 * (i * i)) / (sigma * sigma));
    k[i + r] = v;
    sum += v;
  }
  for (let i = 0; i < k.length; i++) k[i] = (k[i] ?? 0) / sum;
  return k;
}

// scipy 'reflect' boundary (d c b a | a b c d | d c b a).
function reflect(i: number, n: number): number {
  const period = 2 * n;
  const j = ((i % period) + period) % period;
  return j < n ? j : period - 1 - j;
}

// Separable Gaussian filter of a w*h float plane.
function blur(src: Float64Array, w: number, h: number, k: Float64Array): Float64Array {
  const r = (k.length - 1) / 2;
  const tmp = new Float64Array(w * h);
  const out = new Float64Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let j = -r; j <= r; j++) s += (k[j + r] ?? 0) * (src[y * w + reflect(x + j, w)] ?? 0);
      tmp[y * w + x] = s;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let j = -r; j <= r; j++) s += (k[j + r] ?? 0) * (tmp[reflect(y + j, h) * w + x] ?? 0);
      out[y * w + x] = s;
    }
  }
  return out;
}

/** Mean SSIM over R, G, B (alpha ignored), skimage Wang et al. settings. Needs both sides >= 11 px (as skimage). */
export function ssim(truth: RGBAImage, test: RGBAImage, R = 255): number {
  assertComparable(truth, test);
  const { width: w, height: h } = truth;
  const k = gaussianKernel(1.5, 3.5); // 11 taps
  const pad = (k.length - 1) / 2; // skimage crops the filter radius before the mean
  if (w <= 2 * pad || h <= 2 * pad) {
    throw new RangeError(`SSIM needs images of at least ${k.length}x${k.length}, got ${w}x${h}`);
  }
  const C1 = (0.01 * R) ** 2;
  const C2 = (0.03 * R) ** 2;
  const n = w * h;
  let total = 0;
  for (let c = 0; c < 3; c++) {
    const x = new Float64Array(n);
    const y = new Float64Array(n);
    const xx = new Float64Array(n);
    const yy = new Float64Array(n);
    const xy = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = truth.data[i * 4 + c] ?? 0;
      const b = test.data[i * 4 + c] ?? 0;
      x[i] = a; y[i] = b; xx[i] = a * a; yy[i] = b * b; xy[i] = a * b;
    }
    const ux = blur(x, w, h, k);
    const uy = blur(y, w, h, k);
    const uxx = blur(xx, w, h, k);
    const uyy = blur(yy, w, h, k);
    const uxy = blur(xy, w, h, k);
    let sum = 0;
    let count = 0;
    for (let row = pad; row < h - pad; row++) {
      for (let col = pad; col < w - pad; col++) {
        const i = row * w + col;
        const mx = ux[i] ?? 0;
        const my = uy[i] ?? 0;
        const vx = (uxx[i] ?? 0) - mx * mx;
        const vy = (uyy[i] ?? 0) - my * my;
        const vxy = (uxy[i] ?? 0) - mx * my;
        sum += ((2 * mx * my + C1) * (2 * vxy + C2)) /
               ((mx * mx + my * my + C1) * (vx + vy + C2));
        count++;
      }
    }
    total += sum / count;
  }
  return total / 3;
}

/** UI text: 'identical (no error)' when mse === 0 (user decision 2026-12-04), else '31.42 dB'. */
export function formatPsnr(r: PsnrResult): string {
  return r.mse === 0 ? 'identical (no error)' : `${r.psnr.toFixed(2)} dB`;
}

/** UI text: SSIM with 4 decimals. */
export function formatSsim(v: number): string {
  return v.toFixed(4);
}
