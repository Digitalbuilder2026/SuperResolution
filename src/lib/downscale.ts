// Fit an image to a model's maxInputEdge before it is sent to the worker (security B6, cv-ml review).
import type { RGBAImage } from './image';

/** Size with the longest side <= maxEdge, same aspect ratio, each side at least 1 px. Unchanged if it already fits. */
export function fitSize(width: number, height: number, maxEdge: number): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const k = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

/** Browser-only: high-quality canvas downscale. Returns the same object when no resize is needed. */
export function downscaleToEdge(img: RGBAImage, maxEdge: number): RGBAImage {
  const target = fitSize(img.width, img.height, maxEdge);
  if (target.width === img.width && target.height === img.height) return img;
  const src = document.createElement('canvas');
  src.width = img.width;
  src.height = img.height;
  const sctx = src.getContext('2d');
  const dst = document.createElement('canvas');
  dst.width = target.width;
  dst.height = target.height;
  const dctx = dst.getContext('2d', { willReadFrequently: true });
  if (!sctx || !dctx) throw new Error('2D canvas unavailable');
  sctx.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
  dctx.imageSmoothingEnabled = true;
  dctx.imageSmoothingQuality = 'high';
  dctx.drawImage(src, 0, 0, target.width, target.height);
  const { data } = dctx.getImageData(0, 0, target.width, target.height);
  return { width: target.width, height: target.height, data };
}
