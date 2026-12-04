---
name: upload-validation-security
description: "Client-side security for a static image app: upload validation (type sniffing, size and pixel caps), Content-Security-Policy, safe object URLs, no data exfiltration. Use when handling user files or reviewing security."
---
# Upload validation & web security

## Validate every upload
- Check MIME **and** magic bytes (PNG `89 50 4E 47`, JPEG `FF D8 FF`, WebP `RIFF....WEBP`, GIF `GIF8`). Reject SVG (scriptable).
- File size ≤ 20 MB; decoded pixels ≤ 25 MP (decompression-bomb guard) — check `bitmap.width*height` before any processing.
- Decode with `createImageBitmap` inside try/catch; corrupted file ⇒ friendly error.

## Page security
- CSP (via `<meta http-equiv>`: Space `custom_headers` only allows COEP/COOP/CORP, not CSP): `default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' https://cdn.jsdelivr.net; img-src 'self' blob: data:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'`.
- No `innerHTML` with user-controlled strings (file names!): use `textContent`.
- Revoke object URLs after use.
- Privacy claim "image never leaves your device" must be true: no analytics that send images, no upload endpoints. Verify in DevTools Network that only model-weight requests occur.
