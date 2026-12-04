# Example: reviewing upload validation with a magic-byte sniffer

## Context
Review item: "Upload accepts PNG, JPEG, WebP and GIF only, rejects SVG and disguised files, and blocks images over 25 MP before processing." To check the rule independently of the app code, the reviewer built a small Node script that applies the same rule, and ran it on generated samples, including an SVG renamed to `.png` and a PNG whose header claims 50000x50000 pixels.

## Script (scratch only, not committed)
`bin/sniff.mjs`:
```js
// Magic-byte sniffer mirroring the app rule: allow PNG/JPEG/WebP/GIF by signature, reject everything else (incl. SVG).
import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
const MAX_BYTES = 20 * 1024 * 1024, MAX_PIXELS = 25_000_000;
function sniff(b) {
  if (b.length >= 8 && b.subarray(0, 8).equals(Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]))) return 'image/png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length >= 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  if (b.length >= 6 && /^GIF8[79]a$/.test(b.toString('latin1', 0, 6))) return 'image/gif';
  return null;
}
for (const f of process.argv.slice(2)) {
  const size = statSync(f).size, b = readFileSync(f);
  let verdict;
  const type = sniff(b);
  if (size === 0) verdict = 'REJECT empty file';
  else if (size > MAX_BYTES) verdict = 'REJECT > 20 MB';
  else if (!type) verdict = 'REJECT unknown/unsupported signature';
  else if (type === 'image/png' && b.readUInt32BE(16) * b.readUInt32BE(20) > MAX_PIXELS)
    verdict = `REJECT ${b.readUInt32BE(16)}x${b.readUInt32BE(20)} > 25 MP (header pre-check)`;
  else verdict = `ACCEPT ${type}`;
  console.log(basename(f).padEnd(16), verdict);
}
```
The samples were made by `bin/make-samples.py`, a Python stdlib script:
- `ok.png`: a real 4x4 PNG.
- `bomb.png`: a valid PNG whose IHDR declares 50000x50000.
- `ok.jpg` and `ok.webp`: signature-only stubs.
- `evil.svg`: `<svg ... onload="alert(1)"/>`.
- `svg-renamed.png`: the same SVG bytes, renamed.
- `empty.png`: 0 bytes.

## Verified
Command, run in `/tmp/claude-0/s/384962249436/scratchpad/knowledge-work/security-privacy-reviewer`:
```
python3 -I bin/make-samples.py samples && node bin/sniff.mjs samples/*
```
Real output (Node v22.23.5):
```
bomb.png         REJECT 50000x50000 > 25 MP (header pre-check)
empty.png        REJECT empty file
evil.svg         REJECT unknown/unsupported signature
ok.jpg           ACCEPT image/jpeg
ok.png           ACCEPT image/png
ok.webp          ACCEPT image/webp
svg-renamed.png  REJECT unknown/unsupported signature
```
Not verified: `ok.jpg` and `ok.webp` are signature stubs and cannot be decoded. They show that the signature check passes, not that the files decode. No GIF sample was generated.

## Review write-up (the good part)
| ID | Severity | Finding | Evidence | Fix owner |
|---|---|---|---|---|
| UPL-1 | Info | The signature rule correctly rejects SVG, including SVG renamed to `.png`. | Output above: `svg-renamed.png REJECT` | none |
| UPL-2 | Medium (if absent in app) | The magic-byte check must not be the only gate. OWASP: signature validation "should not be used on its own". Valid signatures on stubs were accepted, so the app must also decode with `createImageBitmap` in try/catch and show a friendly error on failure. | `ok.jpg`/`ok.webp` stubs ACCEPTed by the sniffer | frontend-engineer |
| UPL-3 | Medium (if absent in app) | Apply the pixel cap before the full decode where possible. A 661-byte PNG claims 2.5 gigapixels, so a size-only check would let it through and the decode could exhaust memory. Recommend reading the PNG IHDR (offsets 16/20) before `createImageBitmap`, then re-checking `bitmap.width*bitmap.height <= 25e6` after the decode for all formats. | `bomb.png` is 661 bytes on disk; output shows `50000x50000 > 25 MP` | frontend-engineer (code), qa-test-engineer (add `bomb.png`-style fixture) |
| UPL-4 | Low | Header pre-check exists only for PNG. JPEG, WebP and GIF rely on the decode-then-check path. | Script logic | frontend-engineer |

What makes this good review output: every claim is tied to a command you can re-run, and the limits of the test (stubs, no GIF) are stated. Each finding names one owner. Severity depends on whether the app already has the control, and the reviewer checks the app code before finalising the severity.
