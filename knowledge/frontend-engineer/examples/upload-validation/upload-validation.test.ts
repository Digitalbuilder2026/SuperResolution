import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sniffImageType, checkBytes, checkPixels, validateFile, LIMITS } from './upload-validation.ts';

const bytes = (...xs: number[]) => new Uint8Array(xs);
const text = (s: string) => new TextEncoder().encode(s);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13);
const JPEG = bytes(0xff, 0xd8, 0xff, 0xe0, 0, 16);
const WEBP = new Uint8Array([...text('RIFF'), 0x24, 0, 0, 0, ...text('WEBPVP8 ')]);
const GIF = text('GIF89a\x01\x00');

test('sniffs the four allowed formats from magic bytes', () => {
  assert.equal(sniffImageType(PNG), 'image/png');
  assert.equal(sniffImageType(JPEG), 'image/jpeg');
  assert.equal(sniffImageType(WEBP), 'image/webp');
  assert.equal(sniffImageType(GIF), 'image/gif');
});

test('rejects lookalikes and truncated heads', () => {
  assert.equal(sniffImageType(text('RIFF\0\0\0\0WAVEfmt ')), null); // RIFF but WAV
  assert.equal(sniffImageType(bytes(0x89, 0x50)), null);            // truncated PNG
  assert.equal(sniffImageType(new Uint8Array()), null);
});

test('SVG is rejected even if renamed to .png with a lying MIME', () => {
  assert.deepEqual(checkBytes(100, text('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'image/png'), { ok: false, reason: 'svg' });
  assert.deepEqual(checkBytes(100, text('﻿ <?xml version="1.0"?>\n<svg/>'), ''), { ok: false, reason: 'svg' });
  assert.deepEqual(checkBytes(100, PNG, 'image/svg+xml'), { ok: false, reason: 'svg' });
});

test('MIME label is ignored in favour of content', () => {
  assert.deepEqual(checkBytes(100, JPEG, 'image/png'), { ok: true, type: 'image/jpeg' });
  assert.deepEqual(checkBytes(100, text('%PDF-1.7'), 'image/png'), { ok: false, reason: 'unsupported-type' });
});

test('size cap boundaries', () => {
  assert.deepEqual(checkBytes(0, PNG, 'image/png'), { ok: false, reason: 'empty' });
  assert.equal(checkBytes(LIMITS.maxBytes, PNG, 'image/png').ok, true);
  assert.deepEqual(checkBytes(LIMITS.maxBytes + 1, PNG, 'image/png'), { ok: false, reason: 'too-large' });
});

test('pixel cap boundaries (25 MP)', () => {
  assert.equal(checkPixels(5000, 5000), true);  // exactly 25 000 000
  assert.equal(checkPixels(5000, 5001), false);
  assert.equal(checkPixels(0, 10), false);
  assert.equal(checkPixels(NaN, 10), false);
});

test('validateFile reads only the head of a Blob', async () => {
  const big = new Blob([PNG, new Uint8Array(1024)], { type: 'image/png' });
  assert.deepEqual(await validateFile(big), { ok: true, type: 'image/png' });
  const svg = new Blob(['<svg/>'], { type: 'image/svg+xml' });
  assert.deepEqual(await validateFile(svg), { ok: false, reason: 'svg' });
});
