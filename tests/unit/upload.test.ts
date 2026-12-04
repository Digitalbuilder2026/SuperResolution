import { describe, expect, it } from 'vitest';
import {
  HONESTY_MIN_EDGE,
  LIMITS,
  checkBytes,
  checkPixels,
  decodeUpload,
  needsHonestyWarning,
  sniffImageType,
  validateFile,
} from '../../src/lib/upload';

const bytes = (...xs: number[]) => new Uint8Array(xs);
const text = (s: string) => new TextEncoder().encode(s);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13);
const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 16);
const WEBP = new Uint8Array([...text('RIFF'), 0x24, 0, 0, 0, ...text('WEBPVP8 ')]);
const GIF = text('GIF89a\x01\x00');

describe('sniffImageType', () => {
  it('recognises the four allowed formats from magic bytes', () => {
    expect(sniffImageType(PNG)).toBe('image/png');
    expect(sniffImageType(JPEG)).toBe('image/jpeg');
    expect(sniffImageType(WEBP)).toBe('image/webp');
    expect(sniffImageType(GIF)).toBe('image/gif');
    expect(sniffImageType(text('GIF87a'))).toBe('image/gif');
  });
  it('rejects lookalikes and truncated heads', () => {
    expect(sniffImageType(text('RIFF\0\0\0\0WAVEfmt '))).toBeNull();
    expect(sniffImageType(bytes(0x89, 0x50))).toBeNull();
    expect(sniffImageType(new Uint8Array())).toBeNull();
  });
});

describe('checkBytes', () => {
  it('rejects SVG even when renamed .png with a lying MIME', () => {
    expect(checkBytes(100, text('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'image/png')).toEqual({ ok: false, reason: 'svg' });
    expect(checkBytes(100, text('\uFEFF <?xml version="1.0"?>\n<svg/>'), '')).toEqual({ ok: false, reason: 'svg' });
    expect(checkBytes(100, PNG, 'image/svg+xml')).toEqual({ ok: false, reason: 'svg' });
  });
  it('ignores the MIME label in favour of content', () => {
    expect(checkBytes(100, JPEG, 'image/png')).toEqual({ ok: true, type: 'image/jpeg' });
    expect(checkBytes(100, text('%PDF-1.7'), 'image/png')).toEqual({ ok: false, reason: 'unsupported-type' });
  });
  it('enforces the 20 MB boundary and empty files', () => {
    expect(LIMITS.maxBytes).toBe(20 * 1024 * 1024);
    expect(checkBytes(0, PNG, 'image/png')).toEqual({ ok: false, reason: 'empty' });
    expect(checkBytes(LIMITS.maxBytes, PNG, 'image/png').ok).toBe(true);
    expect(checkBytes(LIMITS.maxBytes + 1, PNG, 'image/png')).toEqual({ ok: false, reason: 'too-large' });
  });
});

describe('checkPixels', () => {
  it('enforces the 25 MP boundary', () => {
    expect(checkPixels(5000, 5000)).toBe(true);
    expect(checkPixels(5000, 5001)).toBe(false);
    expect(checkPixels(0, 10)).toBe(false);
    expect(checkPixels(NaN, 10)).toBe(false);
    expect(checkPixels(1.5, 10)).toBe(false);
  });
});

describe('validateFile', () => {
  it('reads only the first 512 bytes', async () => {
    const big = new Blob([PNG, new Uint8Array(4096)], { type: 'image/png' });
    let sliceEnd = -1;
    const realSlice = big.slice.bind(big);
    big.slice = (start?: number, end?: number, type?: string) => {
      sliceEnd = end ?? -1;
      return realSlice(start, end, type);
    };
    expect(await validateFile(big)).toEqual({ ok: true, type: 'image/png' });
    expect(sliceEnd).toBe(512);
    expect(LIMITS.headBytes).toBe(512);
  });
  it('rejects SVG blobs and empty blobs', async () => {
    expect(await validateFile(new Blob(['<svg/>'], { type: 'image/svg+xml' }))).toEqual({ ok: false, reason: 'svg' });
    expect(await validateFile(new Blob([], { type: 'image/png' }))).toEqual({ ok: false, reason: 'empty' });
  });
});

describe('decodeUpload (rejection paths, no DOM needed)', () => {
  it('rejects before decoding when the bytes are not an image', async () => {
    const evil = new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], 'evil.png', { type: 'image/png' });
    expect(await decodeUpload(evil)).toEqual({ ok: false, reason: 'svg' });
    expect(await decodeUpload(new File([], 'zero.png', { type: 'image/png' }))).toEqual({ ok: false, reason: 'empty' });
  });
});

describe('needsHonestyWarning', () => {
  it('warns when the longest side is under 64 px', () => {
    expect(HONESTY_MIN_EDGE).toBe(64);
    expect(needsHonestyWarning({ width: 63, height: 10 })).toBe(true);
    expect(needsHonestyWarning({ width: 10, height: 63 })).toBe(true);
  });
  it('does not warn at 64 px or more', () => {
    expect(needsHonestyWarning({ width: 64, height: 10 })).toBe(false);
    expect(needsHonestyWarning({ width: 64, height: 64 })).toBe(false);
  });
});
