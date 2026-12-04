# Example: findings report for a proposed CSP <meta> tag

## Context
Reviewed artefact: the CSP proposed in `.claude/skills/upload-validation-security/SKILL.md`, to be placed in `index.html`:
```html
<meta http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' https://cdn.jsdelivr.net; img-src 'self' blob: data:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'">
```
At review time (2026-12-04) the repo has no `index.html` or `src/`, so this is a **desk review of the policy text**. Nothing was run in a browser.

References: knowledge/security-privacy-reviewer/docs/mdn-csp-guide-meta-delivery.md, mdn-csp-directive-reference.md, hf-static-spaces.md.

## Verified
Not run. No build exists yet. The checks to run once one exists are listed in the "Verification plan" section below. This example shows how to write findings honestly when the evidence is documentation, not execution.

## Findings
| ID | Severity | Finding | Evidence | Recommended fix | Owner |
|---|---|---|---|---|---|
| CSP-1 | Low | `base-uri` and `form-action` are absent. MDN classes them as document and navigation directives, so `default-src 'self'` does not cover them. An injected `<base>` tag could redirect relative script URLs. | MDN CSP reference (directive groups); `default-src` is a fallback for fetch directives only | Add `base-uri 'self'; form-action 'self'` | frontend-engineer |
| CSP-2 | Low | Clickjacking protection cannot be set. MDN: `frame-ancestors` "is not supported in the `<meta>` element", and without it embedding is allowed. The app has no state-changing or authenticated actions, so the impact is low. | MDN frame-ancestors page | Accept the risk in `docs/decisions.md`. Do **not** add `frame-ancestors` to the meta tag (it is ignored there). Do not set `'none'` through any future header without first testing how the Space page embeds the app. | project-lead (accept), technical-writer (record) |
| CSP-3 | Low | `style-src 'unsafe-inline'` lets injected `style` attributes and `<style>` elements run. This is a lower risk than scripts, but it enables CSS-based UI redress. | policy text | Keep it if the compare slider needs inline styles set from JS (CSSOM `el.style.x = ...`; check whether CSP even blocks those in target browsers). Otherwise drop it. Re-review after the build. | frontend-engineer |
| CSP-4 | Info | `worker-src 'self' blob:`: `blob:` is only needed if workers are built from Blob URLs. A Vite module worker (`new Worker(new URL(...), {type:'module'})`) is served from `'self'`. | policy text | Drop `blob:` from `worker-src` unless the browser-performance-engineer confirms a Blob worker | browser-performance-engineer |
| CSP-5 | Info | Add `object-src 'none'` for clarity. It already falls back to `default-src 'self'`, and the app has no plugins. | MDN reference | Add `object-src 'none'` | frontend-engineer |
| CSP-6 | Info (privacy) | `connect-src` allows exactly one third party (`cdn.jsdelivr.net`), which is the core of the "image never leaves your device" claim. jsDelivr still sees each visitor's IP and which model was fetched. The UpscalerJS unpkg fallback is blocked, which is correct for privacy, but loading fails if jsDelivr is down. | policy text; model-weight-hosting skill | Keep it. Add one help-text sentence saying model files are downloaded from jsDelivr. Confirm the fallback behaviour is acceptable. | technical-writer (copy), cv-ml-engineer (fallback) |
| CSP-7 | Pass | `script-src` has no `'unsafe-eval'` and no `'unsafe-inline'`. `'wasm-unsafe-eval'` is the narrow keyword the tfjs WASM backend needs. | MDN: "much safer alternative to `'unsafe-eval'`" | none | none |

Recommended policy after the fixes (pending CSP-3 and CSP-4 confirmation):
```
default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self' https://cdn.jsdelivr.net; img-src 'self' blob: data:; worker-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; form-action 'self'
```

## Verification plan (to run once `dist/` exists)
1. `grep -c 'Content-Security-Policy' dist/index.html` should give 1, which confirms the meta tag survives the Vite build.
2. Open the deployed Space with DevTools open and run slim, medium and maxim enhancements. The Console must show no CSP violations. The Network tab must show only same-origin requests and `cdn.jsdelivr.net/npm/@upscalerjs/...@<pinned version>/...`, with no POST requests.
3. Inspect the document response headers of the Space to settle whether custom headers are possible. This is unverified per hf-static-spaces.md.
4. Have the qa-test-engineer add a Playwright test that fails on any request whose host is outside {same origin, cdn.jsdelivr.net}.

Release decision: **not blocked.** No high or critical findings. CSP-1 to CSP-5 are hardening items for the next frontend PR.
