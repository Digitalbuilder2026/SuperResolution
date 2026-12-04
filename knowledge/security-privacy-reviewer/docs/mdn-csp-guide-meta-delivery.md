# Content Security Policy guide (delivery via <meta>, fallbacks, eval)
Source: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP
Retrieved: 2026-12-04
Applies to: MDN Web Docs, the live version on the retrieval date (CSP Level 3, as browsers currently implement it)

## Key points
- The usual way to deliver a CSP is the `Content-Security-Policy` response header, and MDN says it "should be set on all responses to all requests, not just the main document."
- It can also be set with `<meta http-equiv="Content-Security-Policy">`. This is "a useful option for ... a client-side-rendered single page app which has only static resources", "However, this option does not support all CSP features."
- "a report-only policy cannot be delivered in a `<meta>` element", so `Content-Security-Policy-Report-Only` needs a header.
- `default-src` "sets a fallback policy for all resources whose directives are not explicitly listed". It is a fallback for **fetch** directives only.
- If a CSP contains `default-src` or `script-src`, then `eval()` and similar APIs are blocked. MDN says "developers should avoid `unsafe-eval`".
- "Setting a CSP is not an alternative to sanitizing input." MDN names `Element.innerHTML` and `Document.write()` as injection sinks.
- For script control, MDN recommends a "Strict CSP" based on nonces or hashes. If a directive contains a nonce or hash, browsers ignore `unsafe-inline`.
- `frame-ancestors` is the clickjacking control, and MDN recommends `'none'` "Unless you need your site to be embeddable".

## What this means for SuperResolution
- A static Space build has only static resources, so the meta-tag CSP is the right delivery method. Reviews must still list the features a meta tag cannot provide: report-only mode, and `frame-ancestors` (see mdn-csp-directive-reference.md).
- The policy covers only the document that contains the meta tag. Check that the built `dist/index.html` has it, not only the dev `index.html`.
- Never accept `'unsafe-eval'` in `script-src`. tfjs WASM needs only `'wasm-unsafe-eval'`.
- File names must never reach `innerHTML`, even with a CSP in place. A CSP is a second layer of defence, not a replacement for safe DOM writes.
