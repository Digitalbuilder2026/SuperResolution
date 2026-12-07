# Security, privacy and licence review v0.1 (SR-081)

Reviewer: security-privacy-reviewer (Ines) · Date: 2026-12-07 · Spec: `docs/security/csp.md` §3
Status: **BLOCKED.** One open High item (H2: SEC-1, SEC-2). Re-review is needed only for H2 once it is fixed.

> Ines is read-only, so the orchestrator wrote this file from her report verbatim.

## 0. What was reviewed
- **Source:** commit `a66ff96`. `src/` is identical at `3ac41af`, the HEAD at the end of the review (`git diff --quiet a66ff96 HEAD -- src` exits 0; later commits change docs only). All `file:line` references are at `a66ff96`.
- **Built app:** `dist/`, built at 14:51. It contains none of the uncommitted P4 work that appeared during the review.
- **Browser checks:** the shared preview server at `http://127.0.0.1:4173`, driven by headless Chromium from `playwright-core` 1.63.0 (no tracing). Scripts stayed in the reviewer's scratchpad.
- **Out of scope:** uncommitted work-in-progress (`src/enhance/bicubic.worker.ts`, `src/enhance/bicubicClient.ts`, edits to `src/enhance/{client,enhance.worker,messages}.ts`). Delta review needed once committed (§5).

## 1. Settled: the page CSP does NOT apply to the enhance worker (csp.md §1.5)
`vite preview` serves `assets/enhance.worker-*.js` with no `Content-Security-Policy` header. The same probe was run in the page and in the worker against a probe server on `127.0.0.1:4199` (a different origin; the agent proxy does not handle loopback, so a hit on the probe server cannot be explained by the proxy).

| Probe | Page (APP_CSP) | Enhance worker |
|---|---|---|
| `fetch('http://127.0.0.1:4199/...')` | blocked, `connect-src` violation, no server hit | **succeeded**: 200; server logged `GET /probe-fetch-worker origin=http://127.0.0.1:4173` |
| `import('http://127.0.0.1:4199/....js')` | blocked, `script-src-elem` violation | **succeeded**: server logged `GET /probe-import-worker.js` |
| `WebAssembly.compile(...)` | blocked (`script-src 'self'`) | succeeded |
| `(0,eval)('6*7')` | blocked (`script-src` eval) | returned `42` |
| `fetch('https://example.com/')` | blocked by CSP | failed with `net::ERR_TUNNEL_CONNECTION_FAILED`: the container proxy, **not** CSP |

**Conclusion (Chromium, verified):** a same-origin module worker without its own CSP header is not restricted by the page's meta CSP. The privacy claim for model loading rests on W-1, W-2 and W-3, not on the CSP. All three are present and work (E1, E2). Firefox and Safari not tested. Recorded as SEC-3.

## 2. Checklist (csp.md §3)

### A. CSP present and effective
- [x] A1: each `dist/*.html` has exactly 1 CSP meta, first in `<head>`; index matches APP_CSP and the docs pages DOC_CSP byte for byte.
- [x] A2: no `'unsafe-eval'`, `'unsafe-inline'` or `blob:` in `script-src`/`worker-src`; no third-party host.
- [x] A3: 0 inline `<script>`, 0 `<style>`, 0 `style="`, 0 `on*=` in `dist/*.html`; source HTML has no CSP meta (injected by `sr-csp-meta` at build only).
- [x] A4: reviewer's run (upload, 2× Fast, PNG export, seven hostile uploads, both docs pages): 0 violations, 0 CSP console messages. 4× and Test mode covered by `tests/e2e/security-and-samples.spec.ts:30-64` (document scope only, SEC-8).

### B. Upload validation
- [x] B1: type from `sniffImageType` (`src/lib/upload.ts:23-33`); `file.type` can only make the check stricter; a valid PNG with empty `file.type` was accepted.
- [x] B2: SVG renamed `evil.png` and a real `image/svg+xml` both rejected with "SVG files aren't supported".
- [x] B3: size and empty checks (`upload.ts:90-91`) run before any read beyond the first 512 bytes; `empty.png` gave "This file is empty".
- [x] B4: header pre-check for PNG, GIF, WebP (`upload.ts:47-98`); decoded-size cap `upload.ts:132`; `bitmap.close()` `upload.ts:144`. A 33-byte PNG claiming 50000×50000 was rejected before decode. JPEG residual risk: SEC-5.
- [x] B5: `createImageBitmap` in try/catch (`upload.ts:126-130`); truncated PNG gave "This image can't be read".
- [x] B6: UI downscales to `maxInputEdge` (`src/main.ts:264`); client refuses oversized jobs (`src/enhance/client.ts:97`).

### C. No HTML injection
- [x] C1: 0 hits for `innerHTML|outerHTML|insertAdjacentHTML|document.write|createContextualFragment` in `src/`. The file name `<img src=x onerror=alert(document.domain)>‮gnp.exe` was shown as literal text: 0 injected elements, 0 dialogs. Worker errors via `textContent` (`main.ts:98`).
- [x] C2: `src/lib/export.ts:12-24`; unit tests for `"‮gnp.exe"` and `"../../a.png"` pass. Minor gaps: SEC-10.
- [x] C3: no `href`/`src` from user strings; only `a.href` is an app-created `blob:` URL (`export.ts:90`).

### D. Object URLs
- [x] D1: one `createObjectURL`, revoked after 1 s (`export.ts:88-96`); previews and results are canvases.

### E. No request leaves the origin
- [x] E1: network guard (`tests/e2e/helpers.ts:21-36`) and W-3 assertion (`security-and-samples.spec.ts:61`) present. Independent run: 8 requests, all GET to `127.0.0.1:4173`, including the worker's `models/esrgan-slim/x2/model.json` and shard.
- [x] E2: W-1 (`src/enhance/definitions.ts:60-61`, worker path check `enhance.worker.ts:123`) and W-2 (`enhance.worker.ts:99` → `messages.ts:81-97`) present. `src/` has URLs in comments only. The built worker still contains upscaler's CDN fallback and default-model definition, unreachable (SEC-9).
- [x] E3: no analytics, fonts, CDNs or third-party scripts; only main-thread `fetch` is for samples (`main.ts:219`).
- [ ] E4: **Not verified** — deployed Space not checked (devops at first deploy; reviewer re-checks).

### F. Worker message handling
- [x] F1: `isToWorker` before the `switch`; malformed → `bad-request` (`enhance.worker.ts:249-273`); no eval or dynamic import from message data.
- [x] F2: `messages.ts:114-123` checks dimensions, `byteLength`, ≤25 MP, known `modelId`.
- [x] F3: client filters by job id (`client.ts:122-127`); errors via `textContent`.
- [x] F4: in the real worker, baseline 24 tensors: load/done → 24, cached → 24, cancelled → 24, done after abort → 24. Error path not exercised.

### G. Supply chain
- [x] G1: `npm audit --omit=dev` 0 vulnerabilities; gate in CI (`ci.yml:48-49`), not in deploy (SEC-4).
- [x] G2: single `@tensorflow/tfjs` 4.11.0; CI checks (`ci.yml:27-28`).
- [x] G3: all dependencies exact-pinned; lockfile tracked; only install script is `core-js@3.29.1` postinstall.
- [x] G4: copy-models copies only slim/medium x2/x3/x4; `sha256sum -c` of `docs/weights.lock` vs `dist/models`: 12 OK; CI checks the lock.
- [x] G5: `permissions: contents: read` in both workflows; `HF_TOKEN` only in deploy, never echoed; Space-exists check; no `app_build_command`. Not verified: Space variables.

### H. Licences
- [x] H1: 104 runtime packages: MIT 83, Apache-2.0 8, ISC 8, BSD-3-Clause 2, Apache-2.0 AND MIT 1, BlueOak-1.0.0 1, BSD-2-Clause 1. Dev-only MPL-2.0 not distributed (SEC-11).
- [ ] H2: **FAIL (High).** `THIRD_PARTY_NOTICES.md` is not in `dist/` and nothing copies it there; it also lacks the full Apache-2.0 text (line 23 is only a link). `LICENSE` is not shipped either. SEC-1, SEC-2.
- [x] H3: esrgan-slim/medium npm LICENSE is MIT (Kevin Scott, 2022). Upstream `github.com/idealo/image-super-resolution` has `LICENSE` (Apache-2.0) and **no `NOTICE`** (fetched 2026-12-07), so §4(d) is not triggered (record it, SEC-6).
- [x] H4: CC0 for both samples; `dist/samples/*` hashes match `docs/assets-sources.md`.
- [x] H5: worker bundle keeps licence banners (1,203 `@license` blocks).

## 3. Findings
| ID | Severity | Location | Finding | Fix | Owner |
|---|---|---|---|---|---|
| SEC-1 | **High (blocks)** | `.github/workflows/deploy.yml:50-57`; `dist/` | `THIRD_PARTY_NOTICES.md` and `LICENSE` not in `dist/`: the Space would serve tfjs (Apache-2.0) and upscaler (MIT) without the required licence copies. | Ship both files in `dist/` (build step, `public/`, or deploy staging); add `test -f dist/THIRD_PARTY_NOTICES.md` to CI and deploy; optionally link from `resources.html`. | devops-release-engineer, frontend-engineer |
| SEC-2 | **High (blocks)** | `THIRD_PARTY_NOTICES.md:23` | Only a link to Apache-2.0; §4(a) requires a copy. | Append the full Apache-2.0 text verbatim. | research-analyst |
| SEC-3 | Medium (accept with controls) | worker chunk; §1 | Worker not restricted by the meta CSP; W-1..W-3 verified as compensating controls. | Project Lead accepts the risk; DevOps checks at E4 whether the Space can send a CSP header for the worker; update csp.md §1.5/§6 to "verified 2026-12-07 (Chromium)". | project-lead, devops-release-engineer, technical-writer |
| SEC-4 | Medium | `deploy.yml:5, 44-49` | Manual deploy on any ref, without the audit gate, e2e or green CI. | Add `npm audit --omit=dev --audit-level=high`; restrict to CI-green tags on main or run e2e in deploy. | devops-release-engineer |
| SEC-5 | Low | `src/lib/upload.ts:44, 127` | No JPEG header pixel check before decode (own-tab memory only). | Scan SOFn in the first 64 KB and reject >25 MP; add a JPEG fixture. | frontend-engineer, qa-test-engineer |
| SEC-6 | Low | `THIRD_PARTY_NOTICES.md:17, 21` | default-model **is** bundled; tfjs-layers CodeSmith LLC MIT headers missing; stale line 21; idealo has no NOTICE. | Update the notices. | research-analyst |
| SEC-7 | Info | `space/README.md:1-9` | No `license: mit` in front-matter. | Add it. | devops-release-engineer |
| SEC-8 | Info | `tests/e2e/security-and-samples.spec.ts:42-46` | CSP listener covers the document only. | Add a worker-scope probe if a worker CSP header is added. | qa-test-engineer |
| SEC-9 | Info | workflows; worker bundle | Actions pinned to major tags; pip without hashes; unreachable CDN fallback in the bundle. | Optional SHA pins and hashes; keep W-1 and E1. | devops-release-engineer |
| SEC-10 | Info | `src/lib/export.ts:12, 23` | `slice(0,100)` can split a surrogate pair; a few invisible characters not stripped. | Optional: slice by code points, extend `UNSAFE`. | frontend-engineer |
| SEC-11 | Info | devDependencies | Dev-only MPL-2.0 (axe-core, `@axe-core/playwright`, lightningcss), not distributed. | Record as dev-only. | research-analyst |

P1 desk-review findings (csp.md §7) are all closed except P1-7 (accepted risk in `docs/decisions.md`).

## 4. Release decision
**v0.1 is blocked** by H2 (SEC-1, SEC-2). Every other item is Medium or lower. SEC-3 needs Project Lead acceptance; SEC-4 should be fixed before the first public deploy. To unblock: after a build, `dist/THIRD_PARTY_NOTICES.md` exists and contains the Apache-2.0 "TERMS AND CONDITIONS" section, and a CI/deploy step checks for it.

## 5. Not verified
- E4: deployed Space requests, response headers and variables.
- Firefox and Safari worker CSP behaviour and A4.
- The F4 error path; a real JPEG decompression bomb.
- The P4 bicubic worker and tile-shape warmup changes (delta review when committed; the new worker will also be outside the CSP).
