// upload-validation.ts — pure, DOM-free upload checks (strict TS, erasable syntax only).
export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

export const LIMITS = {
  maxBytes: 20 * 1024 * 1024, // 20 MB
  maxPixels: 25_000_000,      // 25 MP decompression-bomb guard
} as const;

export type RejectReason = 'empty' | 'too-large' | 'svg' | 'unsupported-type' | 'too-many-pixels';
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
export function looksLikeSvg(head: Uint8Array, declaredType: string): boolean {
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
  return Number.isInteger(width) && Number.isInteger(height) &&
    width > 0 && height > 0 && width * height <= LIMITS.maxPixels;
}

/** Browser glue: reads only the head of the file, so a 2 GB file costs nothing. */
export async function validateFile(file: Blob): Promise<Verdict> {
  const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());
  return checkBytes(file.size, head, file.type);
}

export const MESSAGES: Record<RejectReason, string> = {
  empty: 'That file is empty.',
  'too-large': 'That file is larger than 20 MB.',
  svg: 'SVG images are not supported. Use PNG, JPEG, WebP or GIF.',
  'unsupported-type': 'That file is not a PNG, JPEG, WebP or GIF image.',
  'too-many-pixels': 'That image is larger than 25 megapixels.',
};
