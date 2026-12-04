# Space direct URL (public URL format)
Source: https://huggingface.co/docs/hub/spaces-embed
Retrieved: 2026-12-04
Applies to: Hugging Face Hub docs (main, as served on 2026-12-04)

## Key points
- Quote: "This URL is of the form: `https://<space-subdomain>.hf.space`". The docs' example:
  Space `NimaBoscarino/hotdog-gradio` → `https://nimaboscarino-hotdog-gradio.hf.space` (owner and
  name lowercased, joined by `-`).
- The subdomain "only changes if you move or rename your Space". The Space "is always served from the
  root of this subdomain".
- The exact URL is shown in the Space's options menu ("Embed this Space").
- Embedding needs visibility **public** or **protected** (protected keeps the source private but the
  embed URL public).
- The Hub page of a Space is `https://huggingface.co/spaces/<owner>/<name>` (the iframe wrapper).

## What this means for SuperResolution
- Following the documented pattern, the app URL would be
  `https://digitalbuilder2026-superresolution.hf.space`, and the Hub page is
  `https://huggingface.co/spaces/Digitalbuilder2026/superresolution`.
- **Contradiction or unverified difference with the project skill `huggingface-spaces`**: it says
  `https://digitalbuilder2026-superresolution.static.hf.space`. The `.static.hf.space` host appears in
  none of the pages fetched for this note. Static Spaces may indeed be served from such a host, but
  that was not verified. Before writing the smoke-test URL into `deploy.yml`, copy the real URL from
  the Space's "Embed this Space" menu once the user has created it, and store it as a workflow `env`
  value (`SPACE_URL`).
- Because the app is served from the subdomain root, `base: './'` in Vite is still the safe choice (it
  also works inside the `huggingface.co/spaces/...` iframe).
