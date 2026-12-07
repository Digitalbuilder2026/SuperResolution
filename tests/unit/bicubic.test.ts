// bicubic.test.ts: resizeBicubic vs cv2.resize(INTER_CUBIC), OpenCV 4.10.0 golden.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { degradeThenRestore, resizeBicubic, upscaleBicubic } from '../../src/lib/bicubic';
import { makeImage, type RGBAImage } from '../../src/lib/image';
import { psnr } from '../../src/lib/metrics';

interface Golden {
  width: number; height: number; truth: string;
  degrade: { scale: number; small: string; restored: string; psnr_cv2_restored: number }[];
  odd: { width: number; height: number; src: string; outW: number; outH: number; out: string };
}
const golden: Golden = JSON.parse(readFileSync(new URL('../fixtures/golden/bicubic.json', import.meta.url), 'utf8'));
const img = (w: number, h: number, b64: string): RGBAImage =>
  makeImage(w, h, new Uint8ClampedArray(Buffer.from(b64, 'base64')));

function maxAbsDiff(a: RGBAImage, b: RGBAImage): number {
  expect(a.data.length).toBe(b.data.length);
  let m = 0;
  for (let i = 0; i < a.data.length; i++) m = Math.max(m, Math.abs((a.data[i] ?? 0) - (b.data[i] ?? 0)));
  return m;
}

const truth = img(golden.width, golden.height, golden.truth);

describe('resizeBicubic matches cv2 INTER_CUBIC (max |diff| <= 1, all 4 channels)', () => {
  for (const g of golden.degrade) {
    it(`x${g.scale} degrade then restore`, () => {
      const { small, restored } = degradeThenRestore(truth, g.scale);
      expect(maxAbsDiff(small, img(golden.width / g.scale, golden.height / g.scale, g.small))).toBeLessThanOrEqual(1);
      expect(maxAbsDiff(restored, img(golden.width, golden.height, g.restored))).toBeLessThanOrEqual(1);
      expect(Math.abs(psnr(truth, restored).psnr - g.psnr_cv2_restored)).toBeLessThan(0.02);
    });
  }
  it('non-integer ratio, non-square (37x23 -> 50x31)', () => {
    const o = golden.odd;
    const out = resizeBicubic(img(o.width, o.height, o.src), o.outW, o.outH);
    expect(maxAbsDiff(out, img(o.outW, o.outH, o.out))).toBeLessThanOrEqual(1);
  });
});

describe('bicubic helpers', () => {
  it('upscaleBicubic multiplies both sides', () => {
    const out = upscaleBicubic(makeImage(5, 3), 3);
    expect([out.width, out.height]).toEqual([15, 9]);
  });
  it('a flat image stays flat', () => {
    const flat = makeImage(4, 4, new Uint8ClampedArray(64).fill(77));
    expect(upscaleBicubic(flat, 4).data.every((v) => v === 77)).toBe(true);
  });
  it('degradeThenRestore throws when the size does not divide by the scale', () => {
    expect(() => degradeThenRestore(makeImage(10, 9), 2)).toThrow(/divide/);
    expect(() => degradeThenRestore(makeImage(10, 10), 3)).toThrow(/divide/);
  });
  it('rejects bad output sizes and scales', () => {
    expect(() => resizeBicubic(makeImage(4, 4), 0, 4)).toThrow();
    expect(() => upscaleBicubic(makeImage(4, 4), 1.5)).toThrow();
  });
});
