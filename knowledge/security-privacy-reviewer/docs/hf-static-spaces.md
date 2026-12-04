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
