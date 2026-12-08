# Security, privacy and licence review v0.1 (SR-081)

Reviewer: security-privacy-reviewer (Ines) · Date: 2026-12-07 · Spec: `docs/security/csp.md` §3
Status: **NOT BLOCKED** (re-review 2026-12-07 at `f017aa1`, §6). H2 (SEC-1, SEC-2) closed; no open High or Critical. E4 (deployed Space) still to be checked after the first deploy.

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

## 6. Re-review 2026-12-07 (f017aa1)

Reviewer: security-privacy-reviewer (Ines); written by the orchestrator from her report. Source: commit `f017aa1` (HEAD `f685aa0` differs only in `docs/handoff-log.md`). Built app: `dist/` built 15:11 from `f017aa1`, containing `assets/bicubic.worker-Ckj4aFUB.js`. Browser checks on the shared preview at `http://127.0.0.1:4173` with headless Chromium (no tracing). Out of scope: test edits uncommitted during the review (`tests/a11y/axe-states.spec.ts`, `tests/a11y/keyboard.spec.ts`, `tests/e2e/zoom-error-original-alt.spec.ts`).

### 6.1 H2: licence files (SEC-1, SEC-2, SEC-6, SEC-11)
- [x] **SEC-1 closed.** The `sr-licence-files` plugin (`vite.config.ts`, `licenceFiles()`, `emitFile` from the repo-root files) writes both files into `dist/`. `cmp` against the repo root matches for both; the preview serves `/LICENSE` and `/THIRD_PARTY_NOTICES.md` with 200. CI (`ci.yml:44-48`) and deploy (`deploy.yml:51-55`) check both files and `TERMS AND CONDITIONS FOR USE`.
- [x] **SEC-2 closed.** Notices §7 holds the full Apache-2.0 text, byte-identical to `node_modules/wireit/LICENSE` (SHA-256 `cfc7749b…d30`, 202 lines, matching apache.org). §4(a) met.
- [x] **SEC-6 closed.** default-model bundling stated (line 17); CodeSmith LLC MIT notice in §6 (worker has 5 × 2022, 3 × 2023, matching); idealo "no NOTICE" recorded (line 203). Residual: SEC-13.
- [x] **SEC-11 closed.** Dev-only MPL-2.0 packages recorded as not distributed (notices §5).
- [x] H1 re-run: 104 runtime packages, same licence mix; only install script still `core-js@3.29.1` postinstall.

### 6.2 Deploy gates and other fixes (SEC-4, SEC-5, SEC-10)
- [x] **SEC-4 closed.** `workflow_dispatch` only, with `if: github.ref == 'refs/heads/main' || startsWith(github.ref, 'refs/tags/v')` (`deploy.yml:23`). Before upload, deploy runs `npm ci`, `npm ls @tensorflow/tfjs`, build, licence check, `npm audit --omit=dev --audit-level=high`, `npm test`, `npm run e2e`. Other controls hold (`contents: read`, Space-exists check, concurrency, `HF_TOKEN` only via `env`, `--delete="*"`, version smoke test). Residual: SEC-14.
- [x] **SEC-5 closed.** `readJpegSize` (`src/lib/upload.ts`) walks marker segments to the first SOFn (C0–CF except C4, C8, CC), skips fill/RST/TEM, stops at SOS/EOI, returns null on damage; `validateFile` reads 64 KB for JPEG; unparsable JPEGs still hit the decoded-size cap. Through the UI: SOF0 60000² (27 B) → "too many pixels" before decode; 30 KB APP1 then SOF2 50000² → "too many pixels" before decode; SOF after 69 KB of APPn → header not seen, decode fails ("can't be read", stub has no scan data). Unit tests pass.
- [x] **SEC-10 closed.** `fileStem` slices by code point; `UNSAFE` also covers U+00AD, U+061C, U+180E, U+2028/2029, U+2060–2064. Hostile file name still shown as literal text (0 injected elements, 0 dialogs).

### 6.3 Delta review since a66ff96 against decision SEC-3 (2026-12-07)
- **`src/enhance/bicubic.worker.ts`: condition 3 met.** No `fetch`, `importScripts`, dynamic `import()`, XHR, WebSocket, `sendBeacon`, `eval` or `Function(`; imports only `../lib/bicubic`, `../lib/image`, `./messages`. The built chunk is a self-contained 2,811-byte line with no URL literal. It made no request other than loading its own script. Served without a CSP header, so it is outside the meta CSP like the enhance worker.
- **F1/F2 for the bicubic worker.** `isBicubicRequest` checks type, integer id ≥ 0, positive integer width/height/scale, scale ≤ 8, input ≤ 25 MP, output ≤ 4096², `pixels instanceof ArrayBuffer` with `byteLength === w*h*4`. 13 hostile messages (null, string, wrong type, scale 9/0/1.5, negative width, short buffer, `Uint8Array`, output 8192² and 100000², string id, `__proto__.pixels`) all got `bicubic-error "malformed message"`, no crash or hang. Valid 2×2 ×2 → 4×4; 1024² ×4 → 4096². The client matches by id, checks sizes, `makeImage` checks length; errors reach the UI only via `TEXT.technicalDetails` + `textContent` (`main.ts:100`); cancel and pagehide terminate the worker.
- **`enhance.worker.ts` per-shape warmup (M1).** `tileShape` = `min(patchSize, side)` on validated dimensions; dummy ≤ patchSize² × 3, disposed in `finally`; abort during warmup posts `aborted`. No new network path. Measured: 40×30 input → `shapeWarmupMs` 2300 first, 0 on repeat; `numTensors` 24 after every job.
- **`client.ts` L3.** Wrong `done` buffer length → `EnhanceError`. OK.
- **Condition 1 (W-1..W-3).** `definitions.ts` and the worker's model-URL check unchanged since `a66ff96`; all model requests to `127.0.0.1:4173/models/...`.
- **Condition 2 (network guard).** All 13 e2e specs import `test` from `./helpers` (`networkGuard` fixture `auto: true`); the 3 a11y specs have `guardOrigin`; CI and deploy run `npm run e2e`. New evidence: a `fetch` from inside each worker to `127.0.0.1:4198` was seen by `page.on('request')`, so in Chromium the guard covers worker requests.
- **Condition 4 (docs wording).** No doc says the CSP protects a worker; `csp.md` §1.5 states the limit but names only the enhance worker (SEC-12).

### 6.4 Browser journey on f017aa1
Sample, Fast 2× (download), Fast 4×, a 40×30 PNG at 2× twice (bicubic worker ran each time), 9 hostile uploads, both docs pages. **46 requests, all GET, all to `127.0.0.1:4173`** (slim x2 and x4 models). 0 `securitypolicyviolation`, 0 CSP console messages, 0 dialogs. A1: each `dist/*.html` has one CSP meta, first in `<head>`, exact match; no inline scripts/styles/`on*=`. `npm audit --omit=dev`: 0 vulnerabilities. `npm ls @tensorflow/tfjs`: single 4.11.0.

### 6.5 Findings status
| ID | Severity | Status at f017aa1 | Owner if open |
|---|---|---|---|
| SEC-1 | High | **Closed** | — |
| SEC-2 | High | **Closed** | — |
| SEC-3 | Medium | Accepted with controls; conditions 1–4 verified for both workers | project-lead (revisit triggers) |
| SEC-4 | Medium | **Closed**; residual SEC-14 | — |
| SEC-5 | Low | **Closed** | — |
| SEC-6 | Low | **Closed**; residual SEC-13 | — |
| SEC-7 | Info | Deferred to v0.2 (decision 2026-12-07) | devops-release-engineer |
| SEC-8 | Info | Open (only needed if a worker CSP header ever exists) | qa-test-engineer |
| SEC-9 | Info | Open (actions on major tags, pip without hashes, unreachable CDN fallback in bundle) | devops-release-engineer (optional) |
| SEC-10 | Info | **Closed** | — |
| SEC-11 | Info | **Closed** | — |
| SEC-12 | Info | **New.** csp.md §1.5/§6 name only the enhance worker; the bicubic worker is also outside the meta CSP (covered by condition 3 and the network guard). | technical-writer |
| SEC-13 | Info | **New.** `THIRD_PARTY_NOTICES.md:21` names an old chunk hash; make the wording hash-independent. | research-analyst |
| SEC-14 | Info | **New.** Deploy accepts any `v*` tag, which could point off main (mitigated: deploy reruns all gates). | devops-release-engineer |

### 6.6 Release decision
**v0.1 is not blocked.** No High or Critical open; SEC-1/SEC-2 closed and checked in `dist/`, CI and deploy; the bicubic worker meets SEC-3 conditions 1–4; open items are Info. Conditions in force: (1) **E4 after the first deploy** — the Space contacts only its own origin; record response headers and variables; any other host is High and blocks. (2) SEC-3 controls stay; any new worker or dependency change triggers a delta review.

### 6.7 Not verified
- E4 on the deployed Space.
- Firefox/Safari worker CSP behaviour and guard coverage of worker requests.
- A real decodable JPEG decompression bomb.
- GitHub branch/tag protection for `main` and `v*` (repository setting).
- F4 tensor count on the enhance error path.

## 7. E4 post-deploy check (2026-12-08)

Reviewer: security-privacy-reviewer (Ines); written by the orchestrator from her report. Target: `https://digitalbuilder2026-superresolution.static.hf.space`, `/version.txt` = `aaf20944945c239cd04f73d356d86d76231fbb4f` (Space repo commit `4133f97`). The git-blob ETags of `index.html` (before Hugging Face's injection), `main-BEGNPmKZ.js`, `enhance.worker-Dybl54AM.js` and `bicubic.worker-Ckj4aFUB.js` match local `dist/`. Tools: `curl` (GET and HEAD, `--max-redirs 0`), headless Chromium 158 via `playwright-core` 1.63.0 (traces off), one sample run at 2× (default model, esrgan-slim) on the live Space. Input: Dana's live check, `docs/qa/test-results.md` "Live Space check (2026-12-08)", finding LIVE-1. User decision (2026-12-08): the LIVE-1 redirect is accepted as a documented exception to E4.

### 7.1 Requests and hosts
- [x] **Every file checked.** 25 files in `dist/`. 6 × `models/*/x*/group1-shard1of1.bin` → **302** to `https://us.aws.cdn.hf.co/xet-bridge-us/...`. 6 × `model.json` and all 13 other files → 200 from the Space origin. Cause: line 3 of the Space repo's `.gitattributes` (`*.bin filter=lfs`).
- [x] **Shard integrity.** After the redirect, all 6 shards match `docs/weights.lock` (SHA-256). The 302's `x-linked-etag` equals the lock hash. The CDN sends `access-control-allow-origin: *`.
- [x] **Redirect URL.** It carries only Hugging Face values: Xet path and hash, `user_id=public`, `X-Xet-Cas-Uid=public`, file name, content type, `Expires` (+1 h), a CloudFront `Policy` (resource and expiry, no IP condition), `Signature`, `Key-Pair-Id`, `Hash-Algorithm`, and an opaque `xip` value. Nothing user-derived.
- [x] **Browser run.** 10 requests, all GET: 9 to the Space origin, 1 to `us.aws.cdn.hf.co` (the shard, reached through the 302). The CDN request has no body, no cookies and no `Authorization`; `Origin` and `Referer` = Space origin. 0 CSP violations, 0 console messages. The `og:image` URL (`cdn-thumbnails.huggingface.co`) is not fetched.
- [x] **LIVE-1 within the exception's scope** (csp.md §1.6): only weight shards in `docs/weights.lock`, only by redirect from the Space origin, only to a host ending in `.hf.co`.

### 7.2 Which CSP applies (Dana's open question)
- [x] **HEAD vs GET.** `content-security-policy: default-src 'none'; sandbox` is sent on HEAD responses only (HTML pages, main bundle, both workers). GET responses, which browsers use, carry no CSP. Chromium's received headers for both worker scripts: no CSP.
- [x] **Worker probes.** `WebAssembly.compile` was blocked by CSP in the page and succeeded in both workers. The page `eval` probe is not counted: Playwright evaluates through the DevTools protocol.
- [x] **csp.md §1.5 holds on Hugging Face.** Both workers are unrestricted. §5's header question is partly answered: there is no CSP on GET, and whether we can configure one is unverified.
- [x] **W-2 still satisfied.** `isAllowedModelUrl` (`src/enhance/messages.ts:96-111`) accepts only the same-origin `model.json` URL. Shard URLs are relative entries in that file (`group1-shard1of1.bin`). tfjs `fetch` follows redirects by default. W-2 does not limit the host's redirect target, and is not meant to.

### 7.3 Response headers (E4 record)
`GET /` → 302 `location: /index.html` (same origin). `GET /index.html` → 200:

| Header | Value |
|---|---|
| `content-type` | `text/html` |
| `cross-origin-opener-policy` | `same-origin` |
| `referrer-policy` | `strict-origin-when-cross-origin` |
| `strict-transport-security` | `max-age=31536000` |
| `access-control-allow-origin` | `*` (`vary: Origin`) |
| `link` | `<https://huggingface.co/spaces/Digitalbuilder2026/superresolution>; rel="canonical"` |
| `x-powered-by` | `huggingface-moon` (served via CloudFront) |
| `content-security-policy` | **absent on GET**; `default-src 'none'; sandbox` on HEAD only |
| COEP, CORP, `x-content-type-options`, `x-frame-options`, `permissions-policy` | absent |

- **Served HTML differs from `dist/`.** On all three pages Hugging Face inserts `<script>window.huggingface={variables:{"SPACE_CREATOR_USER_ID":"…"}};</script>` as the first child of `<head>`, before the CSP meta, and appends `og:title`, `og:description`, `og:image`, `twitter:card` and `twitter:image` meta tags.
- [x] **G5 Space variables verified.** Only `SPACE_CREATOR_USER_ID` (public). No secrets.

### 7.4 e2e network guard
- [x] **Not affected.** `playwright.config.ts` targets `http://127.0.0.1:4173/` (`npm run preview`); the guard fails on any host other than `127.0.0.1:4173` (`tests/e2e/helpers.ts:10,27`). A temporary `vite preview` of the same `dist/` serves the shards with 200 and no redirect, with hashes matching the lock. The guard stays strict; `hf.co` must not be added to it.

### 7.5 Findings
| ID | Severity | Finding | Fix | Owner |
|---|---|---|---|---|
| SEC-15 | Info (accepted) | LIVE-1: the 6 weight shards are 302-redirected to `us.aws.cdn.hf.co`. GET only, no user data, bytes match `weights.lock`. Accepted by the user 2026-12-08 as an exception to E4, scoped in csp.md §1.6. | Record in csp.md §1.6 and `docs/decisions.md`; re-check the scope at every E4. | technical-writer (record), devops-release-engineer (E4 re-runs) |
| SEC-16 | Low | Hugging Face inserts an inline `<script>` before the CSP meta on every page, so it runs outside the meta CSP, including on the `script-src 'none'` docs pages. It sets only public Space variables. A1's "first in `<head>`" holds for `dist/`, not for the served page. | Accept as a platform behaviour; never put secrets in Space variables; record in csp.md §1.4. | project-lead (accept), technical-writer (record) |
| SEC-17 | Low | The live `how-it-works.html` says model files "come from the same site as the page", which is inaccurate since LIVE-1. A fix is uncommitted in the working tree. The image claim is still true. | Commit the copy fix and redeploy. | technical-writer, devops-release-engineer |
| SEC-18 | Info | The deploy smoke test checks `version.txt` and the HTML only, so it cannot catch a new host. | Optional: a post-deploy check that allows the Space origin plus `.bin` redirects to `*.hf.co` and fails on anything else. | devops-release-engineer (optional) |

> Orchestrator note: the SEC-17 copy fix was committed in `c7c62bd` (2026-12-08); it goes live with the next deploy.

### 7.6 E4 verdict
**NOT BLOCKED.** E4 passes with the LIVE-1 exception. The live Space contacts only its own origin and, for the 6 weight shards only, `us.aws.cdn.hf.co` by redirect. No request carries user data, there are no non-GET requests and no CSP violations, and the response headers and Space variables are recorded. No High or Critical finding is open. SEC-16 needs Project Lead acceptance; SEC-17 should ship with the next deploy.

### 7.7 Not verified
- Redirect hosts from other regions: tested from one US egress only (`x-hf-cdn-pop: aws-us-east-1`).
- The meaning of the `xip` parameter (opaque, undocumented).
- Whether a static Space can send our own CSP header.
- Firefox and Safari.
- Models other than esrgan-slim 2× in the browser (all 12 model files were checked with curl).
- Hugging Face's machine-readable host list (`huggingface.co/.well-known/meta.json`) was not fetched.
