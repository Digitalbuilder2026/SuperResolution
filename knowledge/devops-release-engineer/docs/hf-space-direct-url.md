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
- **Correction (2026-12-08):** the documented `<owner>-<space>.hf.space` form does NOT serve static
  Spaces. Evidence: `GET https://huggingface.co/api/spaces/Digitalbuilder2026/superresolution`
  (retrieved 2026-12-08) returned `sdk: static`, `private: false`, `runtime.stage: RUNNING` and
  `host: https://digitalbuilder2026-superresolution.static.hf.space`. Polling the `.hf.space` form gave
  20x `curl: (22) 404` on `/version.txt` although the file was in the Space repo (deploy run #2).
- The app URL is `https://digitalbuilder2026-superresolution.static.hf.space` (static Spaces:
  `<owner>-<space>.static.hf.space`). The Hub page is
  `https://huggingface.co/spaces/Digitalbuilder2026/superresolution`.
- The Hub API `host` field is the authoritative source and needs no token for a public Space.
  `deploy.yml` resolves it before polling and keeps `SPACE_URL` as a fallback only.
- The skill `huggingface-spaces` was right about `.static.hf.space`; the docs page above only
  documents the generic (non-static) pattern.
- Because the app is served from the subdomain root, `base: './'` in Vite is still the safe choice (it
  also works inside the `huggingface.co/spaces/...` iframe).
