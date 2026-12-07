# PSNR + SSIM in TypeScript that match cv2.PSNR and skimage

Goal: a pure `metrics.ts` for "Test mode" that works on RGBA `ImageData`-like buffers and gives the **same numbers as the course lab** (`cv2.PSNR`: R, G, B together, MAX 255, no Y conversion, no border crop) and as scikit-image SSIM with the Wang et al. settings (`gaussian_weights=True, sigma=1.5, use_sample_covariance=False, data_range=255, channel_axis=2`).

Key points
- Alpha is ignored; MSE is divided by `width * height * 3`.
- `psnr()` uses OpenCV's form `20*log10(255 / (sqrt(MSE) + DBL_EPSILON))`, so identical images give 361.20 dB exactly like `cv2.PSNR`. It also returns `mse` so the UI can print "identical" when `mse === 0`.
- SSIM ports skimage: 11-tap Gaussian (truncate 3.5), scipy `reflect` borders, 5-px crop of the SSIM map, mean of the three channel means.
- Test pair: 96x96 synthetic truth, degraded the lab way (INTER_CUBIC down x4, INTER_CUBIC up x4).

## metrics.ts
```ts
// metrics.ts: PSNR and SSIM over RGBA ImageData-like buffers.
// PSNR follows the course lab convention (cv2.PSNR): R, G and B channels
// together, alpha ignored, MAX = 255, no Y conversion, no border crop.
// SSIM follows skimage.metrics.structural_similarity with the Wang et al.
// settings: gaussian_weights=True, sigma=1.5, use_sample_covariance=False,
// data_range=255, channel_axis=2 (mean of the per-channel SSIMs).

export interface ImageLike {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray | Uint8Array; // RGBA, 4 bytes per pixel
}

function assertSameSize(a: ImageLike, b: ImageLike): void {
  if (a.width !== b.width || a.height !== b.height) {
    throw new Error(`size mismatch: ${a.width}x${a.height} vs ${b.width}x${b.height}`);
  }
  if (a.data.length !== a.width * a.height * 4 || b.data.length !== b.width * b.height * 4) {
    throw new Error('data must be RGBA (width * height * 4 bytes)');
  }
}

/** Mean squared error over R, G, B (alpha ignored). */
export function mseRGB(truth: ImageLike, test: ImageLike): number {
  assertSameSize(truth, test);
  const a = truth.data, b = test.data;
  let sse = 0;
  for (let i = 0; i < a.length; i += 4) {
    const dr = a[i] - b[i], dg = a[i + 1] - b[i + 1], db = a[i + 2] - b[i + 2];
    sse += dr * dr + dg * dg + db * db;
  }
  return sse / (truth.width * truth.height * 3);
}

/**
 * PSNR in dB, same formula as OpenCV's cv::PSNR (R = 255):
 * 20 * log10(R / (sqrt(MSE) + DBL_EPSILON)). Identical images give
 * about 361.2 dB, not Infinity; check `mse === 0` to show "identical".
 */
export function psnr(truth: ImageLike, test: ImageLike, R = 255): { psnr: number; mse: number } {
  const mse = mseRGB(truth, test);
  return { psnr: 20 * Math.log10(R / (Math.sqrt(mse) + Number.EPSILON)), mse };
}

// 1-D Gaussian taps as scipy.ndimage builds them: radius = int(truncate*sigma + 0.5).
function gaussianKernel(sigma: number, truncate: number): Float64Array {
  const r = Math.trunc(truncate * sigma + 0.5);
  const k = new Float64Array(2 * r + 1);
  let sum = 0;
  for (let i = -r; i <= r; i++) { k[i + r] = Math.exp(-0.5 * (i * i) / (sigma * sigma)); sum += k[i + r]; }
  for (let i = 0; i < k.length; i++) k[i] /= sum;
  return k;
}

// scipy 'reflect' boundary (d c b a | a b c d | d c b a).
function reflect(i: number, n: number): number {
  const period = 2 * n;
  i = ((i % period) + period) % period;
  return i < n ? i : period - 1 - i;
}

// Separable Gaussian filter of a w*h float plane.
function blur(src: Float64Array, w: number, h: number, k: Float64Array): Float64Array {
  const r = (k.length - 1) / 2;
  const tmp = new Float64Array(w * h), out = new Float64Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let j = -r; j <= r; j++) s += k[j + r] * src[y * w + reflect(x + j, w)];
    tmp[y * w + x] = s;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let j = -r; j <= r; j++) s += k[j + r] * tmp[reflect(y + j, h) * w + x];
    out[y * w + x] = s;
  }
  return out;
}

/** Mean SSIM over R, G, B (alpha ignored), skimage Wang et al. settings. */
export function ssim(truth: ImageLike, test: ImageLike, R = 255): number {
  assertSameSize(truth, test);
  const { width: w, height: h } = truth;
  const sigma = 1.5, truncate = 3.5;
  const k = gaussianKernel(sigma, truncate);
  const pad = (k.length - 1) / 2; // skimage crops the filter radius before the mean
  if (w <= 2 * pad || h <= 2 * pad) throw new Error(`image must be larger than ${k.length}x${k.length}`);
  const C1 = (0.01 * R) ** 2, C2 = (0.03 * R) ** 2;
  const n = w * h;
  let total = 0;
  for (let c = 0; c < 3; c++) {
    const x = new Float64Array(n), y = new Float64Array(n);
    const xx = new Float64Array(n), yy = new Float64Array(n), xy = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = truth.data[i * 4 + c], b = test.data[i * 4 + c];
      x[i] = a; y[i] = b; xx[i] = a * a; yy[i] = b * b; xy[i] = a * b;
    }
    const ux = blur(x, w, h, k), uy = blur(y, w, h, k);
    const uxx = blur(xx, w, h, k), uyy = blur(yy, w, h, k), uxy = blur(xy, w, h, k);
    let sum = 0, count = 0;
    for (let row = pad; row < h - pad; row++) for (let col = pad; col < w - pad; col++) {
      const i = row * w + col;
      const vx = uxx[i] - ux[i] * ux[i], vy = uyy[i] - uy[i] * uy[i], vxy = uxy[i] - ux[i] * uy[i];
      const s = ((2 * ux[i] * uy[i] + C1) * (2 * vxy + C2)) /
                ((ux[i] * ux[i] + uy[i] * uy[i] + C1) * (vx + vy + C2));
      sum += s; count++;
    }
    total += sum / count;
  }
  return total / 3;
}
```

## make_pair.py (reference values, run with the venv)
```python
# make_pair.py: build a deterministic truth image, degrade it the lab's way
# (cv2.INTER_CUBIC downscale x4, then INTER_CUBIC upscale back), score with
# cv2.PSNR and skimage SSIM, and write both images as raw RGBA for Node.
import json, sys
import numpy as np, cv2
from skimage.metrics import structural_similarity

out = sys.argv[1]
rng = np.random.default_rng(20)
h = w = 96
yy, xx = np.mgrid[0:h, 0:w]
truth = np.zeros((h, w, 3), np.float64)
truth[..., 0] = 40 + 1.5 * xx                     # B ramp
truth[..., 1] = 200 - 1.2 * yy                    # G ramp
truth[..., 2] = 128 + 60 * np.sin(xx / 5.0)       # R stripes
truth += rng.normal(0, 8, truth.shape)            # texture
truth = np.clip(truth, 0, 255).astype(np.uint8)
cv2.circle(truth, (48, 48), 20, (20, 20, 230), 3)
cv2.putText(truth, 'SR', (8, 88), cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 255), 2)

s = 4
small = cv2.resize(truth, (w // s, h // s), interpolation=cv2.INTER_CUBIC)
test = cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)

def to_rgba(bgr):
    return cv2.cvtColor(bgr, cv2.COLOR_BGR2RGBA)

to_rgba(truth).tofile(f'{out}/truth.rgba')
to_rgba(test).tofile(f'{out}/test.rgba')
cv2.imwrite(f'{out}/truth.png', truth); cv2.imwrite(f'{out}/test.png', test)

psnr = cv2.PSNR(truth, test)                      # lab convention: all channels, R=255
mse = np.mean((test.astype(np.float64) - truth) ** 2)
ssim = structural_similarity(truth, test, channel_axis=2, data_range=255,
                             gaussian_weights=True, sigma=1.5,
                             use_sample_covariance=False)
ssim_default = structural_similarity(truth, test, channel_axis=2, data_range=255)
res = dict(width=w, height=h, psnr_cv2=psnr,
           psnr_by_hand=10 * np.log10(255 ** 2 / mse),
           ssim_wang=ssim, ssim_skimage_defaults=ssim_default,
           psnr_identical_cv2=cv2.PSNR(truth, truth.copy()))
print(json.dumps(res, indent=1))
json.dump(res, open(f'{out}/python.json', 'w'))
```

## check.ts (Node, compares with Python)
```ts
// check.ts: load the raw RGBA pair written by make_pair.py and compare with Python.
import { readFileSync } from 'node:fs';
import { psnr, ssim, type ImageLike } from './metrics.ts';

const dir = process.argv[2];
const ref = JSON.parse(readFileSync(`${dir}/python.json`, 'utf8'));
const load = (name: string): ImageLike => ({
  width: ref.width, height: ref.height, data: new Uint8Array(readFileSync(`${dir}/${name}.rgba`)),
});
const truth = load('truth'), test = load('test');
const p = psnr(truth, test), s = ssim(truth, test), same = psnr(truth, truth);
console.log(`PSNR  node ${p.psnr.toFixed(10)}  python cv2.PSNR ${ref.psnr_cv2.toFixed(10)}  diff ${Math.abs(p.psnr - ref.psnr_cv2).toExponential(2)}`);
console.log(`SSIM  node ${s.toFixed(10)}  python skimage   ${ref.ssim_wang.toFixed(10)}  diff ${Math.abs(s - ref.ssim_wang).toExponential(2)}`);
console.log(`identical: node ${same.psnr.toFixed(4)} dB (mse ${same.mse})  python ${ref.psnr_identical_cv2.toFixed(4)} dB`);
console.log(`identical SSIM: ${ssim(truth, truth)}`);
const ok = Math.abs(p.psnr - ref.psnr_cv2) < 1e-6 && Math.abs(s - ref.ssim_wang) < 1e-6;
console.log(ok ? 'MATCH' : 'MISMATCH');
process.exit(ok ? 0 : 1);
```

## Verified
Run on 2026-12-04, Python 3 venv (opencv-contrib 4.10.0, scikit-image 0.26.0, numpy 2.5.5), Node v22.23.5, tsc 6.0.2, in the scratch folder holding the three files above.

```
$ venv/bin/python -I make_pair.py .
{
 "width": 96,
 "height": 96,
 "psnr_cv2": 19.457752263431086,
 "psnr_by_hand": 19.457752263431086,
 "ssim_wang": 0.5702594934851551,
 "ssim_skimage_defaults": 0.5961286190632596,
 "psnr_identical_cv2": 361.20199909921956
}

$ node --experimental-strip-types check.ts .
PSNR  node 19.4577522634  python cv2.PSNR 19.4577522634  diff 0.00e+0
SSIM  node 0.5702594935  python skimage   0.5702594935  diff 3.33e-16
identical: node 361.2020 dB (mse 0)  python 361.2020 dB
identical SSIM: 1
MATCH
exit=0

$ tsc --noEmit --strict --target es2022 --lib es2022,dom metrics.ts
tsc exit=0
```

Result: PSNR identical to cv2.PSNR (difference 0), SSIM within 3.3e-16 of skimage. The skimage *default* call (uniform 7x7 window) gives 0.5961 on the same pair, so always state the SSIM settings.

## How to reuse
- Copy into `src/lib/metrics.ts`; QA can turn `check.ts` into a Vitest test with the two numbers above as fixtures.
- **Tolerances (two levels, both tested in `tests/unit/metrics.test.ts`):** the acceptance tolerance is the lab checkpoint, PSNR within **0.02 dB** of `cv2.PSNR` and SSIM within **0.001** of skimage (backlog SR-031). Because the port matches far more closely (PSNR difference 0, SSIM about 1e-15), the tests also assert **1e-6** as a drift guard, so a silent change in the formula is caught long before it reaches the lab tolerance. The `check.ts` above uses only the 1e-6 guard. The `image-quality-metrics` skill also says 1e-6; read it as the drift guard, not the acceptance limit.
- Cost is O(pixels x 11 x 2 x 5 planes x 3 channels); run it in the worker for large images.
