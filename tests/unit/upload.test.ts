import { describe, expect, it } from 'vitest';
import {
  HONESTY_MIN_EDGE,
  LIMITS,
  checkBytes,
  checkPixels,
  decodeUpload,
  needsHonestyWarning,
  readHeaderSize,
  readJpegSize,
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

describe('readHeaderSize and the header pre-check (security P1-3)', () => {
  const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const pngHead = (w: number, h: number) =>
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, ...be32(w), ...be32(h)]);
  const gifHead = (w: number, h: number) => new Uint8Array([...text('GIF89a'), w & 255, w >> 8, h & 255, h >> 8]);
  const webpX = (w: number, h: number) => {
    const a = w - 1, b = h - 1;
    return new Uint8Array([...text('RIFF'), 0, 0, 0, 0, ...text('WEBPVP8X'), 10, 0, 0, 0, 0, 0, 0, 0, a & 255, (a >> 8) & 255, a >> 16, b & 255, (b >> 8) & 255, b >> 16]);
  };
  const webpL = (w: number, h: number) => {
    const a = w - 1, b = h - 1;
    return new Uint8Array([...text('RIFF'), 0, 0, 0, 0, ...text('WEBPVP8L'), 0, 0, 0, 0, 0x2f, a & 255, ((a >> 8) & 0x3f) | ((b & 3) << 6), (b >> 2) & 255, (b >> 10) & 15]);
  };
  const webpLossy = (w: number, h: number) =>
    new Uint8Array([...text('RIFF'), 0, 0, 0, 0, ...text('WEBPVP8 '), 0, 0, 0, 0, 0, 0, 0, 0x9d, 0x01, 0x2a, w & 255, w >> 8, h & 255, h >> 8]);

  it('reads PNG, GIF and the three WebP flavours', () => {
    expect(readHeaderSize(pngHead(640, 480), 'image/png')).toEqual({ width: 640, height: 480 });
    expect(readHeaderSize(gifHead(300, 200), 'image/gif')).toEqual({ width: 300, height: 200 });
    expect(readHeaderSize(webpX(4000, 3000), 'image/webp')).toEqual({ width: 4000, height: 3000 });
    expect(readHeaderSize(webpL(1234, 777), 'image/webp')).toEqual({ width: 1234, height: 777 });
    expect(readHeaderSize(webpLossy(320, 240), 'image/webp')).toEqual({ width: 320, height: 240 });
  });
  it('returns null for short or unparsed heads (JPEG, truncated)', () => {
    expect(readHeaderSize(PNG, 'image/png')).toBeNull();
    expect(readHeaderSize(JPEG, 'image/jpeg')).toBeNull();
  });
  // JPEG: SOI, an APP1 segment of `pad` bytes (EXIF/ICC stand-in), then SOFn with the size (security SEC-5).
  const jpegHead = (w: number, h: number, pad = 0, sof = 0xc0) =>
    new Uint8Array([0xff, 0xd8, 0xff, 0xe1, ((pad + 2) >> 8) & 255, (pad + 2) & 255, ...new Array<number>(pad).fill(0x41),
      0xff, sof, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 3]);
  it('reads the JPEG SOFn size, also behind a large EXIF segment and for progressive files', () => {
    expect(readHeaderSize(jpegHead(640, 480), 'image/jpeg')).toEqual({ width: 640, height: 480 });
    expect(readJpegSize(jpegHead(1234, 777, 40_000))).toEqual({ width: 1234, height: 777 });
    expect(readJpegSize(jpegHead(300, 200, 0, 0xc2))).toEqual({ width: 300, height: 200 });
  });
  it('rejects a JPEG header that claims 50000 x 50000 before any decode; accepts a normal one', () => {
    expect(checkBytes(1000, jpegHead(50000, 50000, 30_000), 'image/jpeg')).toEqual({ ok: false, reason: 'too-many-pixels' });
    expect(checkBytes(1000, jpegHead(5000, 5000), 'image/jpeg')).toEqual({ ok: true, type: 'image/jpeg' });
    expect(checkBytes(1000, jpegHead(1024, 768, 2000), 'image/jpeg')).toEqual({ ok: true, type: 'image/jpeg' });
  });
  it('does not crash on damaged JPEG segments (returns null, the decoder judges)', () => {
    expect(readJpegSize(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 1, 0, 0, 0]))).toBeNull(); // length < 2
    expect(readJpegSize(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 4, 0, 0]))).toBeNull(); // SOS before SOFn
    expect(readJpegSize(new Uint8Array([0xff, 0xd8, 1, 2, 3, 4, 5]))).toBeNull(); // not at a marker
  });
  it('validateFile reads 64 KB of a JPEG and rejects the 50000 x 50000 one without decoding', async () => {
    const bomb = new Blob([jpegHead(50000, 50000, 30_000), new Uint8Array(1000)], { type: 'image/jpeg' });
    expect(await validateFile(bomb)).toEqual({ ok: false, reason: 'too-many-pixels' });
  });
  it('rejects a header that claims more than 25 MP, accepts exactly 25 MP', () => {
    expect(checkBytes(1000, pngHead(5001, 5000), 'image/png')).toEqual({ ok: false, reason: 'too-many-pixels' });
    expect(checkBytes(1000, pngHead(5000, 5000), 'image/png')).toEqual({ ok: true, type: 'image/png' });
    expect(checkBytes(1000, gifHead(60000, 60000), 'image/gif')).toEqual({ ok: false, reason: 'too-many-pixels' });
    expect(checkBytes(1000, webpX(20000, 20000), 'image/webp')).toEqual({ ok: false, reason: 'too-many-pixels' });
  });
});
