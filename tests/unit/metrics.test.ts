// metrics.test.ts: PSNR (cv2.PSNR convention) and SSIM (skimage Wang et al.) parity.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { makeImage, type RGBAImage } from '../../src/lib/image';
import { formatPsnr, formatSsim, mseRGB, psnr, ssim } from '../../src/lib/metrics';

interface Case { name?: string; width: number; height: number; truth: string; test: string; psnr_cv2: number; mse: number; ssim_skimage?: number }
const golden: { cases: Case[]; tiny2x2: Case; identical: { psnr_cv2: number; ssim_skimage: number } } =
  JSON.parse(readFileSync(new URL('../fixtures/golden/metrics.json', import.meta.url), 'utf8'));
const img = (w: number, h: number, b64: string): RGBAImage =>
  makeImage(w, h, new Uint8ClampedArray(Buffer.from(b64, 'base64')));

describe('PSNR: lab convention (R,G,B, MAX 255, no Y, no crop)', () => {
  it('2x2 golden: one R value off by 10 -> MSE 8.333333, PSNR 38.9226 dB', () => {
    const t = golden.tiny2x2;
    const r = psnr(img(2, 2, t.truth), img(2, 2, t.test));
    expect(r.mse).toBeCloseTo(8.333333, 6);
    expect(Math.abs(r.psnr - 38.9226)).toBeLessThanOrEqual(0.0001);
    expect(Math.abs(r.psnr - t.psnr_cv2)).toBeLessThan(1e-9);
    expect(formatPsnr(r)).toBe('38.92 dB');
  });

  it('identical images -> mse 0, psnr 361.20 (cv2 value), UI text "identical (no error)"', () => {
    const a = img(golden.cases[0]!.width, golden.cases[0]!.height, golden.cases[0]!.truth);
    const r = psnr(a, makeImage(a.width, a.height, a.data.slice()));
    expect(r.mse).toBe(0);
    expect(Math.abs(r.psnr - 361.20)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(r.psnr - golden.identical.psnr_cv2)).toBeLessThan(1e-9);
    expect(formatPsnr(r)).toBe('identical (no error)');
    expect(ssim(a, a)).toBe(1);
  });

  it('alpha is ignored', () => {
    const a = makeImage(2, 1, new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 255]));
    const b = makeImage(2, 1, new Uint8ClampedArray([1, 2, 3, 0, 4, 5, 6, 17]));
    expect(mseRGB(a, b)).toBe(0);
  });

  it('size mismatch throws', () => {
    expect(() => psnr(makeImage(2, 2), makeImage(2, 3))).toThrow(/size mismatch/);
    expect(() => ssim(makeImage(20, 20), makeImage(21, 20))).toThrow(/size mismatch/);
  });

  it('SSIM needs at least 11x11 (skimage win_size rule)', () => {
    expect(() => ssim(makeImage(10, 30), makeImage(10, 30))).toThrow(/at least 11x11/);
    expect(ssim(makeImage(11, 11), makeImage(11, 11))).toBe(1);
  });
});

describe('parity with cv2.PSNR (0.02 dB) and skimage SSIM (0.001) on 3 committed crops', () => {
  for (const c of golden.cases) {
    it(c.name ?? 'case', () => {
      const t = img(c.width, c.height, c.truth), r = img(c.width, c.height, c.test);
      const p = psnr(t, r);
      expect(Math.abs(p.psnr - c.psnr_cv2)).toBeLessThan(0.02);
      expect(Math.abs(p.mse - c.mse)).toBeLessThan(1e-9);
      expect(Math.abs(ssim(t, r) - c.ssim_skimage!)).toBeLessThan(0.001);
      // Measured parity is far tighter than the lab tolerance; guard against silent drift.
      expect(Math.abs(p.psnr - c.psnr_cv2)).toBeLessThan(1e-6);
      expect(Math.abs(ssim(t, r) - c.ssim_skimage!)).toBeLessThan(1e-6);
    });
  }
});

describe('formatting', () => {
  it('formatPsnr uses 2 decimals and dB', () => expect(formatPsnr({ psnr: 31.4159, mse: 47 })).toBe('31.42 dB'));
  it('formatSsim uses 4 decimals', () => expect(formatSsim(0.765840288)).toBe('0.7658'));
});

// P4 (docs/perf.md "Test mode"): ssim() now filters only the interior the cropped mean reads.
// This is a verbatim copy of the previous full-plane implementation (scipy 'reflect' borders on the whole
// plane, then crop), kept as the reference: the fast version must agree within 1e-12.
function ssimReference(truth: RGBAImage, test: RGBAImage, R = 255): number {
  const sigma = 1.5, truncate = 3.5;
  const r = Math.trunc(truncate * sigma + 0.5);
  const k = new Float64Array(2 * r + 1);
  let ks = 0;
  for (let i = -r; i <= r; i++) { const v = Math.exp((-0.5 * (i * i)) / (sigma * sigma)); k[i + r] = v; ks += v; }
  for (let i = 0; i < k.length; i++) k[i] = k[i]! / ks;
  const reflect = (i: number, n: number): number => {
    const period = 2 * n; const j = ((i % period) + period) % period; return j < n ? j : period - 1 - j;
  };
  const blur = (src: Float64Array, w: number, h: number): Float64Array => {
    const tmp = new Float64Array(w * h), out = new Float64Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0; for (let j = -r; j <= r; j++) s += k[j + r]! * src[y * w + reflect(x + j, w)]!; tmp[y * w + x] = s;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0; for (let j = -r; j <= r; j++) s += k[j + r]! * tmp[reflect(y + j, h) * w + x]!; out[y * w + x] = s;
    }
    return out;
  };
  const { width: w, height: h } = truth;
  const C1 = (0.01 * R) ** 2, C2 = (0.03 * R) ** 2, n = w * h;
  let total = 0;
  for (let c = 0; c < 3; c++) {
    const x = new Float64Array(n), y = new Float64Array(n), xx = new Float64Array(n), yy = new Float64Array(n), xy = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = truth.data[i * 4 + c]!, b = test.data[i * 4 + c]!;
      x[i] = a; y[i] = b; xx[i] = a * a; yy[i] = b * b; xy[i] = a * b;
    }
    const ux = blur(x, w, h), uy = blur(y, w, h), uxx = blur(xx, w, h), uyy = blur(yy, w, h), uxy = blur(xy, w, h);
    let sum = 0, count = 0;
    for (let row = r; row < h - r; row++) for (let col = r; col < w - r; col++) {
      const i = row * w + col, mx = ux[i]!, my = uy[i]!;
      const vx = uxx[i]! - mx * mx, vy = uyy[i]! - my * my, vxy = uxy[i]! - mx * my;
      sum += ((2 * mx * my + C1) * (2 * vxy + C2)) / ((mx * mx + my * my + C1) * (vx + vy + C2));
      count++;
    }
    total += sum / count;
  }
  return total / 3;
}

describe('fast SSIM equals the previous full-plane implementation (<= 1e-12)', () => {
  // Deterministic LCG so the cases are reproducible without fixtures.
  const pair = (w: number, h: number, seed: number): [RGBAImage, RGBAImage] => {
    let s = seed >>> 0;
    const rnd = (): number => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    const a = new Uint8ClampedArray(w * h * 4), b = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < a.length; i++) {
      a[i] = (i * 7 + Math.floor(rnd() * 60)) % 256;
      b[i] = a[i]! + Math.floor(rnd() * 40 - 20); // Uint8ClampedArray clamps to 0..255
    }
    return [makeImage(w, h, a), makeImage(w, h, b)];
  };

  for (const [w, h] of [[11, 11], [12, 30], [30, 12], [64, 42], [128, 84], [97, 61]] as const) {
    it(`${w}x${h} random pair`, () => {
      const [a, b] = pair(w, h, w * 131 + h);
      expect(Math.abs(ssim(a, b) - ssimReference(a, b))).toBeLessThanOrEqual(1e-12);
      expect(ssim(a, a)).toBe(ssimReference(a, a));
    });
  }

  for (const c of golden.cases) {
    it(`golden ${c.name ?? 'case'}`, () => {
      const t = img(c.width, c.height, c.truth), r = img(c.width, c.height, c.test);
      expect(Math.abs(ssim(t, r) - ssimReference(t, r))).toBeLessThanOrEqual(1e-12);
    });
  }
});
