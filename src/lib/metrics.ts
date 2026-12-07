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

// skimage settings: sigma 1.5, truncate 3.5 -> radius 5, 11 taps. Built once per module.
const KERNEL = gaussianKernel(1.5, 3.5);

/**
 * Mean SSIM over R, G, B (alpha ignored), skimage Wang et al. settings. Needs both sides >= 11 px (as skimage).
 *
 * Performance (P4, docs/perf.md "Test mode"): skimage filters the whole plane with scipy 'reflect' borders and
 * then crops `radius` px off every side of the SSIM map before the mean. Every kept pixel's 11x11 window lies
 * fully inside the image, so the reflected border values never reach the result. We therefore filter only
 * what the cropped mean reads: the horizontal pass over the interior columns of every row, the vertical pass
 * over the interior rows, fused with the SSIM formula. No reflect indexing is needed at all.
 * The floating-point operations per kept pixel (tap order, products, horizontal-then-vertical, row-major sum)
 * are the same as the earlier full-plane implementation, so results are bit-identical to it
 * (tests/unit/metrics.test.ts checks <= 1e-12 against a copy of that implementation).
 */
export function ssim(truth: RGBAImage, test: RGBAImage, R = 255): number {
  assertComparable(truth, test);
  const { width: w, height: h } = truth;
  const k = KERNEL;
  const K = k.length;
  const pad = (K - 1) / 2; // skimage crops the filter radius before the mean
  if (w <= 2 * pad || h <= 2 * pad) {
    throw new RangeError(`SSIM needs images of at least ${K}x${K}, got ${w}x${h}`);
  }
  const C1 = (0.01 * R) ** 2;
  const C2 = (0.03 * R) ** 2;
  const n = w * h;
  const tw = w - 2 * pad; // interior width: the only columns the cropped mean reads
  const th = h - 2 * pad;
  const count = tw * th;
  const td = truth.data;
  const sd = test.data;
  // Buffers allocated once per call and reused for the three channels.
  const X = new Float64Array(n);
  const Y = new Float64Array(n);
  const hx = new Float64Array(tw * h); // horizontal pass of x, y, x^2, y^2, x*y (interior columns, all rows)
  const hy = new Float64Array(tw * h);
  const hxx = new Float64Array(tw * h);
  const hyy = new Float64Array(tw * h);
  const hxy = new Float64Array(tw * h);
  let total = 0;
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < n; i++) {
      X[i] = td[i * 4 + c] ?? 0;
      Y[i] = sd[i * 4 + c] ?? 0;
    }
    // Horizontal 11-tap pass. Output column x (interior, pad <= x < w - pad) is stored at x - pad.
    for (let row = 0; row < h; row++) {
      const src = row * w;
      const dst = row * tw;
      for (let x = 0; x < tw; x++) {
        const base = src + x; // = row*w + (x+pad) - pad: first tap
        let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
        for (let j = 0; j < K; j++) {
          const kj = k[j] ?? 0;
          const a = X[base + j] ?? 0;
          const b = Y[base + j] ?? 0;
          sx += kj * a;
          sy += kj * b;
          sxx += kj * (a * a);
          syy += kj * (b * b);
          sxy += kj * (a * b);
        }
        hx[dst + x] = sx; hy[dst + x] = sy; hxx[dst + x] = sxx; hyy[dst + x] = syy; hxy[dst + x] = sxy;
      }
    }
    // Vertical 11-tap pass over interior rows, fused with the SSIM map and its row-major mean.
    let sum = 0;
    for (let row = pad; row < h - pad; row++) {
      const top = (row - pad) * tw;
      for (let x = 0; x < tw; x++) {
        let mx = 0, my = 0, mxx = 0, myy = 0, mxy = 0;
        for (let j = 0, p = top + x; j < K; j++, p += tw) {
          const kj = k[j] ?? 0;
          mx += kj * (hx[p] ?? 0);
          my += kj * (hy[p] ?? 0);
          mxx += kj * (hxx[p] ?? 0);
          myy += kj * (hyy[p] ?? 0);
          mxy += kj * (hxy[p] ?? 0);
        }
        const vx = mxx - mx * mx;
        const vy = myy - my * my;
        const vxy = mxy - mx * my;
        sum += ((2 * mx * my + C1) * (2 * vxy + C2)) /
               ((mx * mx + my * my + C1) * (vx + vy + C2));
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
