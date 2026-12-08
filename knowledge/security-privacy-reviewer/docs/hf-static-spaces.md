# Hugging Face static HTML Spaces
Source: https://huggingface.co/docs/hub/spaces-sdks-static
Retrieved: 2026-12-04
Applies to: Hugging Face Hub docs, the live version on the retrieval date

## Key points
- You get a static Space by setting `sdk: static` in the YAML front-matter of the Space README.md. HTML is served from `index.html`.
- Static Spaces "are served directly without running on compute". There is no server-side code of yours, so there is no server-side inference and no upload endpoint unless you add a third-party one.
- An optional build step: `app_build_command` (for example `npm run build`) and `app_file` (for example `dist/index.html`). The build output is stored in a `refs/convert/build` ref.
- Space variables, and OAuth client info if OAuth is enabled, are exposed to page JavaScript as `window.huggingface.variables`.
- **The page does not document custom HTTP response headers.** It neither offers them nor rules them out.

## What this means for SuperResolution
- Our deploy uploads a prebuilt `dist/` (see the github-actions-cicd skill), so `app_build_command` should be absent. If anyone adds it, the Space builds from source on HF's side. Review that as a supply-chain change, because the build would no longer happen in CI with `npm ci` and audit.
- Anything in Space variables becomes readable by every visitor through `window.huggingface.variables`. Never put a token or secret there. `HF_TOKEN` belongs only in GitHub Actions secrets.
- The team's assumption that "Spaces don't allow custom headers", which is why we use a meta CSP, is **not confirmed by this page**. Treat it as unverified. Confirm by inspecting the response headers of the deployed Space (DevTools Network, document request) before stating it in docs. Either way the meta CSP stays.
- "Your image never leaves your device" holds as long as the page makes no network requests other than same-origin assets and jsDelivr weights. Verify this on the deployed Space, not only on localhost.

## Observed behaviour (not documented), 2026-12-08
Source: `docs/security/review-v0.1.md` section 7 (our own measurements on the live Space `https://digitalbuilder2026-superresolution.static.hf.space`, curl and Chromium 158). Retrieved: 2026-12-08. The Hugging Face page above does not describe any of this. It may change without notice, so re-check at each E4 run.
- **CSP header on HEAD only.** Static Spaces send `content-security-policy: default-src 'none'; sandbox` on HEAD responses. They never send it on GET. Browsers load pages and workers with GET, so no CSP header applies to them. Do not read the header from `curl -I` as the policy the browser enforces.
- **Injected script and meta tags.** The served HTML gets an inline `<script>window.huggingface={variables:{...}}</script>` as the first child of `<head>`, before our CSP meta, plus `og:` and `twitter:` meta tags. That script runs outside our meta CSP. Space variables are readable by every visitor, so they must never hold secrets.
- **Weight files are redirected.** `.bin` files are LFS/Xet-tracked by the Space's `.gitattributes` (`*.bin filter=lfs diff=lfs merge=lfs -text`). The Space answers a GET for them with a 302 to `us.aws.cdn.hf.co`. `.json` and other files are served from the Space origin with 200. See `hf-download-hosts.md` for the documented hosts.
