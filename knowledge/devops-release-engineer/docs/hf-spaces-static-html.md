# Static HTML Spaces
Source: https://huggingface.co/docs/hub/spaces-sdks-static
Retrieved: 2026-12-04
Applies to: Hugging Face Hub docs (main, as served on 2026-12-04)

## Key points
- Set `sdk: static` in the YAML block at the top of the Space's `README.md` and put the page in
  `index.html`.
- Quote: static Spaces "are served directly without running on compute", so "creating them never
  requires a paid plan".
- **Optional build on HF**: `app_build_command` (e.g. `npm run build`) + `app_file` (e.g.
  `dist/index.html`). The build runs automatically on each update, and its output is stored in a special
  `refs/convert/build` ref that the Space serves.
- **Space variables**: custom env vars (and OAuth client info, if enabled) are exposed to JavaScript as
  `window.huggingface.variables.<NAME>`.

## What this means for SuperResolution
- We **build in GitHub Actions** and upload the finished `dist/` (with `index.html` at the Space root).
  So we do **not** set `app_build_command`, and `app_file: index.html` points at the uploaded root file.
  Reasons: tests gate the deploy, the build uses our lockfile (`npm ci`) and pinned tfjs 4.11.0, and
  the result is the same artefact CI tested.
- The alternative (HF-side `app_build_command`) would push sources instead of `dist/` and build
  outside our CI gates. Don't use it unless the Project Lead decides otherwise.
- No compute and no server: this matches the browser-only inference design.
- Don't put anything secret in Space variables. They are readable by any visitor's JavaScript.
