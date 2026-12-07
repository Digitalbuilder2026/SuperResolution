// Encode a canvas and download it as <stem>_enhanced_<scale>x.<ext>.
// Ported from knowledge/frontend-engineer/examples/export-download/.
import type { RGBAImage } from './image';

export type ExportFormat = 'png' | 'jpeg' | 'webp';

const MIME: Record<ExportFormat, string> = { png: 'image/png', jpeg: 'image/jpeg', webp: 'image/webp' };
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

// Control chars, bidi controls (U+202A-202E, U+2066-2069), zero-width/BOM, and characters unsafe in file names.
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b-\u200f\u2028\u2029\u202a-\u202e\u2060-\u2069\ufeff<>:"|?*]/g;
const MAX_STEM = 100;

/**
 * "holiday.photo.JPG" -> "holiday.photo". Security C2: keeps only the last path segment, removes control and
 * bidi characters and `<>:"/\|?*`, trims dots and spaces, caps at 100 characters (by code point, so an emoji is never split), never empty.
 */
export function fileStem(originalName: string): string {
  const base = (originalName.split(/[\\/]/).pop() ?? '').replace(UNSAFE, '');
  const dot = base.lastIndexOf('.');
  const stem = (dot > 0 ? base.slice(0, dot) : base).replace(/^[.\s]+|[.\s]+$/g, '');
  return [...stem].slice(0, MAX_STEM).join('').replace(/[.\s]+$/g, '') || 'image';
}

/** The extension comes from the MIME type actually produced (see encodeForExport). */
export function exportFileName(originalName: string, scale: number, mime: string): string {
  return `${fileStem(originalName)}_enhanced_${scale}x.${EXT[mime] ?? 'png'}`;
}

export function imageToCanvas(img: RGBAImage): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  const pixels = new Uint8ClampedArray(img.data); // own ArrayBuffer-backed copy for ImageData
  ctx.putImageData(new ImageData(pixels, img.width, img.height), 0, 0);
  return canvas;
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image encoding failed'))), type, quality);
  });
}

/** JPEG has no alpha channel: composite onto white so transparent areas don't turn black. */
function flattenOnWhite(src: HTMLCanvasElement): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width;
  out.height = src.height;
  const ctx = out.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(src, 0, 0);
  return out;
}

export interface EncodeResult {
  blob: Blob;
  fileName: string;
  fellBack: boolean;
}

/**
 * toBlob silently returns PNG when the browser cannot encode the requested type
 * (e.g. WebP on Safari), so the file name and `fellBack` use blob.type, not the request.
 * Quality is clamped to 0.5..1 and sent only for lossy formats.
 */
export async function encodeForExport(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  quality: number,
  originalName: string,
  scale: number,
): Promise<EncodeResult> {
  const wanted = MIME[format];
  const source = format === 'jpeg' ? flattenOnWhite(canvas) : canvas;
  const q = format === 'png' ? undefined : Math.min(1, Math.max(0.5, quality));
  const blob = await toBlob(source, wanted, q);
  const actual = blob.type || 'image/png';
  return { blob, fileName: exportFileName(originalName, scale, actual), fellBack: actual !== wanted };
}

export function triggerDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000); // give the browser time to start the download
}
