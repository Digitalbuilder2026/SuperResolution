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
