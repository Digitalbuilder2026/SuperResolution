// Generates tests/fixtures/ (licence-free, deterministic, tiny). Run: node scripts/make-fixtures.mjs
//   tiny-48x40.png  48x40 RGB gradient PNG (below the 64 px honesty threshold)
//   one-pixel.png   1x1 PNG
//   evil.png        an SVG with a script, saved under a .png name (must be rejected by byte sniffing)
//   empty.png       zero-byte file (must be rejected)
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const outDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'tests', 'fixtures');
mkdirSync(outDir, { recursive: true });

const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

function png(width, height, pixel) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = RGB
  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height); // filter byte 0 per row
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixel(x, y);
      raw.set([r, g, b], y * stride + 1 + x * 3);
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const W = 48, H = 40;
writeFileSync(path.join(outDir, 'tiny-48x40.png'), png(W, H, (x, y) => [
  Math.round((x / (W - 1)) * 255),
  Math.round((y / (H - 1)) * 255),
  (Math.floor(x / 8) + Math.floor(y / 8)) % 2 ? 200 : 40, // coarse checker, so it is not flat
]));
writeFileSync(path.join(outDir, 'one-pixel.png'), png(1, 1, () => [120, 60, 200]));
writeFileSync(
  path.join(outDir, 'evil.png'),
  '<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><script>alert(1)</script></svg>',
);
writeFileSync(path.join(outDir, 'empty.png'), Buffer.alloc(0));
console.log('fixtures written to', outDir);
