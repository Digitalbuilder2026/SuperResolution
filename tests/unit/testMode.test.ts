// testMode.test.ts: crop, degrade-then-restore test case, scoring rows and CSV.
import { describe, expect, it } from 'vitest';
import { makeImage, type RGBAImage } from '../../src/lib/image';
import { psnr } from '../../src/lib/metrics';
import { cropToMultiple, prepareTestCase, rowsToCsv, scoreTestCase, TEST_MODE_MAX_EDGE } from '../../src/lib/testMode';

function textured(w: number, h: number): RGBAImage {
  const d = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    d[i] = (x * 13 + y * 7) % 256; d[i + 1] = (x * x + y) % 256; d[i + 2] = (y * 29) % 256; d[i + 3] = 255;
  }
  return makeImage(w, h, d);
}

describe('cropToMultiple', () => {
  it.each([[2], [3], [4]] as const)('x%i: sides divide by the scale and are <= 256', (s) => {
    for (const [w, h] of [[1000, 700], [101, 37], [257, 256], [12, 300]]) {
      const c = cropToMultiple(textured(w!, h!), s);
      expect(c.width % s).toBe(0);
      expect(c.height % s).toBe(0);
      expect(Math.max(c.width, c.height)).toBeLessThanOrEqual(TEST_MODE_MAX_EDGE);
      expect(c.data.length).toBe(c.width * c.height * 4);
    }
  });
  it('is a centre crop', () => {
    const src = textured(7, 5);
    const c = cropToMultiple(src, 2); // 6x4 at offset (0, 0)? floor((7-6)/2)=0, floor((5-4)/2)=0
    expect([c.width, c.height]).toEqual([6, 4]);
    const src2 = textured(10, 10);
    const c2 = cropToMultiple(src2, 4); // 8x8 at offset (1, 1)
    expect(Array.from(c2.data.subarray(0, 4))).toEqual(Array.from(src2.data.subarray((1 * 10 + 1) * 4, (1 * 10 + 1) * 4 + 4)));
  });
  it('returns the input unchanged when it already fits', () => {
    const src = textured(24, 12);
    expect(cropToMultiple(src, 4)).toBe(src);
  });
  it('throws when the image is smaller than the scale', () => {
    expect(() => cropToMultiple(textured(3, 10), 4)).toThrow(/too small/);
  });
});

describe('prepareTestCase / scoreTestCase', () => {
  const tc = prepareTestCase(textured(130, 90), 2);
  it('truth, small and bicubic have consistent sizes', () => {
    expect([tc.truth.width, tc.truth.height]).toEqual([130, 90]);
    expect([tc.small.width, tc.small.height]).toEqual([65, 45]);
    expect([tc.bicubic.width, tc.bicubic.height]).toEqual([130, 90]);
  });
  it('bicubic row first, always; model row second', () => {
    const rows = scoreTestCase(tc, { id: 'esrgan-slim-x2', label: 'Fast (ESRGAN slim)', image: tc.bicubic, enhanceMs: 840.4 });
    expect(rows.map((r) => r.method)).toEqual(['bicubic', 'esrgan-slim-x2']);
    expect(rows[0]!.enhanceMs).toBeNull();
    expect(rows[0]!.psnr).toEqual(psnr(tc.truth, tc.bicubic));
    expect(rows[1]!.psnr.psnr).toBeCloseTo(rows[0]!.psnr.psnr, 12);
  });
  it('identical model output: mse 0 and CSV keeps 361.20', () => {
    const rows = scoreTestCase(tc, { id: 'esrgan-medium-x2', label: 'Balanced, "quoted"', image: tc.truth, enhanceMs: 1234 });
    expect(rows[1]!.psnr.mse).toBe(0);
    expect(rows[1]!.ssim).toBe(1);
    const csv = rowsToCsv(rows);
    const lines = csv.trim().split('\n');
    expect(lines[0]).toBe('method,label,psnr_db_cv2_rgb,mse_rgb,ssim_skimage_gauss,enhance_ms');
    expect(lines[1]!.startsWith('bicubic,Bicubic,')).toBe(true);
    expect(lines[2]).toBe('esrgan-medium-x2,"Balanced, ""quoted""",361.20,0.000000,1.0000,1234');
  });
  it('model output of the wrong size throws', () => {
    expect(() => scoreTestCase(tc, { id: 'esrgan-slim-x2', label: 'x', image: tc.small, enhanceMs: 1 })).toThrow(/does not match/);
  });
});
