# Security spec v0.1: Content Security Policy and P4 threat checklist

Owner: security-privacy-reviewer (Ines) · Backlog: SR-080 · Date: 2026-12-04 · Status: ready for P2
Reviewers: frontend-engineer (applies the CSP), devops-release-engineer (CI gates)
Inputs: `docs/plan.md` §1 (PL-02, PL-03, PL-06), §4.4, §4.7, §5.2; `knowledge/security-privacy-reviewer/docs/*`.

> Ines is read-only, so the orchestrator wrote this file from her report verbatim.

## 1. The policies (exact strings)

There are two policies. `index.html` runs the app. `how-it-works.html` and `resources.html` are static pages that must work without JavaScript (PL-03), so they get a stricter policy that allows no script at all.

### 1.1 `index.html` (APP_CSP)
```
default-src 'self'; script-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'
```

### 1.2 `how-it-works.html` and `resources.html` (DOC_CSP)
```
default-src 'self'; script-src 'none'; worker-src 'none'; connect-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'
```

Delivered as `<meta http-equiv="Content-Security-Policy" content="...">`, injected by the build (section 2) as the **first element in `<head>`**. A policy applies only to content parsed after it, so it must come before any `<script>` or `<link>`.

### 1.3 Why each directive (APP_CSP)
| Directive | Value | Why |
|---|---|---|
| `default-src` | `'self'` | Fallback for every fetch directive not listed (media, frame, manifest). Nothing third-party. |
| `script-src` | `'self'` | The Vite build emits only external module scripts. Verified in a scratch build: 0 inline scripts. No `'unsafe-inline'`, no `'unsafe-eval'`, no `'wasm-unsafe-eval'` (webgl and cpu backends only; `@tensorflow/tfjs-backend-wasm` is not a dependency). Add it only if a WASM backend is approved later. |
| `worker-src` | `'self'` | Vite emits the module worker as a separate same-origin file (verified). `blob:` from the plan §5.2 draft is **removed**: no runtime package creates Blob workers (section 6). |
| `connect-src` | `'self'` | Model JSON and weight shards are self-hosted under `./models/` (PL-02), samples under `./samples/`. Nothing else is fetched. See the worker limit in section 1.5; on the live Space the shards are redirected to Hugging Face's CDN (section 1.6). |
| `img-src` | `'self' blob: data:` | `blob:` for object-URL previews and results. `data:` because Vite inlines assets under 4 KB referenced from CSS as `data:` URLs. Images are not a script vector. |
| `style-src` | `'self'` | The build emits `<link rel="stylesheet">` only. So: (a) no `style=` in HTML markup, (b) no `el.setAttribute('style', ...)`, (c) dynamic styling (compare slider) uses CSSOM, e.g. `el.style.setProperty('--split', '40%')`, which CSP does not block. |
| `font-src` | `'self'` | Use system fonts or put font files in `public/`; do not let Vite inline fonts as `data:`. |
| `object-src` | `'none'` | No plugins. |
| `base-uri` | `'self'` | Not covered by `default-src`. Stops an injected `<base>` from redirecting relative script URLs. |
| `form-action` | `'none'` | Not covered by `default-src`. The app has no form submission. |

DOC_CSP is the same, with `script-src 'none'`, `worker-src 'none'` and `connect-src 'none'`. If a later change needs a script on a docs page, it must come back to security review.

### 1.4 What a `<meta>` CSP cannot do (accepted)
- `frame-ancestors` is ignored in `<meta>`, so there is no clickjacking control. The HF Space page shows the app in an iframe on huggingface.co anyway. Impact is low (no accounts, no state-changing actions). **Accepted risk**, recorded in `docs/decisions.md` by project-lead.
- No report-only mode and no `report-to` (no endpoint on a static Space).
- Hugging Face sends no CSP header on GET for any file of the Space (verified 2026-12-08); a `default-src 'none'; sandbox` header appears on HEAD responses only and does not apply to what browsers load. Whether a static Space can be configured to send our own CSP header is **unverified**. The meta CSP stays either way.
- On the live Space, Hugging Face inserts an inline `<script>window.huggingface={variables:{...}};</script>` as the first child of `<head>` on every HTML page, before our CSP meta, and appends `og:`/`twitter:` meta tags. A meta CSP applies only to content after it, so this script runs on all three pages, including the DOC_CSP pages. It is Hugging Face's code on Hugging Face's host and sets only Space variables (on 2026-12-08: `SPACE_CREATOR_USER_ID`, a public id). Consequences: "first element in `<head>`" (§1.2) is true of `dist/`, not of the served page; and Space variables are inlined into every page, so they must never hold secrets. Accepted risk (SEC-16, review §7).

### 1.5 Limit: the meta CSP does not cover either worker (verified in Chromium, 2026-12-07)
The app has two module workers: the enhance worker (`src/enhance/enhance.worker.ts`), which does all model loading and inference, and the bicubic worker (`src/enhance/bicubic.worker.ts`), which does the bicubic resize. Under CSP Level 3 and the HTML worker rules, a dedicated worker loaded from a same-origin http(s) URL takes its policy from the worker script's own response headers; only `blob:` and `data:` workers inherit. Both workers are served without a CSP header, so **both are unrestricted** by the page's meta CSP.

The bicubic worker is covered by SEC-3 condition 3: it has no network calls, no imports of other code and no `eval`. Ines verified this on 2026-12-07 (`docs/security/review-v0.1.md` §6.3). The e2e network guard also covers it: in Chromium, `page.on('request')` sees requests made from inside workers, and a `fetch` from inside each worker to `127.0.0.1:4198` was seen (review §6.3, "New evidence").

**Verified on 2026-12-07 in Chromium.** A same-origin module worker without its own CSP header is not restricted by the page's meta CSP. The same probes were blocked in the page and succeeded in the worker: `fetch` to a second origin, dynamic `import()` from it, `WebAssembly.compile` and `eval`. Evidence: `docs/security/review-v0.1.md` §1 (finding SEC-3). **Firefox and Safari are untested.** The controls below therefore do not rely on the CSP, and all three stay mandatory:
- **W-1:** Every model definition passed to `new Upscaler({ model })` has a non-empty `path`. UpscalerJS 1.0.0 falls back to `https://cdn.jsdelivr.net` and then `https://unpkg.com` when `path` is missing (`node_modules/upscaler/dist/browser/esm/upscalerjs/src/browser/loadModel.browser.js`, `fetchModel`, lines 17-36). Never construct `new Upscaler()` without a `model`: that loads `@upscalerjs/default-model` from the CDN.
- **W-2:** Before loading, the worker checks `new URL(modelUrl).origin === self.location.origin` and that the path contains `/models/`. If not, it posts `{ type: 'error', code: 'bad-request' }`.
- **W-3:** The e2e request listener (SR-060) must assert that it observed the `.../models/<pkg>/x<n>/model.json` request, which only the worker makes. Then "fail on any host other than 127.0.0.1:4173" covers the worker too.

**Live Space (verified 2026-12-08, Chromium 158 and curl).** The same holds on Hugging Face. GET responses for both worker scripts, the main bundle and all three HTML pages carry **no** `Content-Security-Policy` header; the headers Chromium received for `enhance.worker-*.js` and `bicubic.worker-*.js` contain none. The `content-security-policy: default-src 'none'; sandbox` seen with `curl -I` is sent on **HEAD** responses only, so it never applies to a page or worker that a browser loads. On the live Space, `WebAssembly.compile` was blocked by CSP in the page and succeeded in both workers, and the enhance worker followed the weight-shard redirect to `us.aws.cdn.hf.co` with 0 violations (§1.6). W-1 to W-3 remain the controls.

### 1.6 Accepted exception LIVE-1: weight shards are redirected to Hugging Face's CDN (live Space, verified 2026-12-08)
On the live Space, the Space origin answers every weight shard request (`/models/<pkg>/x<n>/group1-shard1of1.bin`, all 6 files in `docs/weights.lock`) with HTTP 302 to a signed URL on `https://us.aws.cdn.hf.co/xet-bridge-us/...`, and the enhance worker's `fetch` follows it. Cause: line 3 of the Space repo's `.gitattributes`, `*.bin filter=lfs diff=lfs merge=lfs -text`, so Hugging Face stores `.bin` files in Xet/LFS and serves them from its CDN. All 6 `model.json` files and every other file in `dist/` are served by the Space origin with 200. The local `vite preview` does not redirect.

The user accepted this as a documented exception to E4 on 2026-12-08. A request falls under the exception only if **all** of the following hold:
1. It is a GET made by the enhance worker for a `/models/.../*.bin` path listed in `docs/weights.lock` on the Space origin.
2. The browser reached the other host only by following the Space origin's redirect.
3. The target URL is `https:` and its host ends in `.hf.co` (subdomains at any depth). Observed on 2026-12-08: `us.aws.cdn.hf.co` only. Hugging Face documents its download hosts under `hf.co` (`us.aws.cdn.hf.co`, `us.gcp.cdn.hf.co`, `cdn-lfs-us-1.hf.co`, `cdn-lfs-eu-1.hf.co`, `cas-server.xethub.hf.co`, `cas-server.xethub-eu.hf.co`, `transfer.xethub.hf.co`, `transfer.xethub-eu.hf.co`) and says they may change, so the exception names the suffix, not one host. Source: https://huggingface.co/docs/hub/en/models-downloading#downloading-behind-a-proxy-or-firewall (retrieved 2026-12-08).
4. The request has no body, no cookies and no `Authorization`; `Origin` and `Referer` carry only the Space origin. The redirect URL carries only Hugging Face's own values: the Xet path and hash, `user_id=public`, `X-Xet-Cas-Uid=public`, the shard's file name and content type, `Expires` (+1 h), a CloudFront `Policy` (resource and expiry only, no IP condition), `Signature`, `Key-Pair-Id`, `Hash-Algorithm=SHA256`, and an opaque, undocumented `xip` value. Nothing is derived from the user's image, file name or app state.
5. The downloaded bytes match `docs/weights.lock` (all 6 shards verified 2026-12-08).

Everything else is still **High** under E4 and blocks the release: another path, a host outside `.hf.co` (including `huggingface.co`), a non-GET request, a request from the page or the bicubic worker, or a sample or other non-weight file that starts redirecting. Re-check the exception at every E4 run. The CDN learns what any host learns: the visitor's IP address, browser and which model file was fetched. The privacy claim "your image never leaves your device" is unaffected. No CSP governs this fetch (§1.5). W-2 still holds: it checks the URL the worker requests, which is same-origin. Where the origin redirects is decided by the host, which already serves every byte of the app.

## 2. How the CSP is applied: build vs `vite dev`

Rule: **the CSP is injected only at build time**, by a Vite plugin in `vite.config.ts` (owner: frontend-engineer). The source HTML files contain **no** CSP meta.

Why not in dev: `vite dev` injects `/@vite/client`, opens an HMR WebSocket and inserts CSS as `<style>` elements from JS, which `style-src 'self'` blocks. A dev CSP would need `'unsafe-inline'` and `ws:`, and would differ from production. Instead `npm run build` / `npm run preview` serve the real policy, and the e2e and a11y suites run against `vite preview` (127.0.0.1:4173), so **every e2e run tests the production CSP**.

Plugin (verified in a scratch Vite 8.4.1 build):
```ts
// vite.config.ts (frontend-engineer)
import type { Plugin } from 'vite';

export const APP_CSP = "default-src 'self'; script-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";
export const DOC_CSP = "default-src 'self'; script-src 'none'; worker-src 'none'; connect-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";

export function cspMeta(): Plugin {
  return {
    name: 'sr-csp-meta',
    apply: 'build',                       // never in vite dev
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (/http-equiv=["']Content-Security-Policy/i.test(html)) {
          throw new Error(`CSP meta already present in ${ctx.filename}; it is injected by sr-csp-meta only`);
        }
        const page = ctx.filename.split(/[\\/]/).pop();
        const content = page === 'index.html' ? APP_CSP : DOC_CSP;
        return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content }, injectTo: 'head-prepend' }];
      },
    },
  };
}
// plugins: [cspMeta()]
```
Notes:
- `transformIndexHtml` runs once per HTML entry, so all three pages get a policy (verified).
- Vite writes the quotes as `&#39;`, which is correct attribute encoding.
- The meta lands before `<meta charset>`; fine, the charset stays inside the first 1024 bytes.
- Any new HTML page falls through to DOC_CSP (no scripts), the safe default.

## 3. P4 threat checklist (SR-081 runs this on the built app and source)

Severity if it fails in brackets; fix owner at the end.

### A. CSP present and effective
- [ ] A1 [High] Each of `dist/index.html`, `dist/how-it-works.html`, `dist/resources.html` has exactly one CSP meta as the first child of `<head>`; index has APP_CSP, docs pages DOC_CSP, byte for byte. (FE)
- [ ] A2 [Medium] No `'unsafe-eval'`, `'unsafe-inline'` or `blob:` in `script-src`/`worker-src`; no third-party host anywhere. (FE)
- [ ] A3 [Medium] No inline `<script>`, `<style>` or `style="` in `dist/*.html`; source HTML has no CSP meta. (FE)
- [ ] A4 [Medium] e2e: no `securitypolicyviolation` events and no "Content Security Policy" console messages during upload, enhance (2× and 4×), Test mode and export. (QA)

### B. Upload validation (plan §4.7, PL-06)
- [ ] B1 [High] Type from magic bytes (`sniffImageType`); `file.type` never overrides the sniff; empty `file.type` with valid bytes is accepted. (FE)
- [ ] B2 [High] SVG rejected both by declared type and by content (SVG renamed `.png`). (FE/QA)
- [ ] B3 [Medium] 20 MB size cap checked before reading pixels; empty file gives `empty`. (FE)
- [ ] B4 [Medium] 25 MP pixel cap on the decoded size; recommended header pre-check for PNG/GIF/WebP within 512 header bytes; `bitmap.close()` after drawing. (FE)
- [ ] B5 [Medium] `createImageBitmap` in try/catch; corrupt file gives `decode-failed` and a friendly message. (FE)
- [ ] B6 [Low] Per-model `maxInputEdge` enforced before a job is posted. (FE, CV)

### C. No HTML injection
- [ ] C1 [High] No `innerHTML|outerHTML|insertAdjacentHTML|document.write|createContextualFragment` with non-constant data in `src/`; file names, worker errors, metrics and timings use `textContent`. (FE)
- [ ] C2 [Low] `exportFileName` strips control and bidi characters (U+202A–U+202E, U+2066–U+2069), path separators and `<>:"/\|?*`, trims dots/spaces, caps at 100 chars, falls back to `image`. Unit tests with `"‮gnp.exe"` and `"../../a.png"`. (FE; QA reviews)
- [ ] C3 [Low] No `href`/`src` set from user strings except app-created `blob:` URLs. (FE)

### D. Object URLs
- [ ] D1 [Low] Every `URL.createObjectURL` has a matching `revokeObjectURL` (download, preview and result URLs on replace/reset/new upload). (FE)

### E. No request leaves the origin
- [ ] E1 [High] e2e listener fails on any host other than 127.0.0.1:4173 **and** asserts it saw the worker's `models/.../model.json` request (W-3). (QA)
- [ ] E2 [High] W-1 and W-2 present; `grep -rn "jsdelivr\|unpkg\|https://" src/` finds nothing apart from comments. (BP, CV)
- [ ] E3 [Medium] No analytics, fonts, CDNs or third-party scripts; no `fetch`/XHR/`sendBeacon`/`WebSocket` outside model and sample loading. (FE, BP)
- [ ] E4 [Medium] On the deployed Space: DevTools shows only same-origin requests; record the document response headers. (DevOps; SP re-checks)

### F. Worker message handling (plan §4.4)
- [ ] F1 [Medium] Worker `onmessage` switches on `data.type`, `default` posts `bad-request`; no `eval`, no dynamic import from message data; only the W-2-checked `modelUrl` decides what is fetched. (BP)
- [ ] F2 [Medium] `enhance` validation: positive integer `width`/`height`, `pixels.byteLength === width*height*4`, `width*height <= 25e6`, known `modelId`; else `bad-request`. (BP)
- [ ] F3 [Low] Client ignores `progress`/`done`/`aborted` for stale job ids; `error.message` shown only via `textContent`. (BP, FE)
- [ ] F4 [Low] Tensors disposed on success, abort and error (`numTensors === baselineTensors`). (BP; QA asserts)

### G. Supply chain
- [ ] G1 [High] `npm audit --omit=dev --audit-level=high` exits 0 (CI). (DevOps)
- [ ] G2 [High] `npm ls @tensorflow/tfjs` shows a single 4.11.0; never `npm audit fix --force`. (DevOps; FE owns package.json)
- [ ] G3 [Medium] Dev dependencies exact-pinned; install scripts listed (currently only `core-js` postinstall). (FE)
- [ ] G4 [Medium] Weights come from lockfile-pinned npm tarballs; `scripts/copy-models.mjs` copies only `esrgan-slim`/`esrgan-medium` x2/x3/x4 and records each file's SHA-256 in `docs/weights.lock`. (BP)
- [ ] G5 [Medium] CI `permissions: contents: read`; `HF_TOKEN` only in deploy, never echoed; deploy checks the Space exists; no `app_build_command` in `space/README.md`; no secrets in Space variables. (DevOps)

### H. Licences
- [ ] H1 [High] Runtime licences only MIT, Apache-2.0, BSD, ISC, BlueOak-1.0.0. (SP runs; RA records)
- [ ] H2 [High] `THIRD_PARTY_NOTICES.md` includes the full Apache-2.0 text and the MIT notices of upscaler/@upscalerjs, and is shipped in `dist/`. (RA; FE/DevOps ship)
- [ ] H3 [Medium] esrgan-slim/medium npm LICENSE is MIT (Kevin Scott, 2022); upstream ESRGAN terms confirmed with a source link. (RA)
- [ ] H4 [High] Sample image licences recorded in `docs/assets-sources.md`. (RA, QA)
- [ ] H5 [Low] Vite keeps `/*! ... */` licence banners. (FE)

Release gate: any open High or Critical item blocks the release (SR-081).

## 4. Optional hardening (not in v0.1)
- `require-trusted-types-for 'script'; trusted-types 'none'` would enforce C1 in Chromium. Try in P4 only if the e2e suite stays green.

## 5. Open questions
- Does HF static Space hosting allow a header-delivered CSP? **Partly answered 2026-12-08:** Hugging Face sends no CSP on GET (a `default-src 'none'; sandbox` header appears on HEAD only), so on the live Space both workers are unrestricted, as in §1.5. Whether we can configure our own CSP header is still unverified (the skill note that Space `custom_headers` allows only COEP/COOP/CORP is not confirmed against official docs). If a worker CSP header is ever added, its `connect-src` must also allow `https://*.hf.co` (LIVE-1, §1.6), because CSP checks each redirect hop and `'self'` alone would block the shards. Not tested.
- Does the worker behave the same in Firefox and Safari? Untested. §1.5 is verified in Chromium only (2026-12-07).
- W-1 to W-3 stay mandatory whatever the answers are: they are the controls that keep model loading on the app's own origin.

## 6. Evidence (2026-12-04, commit 73a5ad6)
- `npm ls @tensorflow/tfjs`: single 4.11.0, exit 0. `npm audit --omit=dev`: 0 vulnerabilities.
- Licences: `@tensorflow/tfjs` Apache-2.0; `upscaler`, `@upscalerjs/esrgan-slim`, `esrgan-medium`, `default-model` MIT.
- eval scan over the browser ESM of tfjs-{core,backend-webgl,backend-cpu,converter,layers,data}, upscaler and @upscalerjs: hits only in tests/snippets, the UMD bundles and `regenerator-runtime` (imported only by `index_with_polyfills.js`, unused). None in the code Vite bundles.
- WebAssembly: `long` tries `new WebAssembly.Module` in try/catch. Under APP_CSP this logs a violation **if tfjs ever loads on the main thread**, so tfjs must stay in the worker chunk.
- No Blob workers in the runtime ESM; `upscaler` uses `toDataURL()` only for `output: 'base64'` (we use `'tensor'`).
- Scratch Vite 8.4.1 multi-page build with the plugin: CSP meta first in `<head>` on every page, 0 inline scripts/styles, worker emitted as a file; dev mode has no CSP meta.
- Not verified on 2026-12-04: browser enforcement, worker CSP inheritance, HF response headers, upstream weight licences.
- Update 2026-12-07: worker CSP inheritance is now **verified in Chromium** (page CSP does not restrict the same-origin module workers; see `docs/security/review-v0.1.md` §1). This applies to both workers: the enhance worker and the bicubic worker (`src/enhance/bicubic.worker.ts`). The bicubic worker is covered by SEC-3 condition 3 (no network, imports or eval; verified by Ines 2026-12-07, review §6.3) and by the e2e network guard, which in Chromium also sees requests made from inside workers (review §6.3, "New evidence"). Upstream weight licences were checked in the same review (§2 H3). Browser enforcement in Firefox and Safari, and HF response headers, are still not verified.

## 7. P1 desk-review findings (plan §4.4, §4.7, §5.2)
| ID | Severity | Finding | Fix | Owner |
|---|---|---|---|---|
| P1-1 | Medium | Privacy claim can silently become false: UpscalerJS falls back to jsDelivr/unpkg without `path`, and the meta CSP does not restrict the worker (confirmed in Chromium 2026-12-07, §1.5). | W-1/W-2 in worker and definitions; W-3 e2e assertion | BP, CV, QA |
| P1-2 | Low | §4.4 lacks worker input validation and stale-id filtering. | F1–F3 | BP |
| P1-3 | Low | 25 MP cap checked only after full decode (decompression bomb crashes own tab). | Header pre-check; `bitmap.close()` | FE |
| P1-4 | Low | Raw file name flows to UI and `exportFileName`. | `textContent`; stem sanitising (C1–C2) | FE |
| P1-5 | Info | `worker-src blob:` not needed. | Removed | — |
| P1-6 | Info | Object-URL revocation not in §4.7 contract. | D1 | FE |
| P1-7 | Info | No clickjacking control with meta CSP. | Accepted risk in decisions.md | PL |
| P1-8 | Info | Packages ship x8 weights; PL-01 excludes x8. | Copy x2–x4 only; `docs/weights.lock` | BP |

P1-1 must be closed by P4 or it blocks release (E1/E2).
