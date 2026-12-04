# Example: upload validation (magic bytes, SVG rejection, size and pixel caps)

Files: `upload-validation.ts` (module), `upload-validation.test.ts` (node:test), `tsconfig.json` (strict typecheck).

## What it shows
- `sniffImageType(head)` identifies PNG / JPEG / WebP / GIF from the first bytes. The browser's `file.type` and the
  file extension are ignored, because both come from the file name and can be wrong or spoofed.
- `looksLikeSvg()` rejects SVG explicitly (it is text and can carry script), even when it is renamed to `.png` or has a BOM / `<?xml` prolog.
- `checkBytes(size, head, declaredType)` is the pre-decode gate: empty, > 20 MB, SVG, unknown type.
- `checkPixels(w, h)` is the post-decode gate (25 MP decompression-bomb guard). Call it on
  `bitmap.width/height` from `createImageBitmap` **before** any canvas or tensor work.
- `validateFile(blob)` reads only `blob.slice(0, 512)`, so a huge file costs nothing to reject.
- Uses a discriminated union `Verdict` so strict TS forces callers to handle `ok: false`.
- Uses only erasable TS syntax (no `enum`, no parameter properties), so Node's type stripping can run it directly.

## How it plugs into the app
```ts
const v = await validateFile(file);
if (!v.ok) return showError(MESSAGES[v.reason]);          // textContent, never innerHTML
let bmp: ImageBitmap;
try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
catch { return showError('That image could not be read. It may be damaged.'); }
if (!checkPixels(bmp.width, bmp.height)) { bmp.close(); return showError(MESSAGES['too-many-pixels']); }
```
(This glue snippet was not run. The module and its tests were.)

In the repo, port the tests to Vitest (`tests/upload-validation.test.ts`). The assertions carry over unchanged.

## Verified
Run on 2026-12-04 in a scratch copy, Node v22.23.5, TypeScript 6.0.2 (global `tsc`), `@types/node` from the repo's node_modules.

```
$ node --experimental-strip-types --test upload-validation.test.ts
ok 1 - sniffs the four allowed formats from magic bytes
ok 2 - rejects lookalikes and truncated heads
ok 3 - SVG is rejected even if renamed to .png with a lying MIME
ok 4 - MIME label is ignored in favour of content
ok 5 - size cap boundaries
ok 6 - pixel cap boundaries (25 MP)
ok 7 - validateFile reads only the head of a Blob
# tests 7
# pass 7
# fail 0
# cancelled 0
# skipped 0

$ tsc -p tsconfig.json --typeRoots /home/user/SuperResolution/node_modules/@types
exit=0
```
(The "# Subtest:" lines and timing lines in the node:test output are left out above. Nothing else was changed.)
