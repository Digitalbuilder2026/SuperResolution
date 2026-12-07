// testMode.ts: the lab's degrade-then-restore evaluation for Test mode.
// The upload is treated as ground truth: centre-cropped so both sides divide by the
// scale (<= TEST_MODE_MAX_EDGE), shrunk with INTER_CUBIC, then restored by
// (a) bicubic and (b) the model. Both start from the same `small` pixels.
import { degradeThenRestore } from './bicubic';
import { makeImage, type RGBAImage } from './image';
import { psnr, ssim, type PsnrResult } from './metrics';
import type { ModelId, Scale } from '../enhance/registry';

/** Truth is centre-cropped to at most this many px per side; keeps Test mode fast. */
export const TEST_MODE_MAX_EDGE = 256;

/** Centre crop so that width and height are multiples of `scale` and at most `maxEdge`. */
export function cropToMultiple(img: RGBAImage, scale: number, maxEdge: number = TEST_MODE_MAX_EDGE): RGBAImage {
  if (!Number.isInteger(scale) || scale < 1) throw new RangeError(`scale must be a positive integer, got ${scale}`);
  const cap = Math.floor(maxEdge / scale) * scale;
  const w = Math.min(Math.floor(img.width / scale) * scale, cap);
  const h = Math.min(Math.floor(img.height / scale) * scale, cap);
  if (w < scale || h < scale) {
    throw new RangeError(`image ${img.width}x${img.height} is too small for scale ${scale} (max edge ${maxEdge})`);
  }
  if (w === img.width && h === img.height) return img;
  const x0 = Math.floor((img.width - w) / 2);
  const y0 = Math.floor((img.height - h) / 2);
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const start = ((y0 + y) * img.width + x0) * 4;
    out.set(img.data.subarray(start, start + w * 4), y * w * 4);
  }
  return makeImage(w, h, out);
}

export interface TestCase {
  truth: RGBAImage;
  small: RGBAImage;
  bicubic: RGBAImage;
  scale: Scale;
}

export function prepareTestCase(upload: RGBAImage, scale: Scale): TestCase {
  const truth = cropToMultiple(upload, scale);
  const { small, restored } = degradeThenRestore(truth, scale);
  return { truth, small, bicubic: restored, scale };
}

export interface TestRow {
  method: 'bicubic' | ModelId;
  label: string;
  psnr: PsnrResult;
  ssim: number;
  enhanceMs: number | null;
}

/** SSIM needs >= 11 px per side; tiny crops get NaN rather than throwing. */
function safeSsim(a: RGBAImage, b: RGBAImage): number {
  return a.width >= 11 && a.height >= 11 ? ssim(a, b) : Number.NaN;
}

/** Bicubic row first, always present; then the model row. */
export function scoreTestCase(
  tc: TestCase,
  model: { id: ModelId; label: string; image: RGBAImage; enhanceMs: number },
): TestRow[] {
  if (model.image.width !== tc.truth.width || model.image.height !== tc.truth.height) {
    throw new RangeError(
      `model output ${model.image.width}x${model.image.height} does not match truth ${tc.truth.width}x${tc.truth.height}`,
    );
  }
  return [
    { method: 'bicubic', label: 'Bicubic', psnr: psnr(tc.truth, tc.bicubic), ssim: safeSsim(tc.truth, tc.bicubic), enhanceMs: null },
    { method: model.id, label: model.label, psnr: psnr(tc.truth, model.image), ssim: safeSsim(tc.truth, model.image), enhanceMs: model.enhanceMs },
  ];
}

function csvField(s: string): string {
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * CSV with the cv2 numeric PSNR (361.20 for identical images, decision 2026-12-04),
 * not the UI text. Convention stated in the header names.
 */
export function rowsToCsv(rows: TestRow[]): string {
  const header = 'method,label,psnr_db_cv2_rgb,mse_rgb,ssim_skimage_gauss,enhance_ms';
  const lines = rows.map((r) => [
    csvField(r.method),
    csvField(r.label),
    r.psnr.psnr.toFixed(2),
    r.psnr.mse.toFixed(6),
    Number.isNaN(r.ssim) ? '' : r.ssim.toFixed(4),
    r.enhanceMs === null ? '' : Math.round(r.enhanceMs).toString(),
  ].join(','));
  return [header, ...lines].join('\n') + '\n';
}
