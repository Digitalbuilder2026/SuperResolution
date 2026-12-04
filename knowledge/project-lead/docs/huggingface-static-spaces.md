# Hugging Face static HTML Spaces
Source: https://huggingface.co/docs/hub/spaces-sdks-static
Retrieved: 2026-12-04
Applies to: Space Digitalbuilder2026/superresolution, `sdk: static`

## What the page says
- Set `sdk: static` in the YAML block at the top of the Space `README.md`; put the HTML in `index.html`.
- "Static Spaces are free for everyone: they are served directly without running on compute", so unlike Gradio and Docker Spaces they never need a paid plan.
- **Optional build step**: add `app_build_command` (e.g. `npm run build`) and `app_file` (e.g. `dist/index.html`) to the YAML. The build "runs automatically when your Space is updated"; output is stored in a special `refs/convert/build` ref.
- Space variables (and OAuth info if enabled) are available in JavaScript as `window.huggingface.variables`.

## What this means for SuperResolution
- The "publicly deployed, no server" requirement is satisfied by design: no compute, so **all inference must run in the visitor's browser** (UpscalerJS + tfjs 4.11.0). No server-side fallback exists on this Space type.
- Two deploy options exist: (a) CI builds `dist/` and uploads it (our current plan, devops-release-engineer), or (b) the Space builds itself with `app_build_command`. Option (b) would move the build off our CI and its test gate, so I keep (a) unless the devops engineer brings a reason; any switch is a decision record.
- Do not put secrets in Space variables: they are readable from the page's JavaScript.
- The page does not mention response headers; our assumption "no custom HTTP headers" (huggingface-spaces skill) is not confirmed by this page and is a research-analyst question if it matters (e.g. for cross-origin isolation).
