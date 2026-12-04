// Upload checks: pure byte/size checks plus browser decode glue. Ported from
// knowledge/frontend-engineer/examples/upload-validation/.
import type { RGBAImage } from './image';

export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

export const LIMITS = {
  maxBytes: 20_971_520, // 20 MB
  maxPixels: 25_000_000, // 25 MP decompression-bomb guard
  headBytes: 512,
} as const;

export type RejectReason =
  | 'empty'
  | 'too-large'
  | 'svg'
  | 'unsupported-type'
  | 'too-many-pixels'
  | 'decode-failed';
export type Verdict = { ok: true; type: ImageMime } | { ok: false; reason: RejectReason };

/** Identify an image from its first bytes. Never trust file.type or the extension. */
export function sniffImageType(head: Uint8Array): ImageMime | null {
  const at = (i: number): number => head[i] ?? -1;
  const ascii = (from: number, text: string): boolean =>
    [...text].every((ch, i) => at(from + i) === ch.charCodeAt(0));

  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => at(i) === b)) return 'image/png';
  if (at(0) === 0xff && at(1) === 0xd8 && at(2) === 0xff) return 'image/jpeg';
  if (ascii(0, 'RIFF') && ascii(8, 'WEBP')) return 'image/webp';
  if (ascii(0, 'GIF87a') || ascii(0, 'GIF89a')) return 'image/gif';
  return null;
}

/** SVG is text and can carry script: detect it explicitly so the message is clear. */
function looksLikeSvg(head: Uint8Array, declaredType: string): boolean {
  if (declaredType === 'image/svg+xml') return true;
  const text = new TextDecoder().decode(head).replace(/^﻿/, '').trimStart().toLowerCase();
  return text.startsWith('<svg') || (text.startsWith('<?xml') && text.includes('<svg'));
}

/** Step 1, before decoding: size + magic bytes. `head` should be the first 512 bytes. */
export function checkBytes(size: number, head: Uint8Array, declaredType: string): Verdict {
  if (size === 0) return { ok: false, reason: 'empty' };
  if (size > LIMITS.maxBytes) return { ok: false, reason: 'too-large' };
  if (looksLikeSvg(head, declaredType)) return { ok: false, reason: 'svg' };
  const type = sniffImageType(head);
  return type ? { ok: true, type } : { ok: false, reason: 'unsupported-type' };
}

/** Step 2, after createImageBitmap but before any canvas/tensor work. */
export function checkPixels(width: number, height: number): boolean {
  return (
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width > 0 &&
    height > 0 &&
    width * height <= LIMITS.maxPixels
  );
}

/** Reads only the head of the file, so a huge file costs nothing. */
export async function validateFile(file: Blob): Promise<Verdict> {
  const head = new Uint8Array(await file.slice(0, LIMITS.headBytes).arrayBuffer());
  return checkBytes(file.size, head, file.type);
}

export type DecodeResult = { ok: true; image: RGBAImage; name: string } | { ok: false; reason: RejectReason };

/** validate -> createImageBitmap (EXIF applied) -> pixel cap -> RGBA pixels. GIF: first frame. */
export async function decodeUpload(file: File): Promise<DecodeResult> {
  const verdict = await validateFile(file);
  if (!verdict.ok) return verdict;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return { ok: false, reason: 'decode-failed' };
  }
  try {
    if (!checkPixels(bitmap.width, bitmap.height)) return { ok: false, reason: 'too-many-pixels' };
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { ok: false, reason: 'decode-failed' };
    ctx.drawImage(bitmap, 0, 0);
    const { data } = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
    return { ok: true, image: { width: bitmap.width, height: bitmap.height, data }, name: file.name };
  } catch {
    return { ok: false, reason: 'decode-failed' };
  } finally {
    bitmap.close();
  }
}

/** Honesty rule (user decision 2026-12-04): warn when the longest side is under 64 px. */
export const HONESTY_MIN_EDGE = 64;

export function needsHonestyWarning(img: { width: number; height: number }): boolean {
  return Math.max(img.width, img.height) < HONESTY_MIN_EDGE;
}
