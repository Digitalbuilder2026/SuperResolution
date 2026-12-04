# CSP directive reference: wasm-unsafe-eval, worker/connect-src, frame-ancestors in <meta>
Source: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy
Also fetched: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors
Retrieved: 2026-12-04
Applies to: MDN Web Docs, the live version on the retrieval date (the frame-ancestors page was last modified on 2026-08-27)

## Key points
- `'wasm-unsafe-eval'`: "By default, if a CSP contains a `default-src` or a `script-src` directive, then a page won't be allowed to compile WebAssembly using functions like `WebAssembly.compileStreaming()`." This keyword lifts that block. MDN calls it "a much safer alternative to `'unsafe-eval'`, since it does not enable general eval".
- `connect-src` "Restricts the URLs which can be loaded using script interfaces", which covers fetch and XHR, and so covers model-weight downloads.
- `worker-src` sets the valid sources for Worker, SharedWorker and ServiceWorker scripts.
- `object-src` controls `<object>` and `<embed>`.
- MDN groups `base-uri` and `sandbox` as **document** directives, and `form-action` and `frame-ancestors` as **navigation** directives. None of them are fetch directives, so `default-src` does not cover them. You must set them explicitly.
- `frame-ancestors`: "This directive is not supported in the `<meta>` element." Also, "`default-src` fallback: No. Not setting this allows anything."
- `report-to` is replacing `report-uri`. Reporting needs an endpoint, and a static Space has none.
- MDN's example meta delivery: `<meta http-equiv="Content-Security-Policy" content="default-src https:" />`.

## What this means for SuperResolution
- `script-src 'self' 'wasm-unsafe-eval'` is the correct minimum for the tfjs WASM backend. Flag any `'unsafe-eval'` as a finding.
- `connect-src 'self' https://cdn.jsdelivr.net` is what blocks image exfiltration by script. Any other host in `connect-src` must be justified, because it would make "your image never leaves your device" impossible to verify by inspection. Note that UpscalerJS falls back to unpkg, which this CSP blocks. That is a functional choice for the CV/ML engineer to confirm, not a security problem.
- Add `base-uri 'self'`, `form-action 'self'` and `object-src 'none'` explicitly, because `default-src` does not cover the first two.
- A meta tag cannot set clickjacking protection. Record this as an accepted risk. The app has no authenticated or state-changing actions, so the impact is low. Do not try to put `frame-ancestors` in the meta tag: browsers ignore it there.
