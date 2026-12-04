# Example 1: Vitest unit test for a PSNR function (lab convention)

Goal: a good unit test for `src/lib/metrics.ts` PSNR under the user's Option A convention: cv2.PSNR style, MSE over **all colour channels**, MAX = 255. The course lab checks PSNR to within 0.02 dB.

Why it is a good test:
- It uses known analytic values. Identical images give Infinity. A constant offset d on every channel gives exactly 10·log10(255²/d²), for example d=5 gives 34.1514 dB.
- It cross-checks against a real external reference (OpenCV 4.10 `cv2.PSNR` on the same arrays), using the lab's 0.02 dB tolerance.
- It pins the edge cases: alpha is ignored, and size mismatch or non-RGBA input throws.
- **Mutation-checked:** changing MAX from 255 to 256 in `psnr.ts` made 6 of the 9 tests fail. The tests catch a wrong formula.

Important difference to document: for identical images, `cv2.PSNR` returns **361.20199909921956**, not infinity. Our function returns `Infinity`. Any "matches the lab within 0.02 dB" comparison must treat identical images as a special case.

## psnr.ts
```ts
/**
 * PSNR between two RGBA buffers (e.g. ImageData.data), lab convention:
 * cv2.PSNR-style, MSE over ALL colour channels (R, G, B), MAX = 255.
 * Alpha is ignored (cv2.imread gives 3-channel BGR; channel order does not change MSE).
 * Returns Infinity for identical images (cv2.PSNR returns ~361.2 dB there instead).
 */
export function psnrRGBA(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  if (a.length !== b.length) throw new RangeError(`size mismatch: ${a.length} vs ${b.length}`);
  if (a.length === 0 || a.length % 4 !== 0) throw new RangeError('expected non-empty RGBA data');
  let sum = 0;
  for (let i = 0; i < a.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const d = a[i + c] - b[i + c];
      sum += d * d;
    }
  }
  const mse = sum / ((a.length / 4) * 3);
  return mse === 0 ? Infinity : 10 * Math.log10((255 * 255) / mse);
}
```

## psnr.test.ts
```ts
import { describe, expect, test } from 'vitest';
import { psnrRGBA } from './psnr';

/** Build RGBA data from a per-colour-channel generator (alpha set separately). */
function rgba(pixels: number, colour: (i: number) => number, alpha = 255): Uint8ClampedArray {
  const out = new Uint8ClampedArray(pixels * 4); // clamps to 0..255 like np.clip
  for (let p = 0; p < pixels; p++) {
    for (let c = 0; c < 3; c++) out[p * 4 + c] = colour(p * 3 + c);
    out[p * 4 + 3] = alpha;
  }
  return out;
}

const pattern = (i: number) => (i * 37) % 256;            // 4x4x3 test pattern
const noise = (i: number) => ((i * 13) % 7) - 3;          // deterministic -3..3

describe('psnrRGBA (cv2.PSNR convention: all channels, MAX 255)', () => {
  test('identical images give Infinity', () => {
    const a = rgba(16, pattern);
    expect(psnrRGBA(a, a.slice())).toBe(Infinity);
  });

  test.each([1, 5, 16, 255])('constant offset d=%i on every channel gives 10*log10(255^2/d^2)', (d) => {
    const a = rgba(16, () => 0);
    const b = rgba(16, () => d);
    expect(psnrRGBA(a, b)).toBeCloseTo(10 * Math.log10((255 * 255) / (d * d)), 10);
  });

  test('d=5 offset matches the hand-computed value 34.1514 dB', () => {
    expect(psnrRGBA(rgba(16, () => 100), rgba(16, () => 105))).toBeCloseTo(34.15140352195873, 10);
  });

  test('matches OpenCV 4.10 cv2.PSNR on a mixed pattern within the lab 0.02 dB tolerance', () => {
    const a = rgba(16, pattern);
    const b = rgba(16, (i) => pattern(i) + noise(i));
    const cv2Reference = 42.31870508513068; // cv2.PSNR(a, b), same arrays built in numpy
    expect(Math.abs(psnrRGBA(a, b) - cv2Reference)).toBeLessThanOrEqual(0.02);
  });

  test('alpha channel is ignored', () => {
    expect(psnrRGBA(rgba(4, pattern, 255), rgba(4, pattern, 0))).toBe(Infinity);
  });

  test('rejects size mismatch and non-RGBA input', () => {
    expect(() => psnrRGBA(rgba(4, pattern), rgba(5, pattern))).toThrow(RangeError);
    expect(() => psnrRGBA(new Uint8ClampedArray(3), new Uint8ClampedArray(3))).toThrow(RangeError);
  });
});
```

## Reference values (Python, OpenCV)
The reference `42.31870508513068` was produced with the same arrays in numpy:
```python
import cv2, numpy as np
n = 48
a = np.array([(i*37) % 256 for i in range(n)], dtype=np.uint8).reshape(4, 4, 3)
b = np.clip(a.astype(int) + np.array([((i*13) % 7) - 3 for i in range(n)]).reshape(4, 4, 3), 0, 255).astype(np.uint8)
print('cv2', cv2.__version__, 'mixed', repr(cv2.PSNR(a, b)), 'identical', repr(cv2.PSNR(a, a)))
```

## Verified
Run on 2026-12-04 in the scratch dir (not the repo), Node v22.23.5, vitest 5.1.2 installed from npm (`npm i -D --save-exact vitest @playwright/test`).

Command: `npx vitest run ex1 --reporter=verbose`
```text

 RUN  v5.1.2 /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/qa-test-engineer

 ✓ ex1/psnr.test.ts > psnrRGBA (cv2.PSNR convention: all channels, MAX 255) > identical images give Infinity 1ms
 ✓ ex1/psnr.test.ts > psnrRGBA (cv2.PSNR convention: all channels, MAX 255) > constant offset d=1 on every channel gives 10*log10(255^2/d^2) 0ms
 ✓ ex1/psnr.test.ts > psnrRGBA (cv2.PSNR convention: all channels, MAX 255) > constant offset d=5 on every channel gives 10*log10(255^2/d^2) 0ms
 ✓ ex1/psnr.test.ts > psnrRGBA (cv2.PSNR convention: all channels, MAX 255) > constant offset d=16 on every channel gives 10*log10(255^2/d^2) 0ms
 ✓ ex1/psnr.test.ts > psnrRGBA (cv2.PSNR convention: all channels, MAX 255) > constant offset d=255 on every channel gives 10*log10(255^2/d^2) 0ms
 ✓ ex1/psnr.test.ts > psnrRGBA (cv2.PSNR convention: all channels, MAX 255) > d=5 offset matches the hand-computed value 34.1514 dB 0ms
 ✓ ex1/psnr.test.ts > psnrRGBA (cv2.PSNR convention: all channels, MAX 255) > matches OpenCV 4.10 cv2.PSNR on a mixed pattern within the lab 0.02 dB tolerance 0ms
 ✓ ex1/psnr.test.ts > psnrRGBA (cv2.PSNR convention: all channels, MAX 255) > alpha channel is ignored 0ms
 ✓ ex1/psnr.test.ts > psnrRGBA (cv2.PSNR convention: all channels, MAX 255) > rejects size mismatch and non-RGBA input 1ms

 Test Files  1 passed (1)
      Tests  9 passed (9)
   Start at  22:00:44
   Duration  251ms (import 46%, transform 30%, tests 12%, worker 12%, environment 1%)

exit=0
```

Command: `../venv/bin/python -I -c '<script above>'`
```text
cv2 4.10.0 mixed 42.31870508513068 identical 361.20199909921956
```

Mutation check (MAX changed to 256 in a temporary copy, run with `npx vitest run mut`, excerpt): 6 tests failed, including "constant offset d=5 ..." and "matches OpenCV 4.10 cv2.PSNR ... within the lab 0.02 dB tolerance". The temporary copy was deleted afterwards.
