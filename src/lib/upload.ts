// Upload checks: pure byte/size checks plus browser decode glue. Ported from
// knowledge/frontend-engineer/examples/upload-validation/.
import type { RGBAImage } from './image';

export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

export const LIMITS = {
  maxBytes: 20_971_520, // 20 MB
  maxPixels: 25_000_000, // 25 MP decompression-bomb guard
  headBytes: 512,
  /** Read this much of a JPEG: its SOFn size marker can sit behind EXIF/ICC segments (security SEC-5). */
  jpegHeadBytes: 65_536,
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

/**
 * Pixel size from the first bytes (security P1-3, SEC-5): PNG IHDR, GIF screen descriptor, WebP VP8/VP8L/VP8X,
 * and JPEG SOFn (walks the marker segments, so pass up to `LIMITS.jpegHeadBytes`).
 * Returns null when the head is too short or not understood.
 */
export function readHeaderSize(head: Uint8Array, type: ImageMime): { width: number; height: number } | null {
  const at = (i: number): number | null => (i < head.length ? (head[i] as number) : null);
  const u16 = (i: number): number | null => {
    const a = at(i), b = at(i + 1);
    return a === null || b === null ? null : a | (b << 8);
  };
  const u24 = (i: number): number | null => {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    return a === null || b === null || c === null ? null : a | (b << 8) | (c << 16);
  };
  const be32 = (i: number): number | null => {
    const a = at(i), b = at(i + 1), c = at(i + 2), d = at(i + 3);
    return a === null || b === null || c === null || d === null ? null : ((a << 24) | (b << 16) | (c << 8) | d) >>> 0;
  };
  if (type === 'image/jpeg') return readJpegSize(head);
  if (type === 'image/png') {
    const w = be32(16), h = be32(20);
    return w === null || h === null ? null : { width: w, height: h };
  }
  if (type === 'image/gif') {
    const w = u16(6), h = u16(8);
    return w === null || h === null ? null : { width: w, height: h };
  }
  if (type === 'image/webp') {
    const kind = String.fromCharCode(at(12) ?? 0, at(13) ?? 0, at(14) ?? 0, at(15) ?? 0);
    if (kind === 'VP8X') {
      const w = u24(24), h = u24(27);
      return w === null || h === null ? null : { width: w + 1, height: h + 1 };
    }
    if (kind === 'VP8L' && at(20) === 0x2f) {
      const b1 = at(21), b2 = at(22), b3 = at(23), b4 = at(24);
      if (b1 === null || b2 === null || b3 === null || b4 === null) return null;
      return { width: (b1 | ((b2 & 0x3f) << 8)) + 1, height: ((b2 >> 6) | (b3 << 2) | ((b4 & 0x0f) << 10)) + 1 };
    }
    if (kind === 'VP8 ' && at(23) === 0x9d && at(24) === 0x01 && at(25) === 0x2a) {
      const w = u16(26), h = u16(28);
      return w === null || h === null ? null : { width: w & 0x3fff, height: h & 0x3fff };
    }
  }
  return null;
}

/** Walks JPEG marker segments up to the first SOFn (baseline, extended, progressive, lossless...) and returns its size. */
export function readJpegSize(head: Uint8Array): { width: number; height: number } | null {
  const at = (i: number): number => head[i] ?? -1;
  let i = 2; // after SOI
  while (i + 3 < head.length) {
    if (at(i) !== 0xff) return null; // not at a marker: damaged, let the decoder judge
    const marker = at(i + 1);
    if (marker === 0xff) { i++; continue; } // fill byte
    if (marker === 0xd9 || marker === 0xda) return null; // EOI or SOS reached before any SOFn
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8) || marker === 0x00) { i += 2; continue; } // no length field
    const len = (at(i + 2) << 8) | at(i + 3);
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      if (i + 8 >= head.length) return null;
      return { height: (at(i + 5) << 8) | at(i + 6), width: (at(i + 7) << 8) | at(i + 8) };
    }
    if (len < 2) return null;
    i += 2 + len;
  }
  return null;
}

/** Step 1, before decoding: size + magic bytes + header pixel count. `head` should be the first 512 bytes (64 KB for a JPEG; see validateFile). */
export function checkBytes(size: number, head: Uint8Array, declaredType: string): Verdict {
  if (size === 0) return { ok: false, reason: 'empty' };
  if (size > LIMITS.maxBytes) return { ok: false, reason: 'too-large' };
  if (looksLikeSvg(head.subarray(0, LIMITS.headBytes), declaredType)) return { ok: false, reason: 'svg' };
  const type = sniffImageType(head);
  if (!type) return { ok: false, reason: 'unsupported-type' };
  const dims = readHeaderSize(head, type);
  // A header that claims > 25 MP is rejected before createImageBitmap allocates anything.
  if (dims && dims.width * dims.height > LIMITS.maxPixels) return { ok: false, reason: 'too-many-pixels' };
  return { ok: true, type };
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
  let head = new Uint8Array(await file.slice(0, LIMITS.headBytes).arrayBuffer());
  // JPEG only: its SOFn size marker can sit behind EXIF/ICC segments, so read up to 64 KB (SEC-5).
  if (sniffImageType(head) === 'image/jpeg' && file.size > head.length) {
    head = new Uint8Array(await file.slice(0, LIMITS.jpegHeadBytes).arrayBuffer());
  }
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
