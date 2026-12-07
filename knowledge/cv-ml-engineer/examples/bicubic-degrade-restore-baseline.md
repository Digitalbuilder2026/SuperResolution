# Degrade-then-restore bicubic baseline (lab convention, in the browser)

Goal: build the lab's Test-mode baseline without Python: shrink the truth by `s` with bicubic, enlarge back with bicubic, score with `cv2.PSNR`-style PSNR. Canvas `drawImage` resampling is browser-defined, so we resize ourselves with OpenCV's `INTER_CUBIC` rules (half-pixel centres, Keys kernel A = -0.75, clamped edges, no anti-aliasing when shrinking).

The same `degradeThenRestore()` output (`small`) is what we feed ESRGAN in Test mode, so model and baseline start from the same pixels.

## bicubic.ts
```ts
// bicubic.ts: an RGBA resize that follows OpenCV's cv2.resize(..., INTER_CUBIC)
// (half-pixel centres, Keys kernel with A = -0.75, edge pixels repeated,
// no anti-aliasing when shrinking), so the browser can build the lab's
// degrade-then-restore baseline without canvas resampling.
import type { ImageLike } from '../ex1/metrics.ts';

export interface RGBAImage extends ImageLike { readonly data: Uint8ClampedArray; }

const A = -0.75;
function cubicWeights(t: number): [number, number, number, number] {
  const w0 = ((A * (t + 1) - 5 * A) * (t + 1) + 8 * A) * (t + 1) - 4 * A;
  const w1 = ((A + 2) * t - (A + 3)) * t * t + 1;
  const w2 = ((A + 2) * (1 - t) - (A + 3)) * (1 - t) * (1 - t) + 1;
  return [w0, w1, w2, 1 - w0 - w1 - w2];
}

// Precompute, per output index, the 4 clamped source indices and weights.
function taps(outLen: number, inLen: number) {
  const scale = inLen / outLen;
  const idx = new Int32Array(outLen * 4), wts = new Float64Array(outLen * 4);
  for (let d = 0; d < outLen; d++) {
    const f = (d + 0.5) * scale - 0.5;
    const s = Math.floor(f);
    const w = cubicWeights(f - s);
    for (let k = 0; k < 4; k++) {
      idx[d * 4 + k] = Math.min(Math.max(s - 1 + k, 0), inLen - 1);
      wts[d * 4 + k] = w[k];
    }
  }
  return { idx, wts };
}

export function resizeBicubic(src: ImageLike, outW: number, outH: number): RGBAImage {
  const { width: w, height: h, data } = src;
  const tx = taps(outW, w), ty = taps(outH, h);
  // Horizontal pass into float rows, then vertical pass with rounding.
  const tmp = new Float64Array(outW * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < outW; x++) for (let c = 0; c < 4; c++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += tx.wts[x * 4 + k] * data[(y * w + tx.idx[x * 4 + k]) * 4 + c];
    tmp[(y * outW + x) * 4 + c] = s;
  }
  const out = new Uint8ClampedArray(outW * outH * 4); // clamps and rounds like saturate_cast
  for (let y = 0; y < outH; y++) for (let x = 0; x < outW; x++) for (let c = 0; c < 4; c++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += ty.wts[y * 4 + k] * tmp[(ty.idx[y * 4 + k] * outW + x) * 4 + c];
    out[(y * outW + x) * 4 + c] = s;
  }
  return { width: outW, height: outH, data: out };
}

/** Lab protocol: shrink the truth by `scale` with bicubic, enlarge back with bicubic. */
export function degradeThenRestore(truth: ImageLike, scale: number): { small: RGBAImage; restored: RGBAImage } {
  if (truth.width % scale || truth.height % scale) throw new Error(`truth must divide by ${scale}`);
  const small = resizeBicubic(truth, truth.width / scale, truth.height / scale);
  return { small, restored: resizeBicubic(small, truth.width, truth.height) };
}
```

## baseline.py (lab cell 8b style, reference)
```python
# baseline.py: the lab's bicubic baseline (cell 8b style) at x2, x3, x4 on the
# 96x96 truth from example 1; writes cv2's small and restored images for Node.
import json, sys, time
import numpy as np, cv2
truth_path, out = sys.argv[1], sys.argv[2]
truth = cv2.imread(truth_path)
rows = []
for scale in (2, 3, 4):
    small = cv2.resize(truth, (truth.shape[1] // scale, truth.shape[0] // scale), interpolation=cv2.INTER_CUBIC)
    t0 = time.time()
    up = cv2.resize(small, (truth.shape[1], truth.shape[0]), interpolation=cv2.INTER_CUBIC)
    ms = (time.time() - t0) * 1000
    rows.append(['Bicubic', scale, cv2.PSNR(up, truth), ms])
    cv2.cvtColor(small, cv2.COLOR_BGR2RGBA).tofile(f'{out}/cv2_small_x{scale}.rgba')
    cv2.cvtColor(up, cv2.COLOR_BGR2RGBA).tofile(f'{out}/cv2_up_x{scale}.rgba')
for r in rows:
    print(f'{r[0]:8s} x{r[1]}  PSNR {r[2]:.4f} dB  {r[3]:.3f} ms')
json.dump(rows, open(f'{out}/cv2_baseline.json', 'w'))
```

## check.ts (Node vs cv2)
```ts
// check.ts: compare the TS bicubic baseline with cv2 (pixels and PSNR).
import { readFileSync } from 'node:fs';
import { psnr, type ImageLike } from '../ex1/metrics.ts';
import { degradeThenRestore } from './bicubic.ts';

const dir = process.argv[2];
const W = 96, H = 96;
const raw = (p: string, w: number, h: number): ImageLike => ({ width: w, height: h, data: new Uint8Array(readFileSync(p)) });
const truth = raw(`${dir}/../ex1/truth.rgba`, W, H);
const ref: [string, number, number, number][] = JSON.parse(readFileSync(`${dir}/cv2_baseline.json`, 'utf8'));
let ok = true;
for (const [, scale, cvPsnr] of ref) {
  const t0 = performance.now();
  const { small, restored } = degradeThenRestore(truth, scale);
  const ms = performance.now() - t0;
  const cvSmall = raw(`${dir}/cv2_small_x${scale}.rgba`, W / scale, H / scale);
  const cvUp = raw(`${dir}/cv2_up_x${scale}.rgba`, W, H);
  const maxDiff = (a: ImageLike, b: ImageLike) => { let m = 0; for (let i = 0; i < a.data.length; i++) m = Math.max(m, Math.abs(a.data[i] - b.data[i])); return m; };
  const p = psnr(truth, restored).psnr;
  console.log(`x${scale}  TS PSNR ${p.toFixed(4)} dB  cv2 PSNR ${cvPsnr.toFixed(4)} dB  |diff| ${Math.abs(p - cvPsnr).toFixed(4)}  max px diff small ${maxDiff(small, cvSmall)} restored ${maxDiff(restored, cvUp)}  (${ms.toFixed(2)} ms)`);
  if (Math.abs(p - cvPsnr) > 0.05) ok = false;
}
console.log(ok ? 'WITHIN 0.05 dB OF cv2' : 'OUTSIDE TOLERANCE');
process.exit(ok ? 0 : 1);
```

## Verified
Run on 2026-12-04 (same venv and Node as the PSNR example; `../ex1` holds `metrics.ts` and the 96x96 `truth.png`/`truth.rgba` from `psnr-ssim-typescript-matches-cv2.md`).

```
$ venv/bin/python -I baseline.py ../ex1/truth.png .
Bicubic  x2  PSNR 24.4733 dB  0.075 ms
Bicubic  x3  PSNR 21.2606 dB  0.016 ms
Bicubic  x4  PSNR 19.4578 dB  0.013 ms

$ node --experimental-strip-types check.ts .
x2  TS PSNR 24.4733 dB  cv2 PSNR 24.4733 dB  |diff| 0.0000  max px diff small 0 restored 0  (11.68 ms)
x3  TS PSNR 21.2610 dB  cv2 PSNR 21.2606 dB  |diff| 0.0004  max px diff small 0 restored 1  (10.09 ms)
x4  TS PSNR 19.4578 dB  cv2 PSNR 19.4578 dB  |diff| 0.0000  max px diff small 0 restored 0  (1.48 ms)
WITHIN 0.05 dB OF cv2
exit=0

$ tsc --noEmit --strict --target es2022 --lib es2022,dom --allowImportingTsExtensions bicubic.ts
tsc exit=0
```

Result: the downscaled images are bit-identical to cv2 at x2/x3/x4; the x3 upscale differs by at most 1 grey level on some pixels (probably OpenCV's fixed-point uint8 path; cause not verified), changing PSNR by 0.0004 dB. Good enough for Test mode; state "cv2-compatible bicubic, within 0.001 dB".

## Notes
- Tolerances: this scratch check used 0.05 dB. The project tests (`tests/unit/bicubic.test.ts`) use the stricter acceptance limits: max |pixel diff| <= 1 against `cv2.resize(INTER_CUBIC)` on every channel, and restored PSNR within 0.02 dB of cv2 (same as the metrics parity tolerance). Measured on the committed golden (`tests/fixtures/golden/bicubic.json`): small images bit-identical, restored max diff 1 at x3/x4, PSNR equal to 4 decimals.
- Truth sides must divide by the scale (the lab uses a 384x384 crop for x2/x3/x4). Crop the truth first.
- Timings above are on a 96x96 image in Node, first call includes JIT; report the baseline time as the lab does (enlarge only), not degrade + enlarge.
- On text or tiny inputs bicubic may beat ESRGAN on PSNR (lab page 7: 4-px letters, bicubic 16.08 dB vs EDSR 14.40 dB). Show the honesty warning there.
