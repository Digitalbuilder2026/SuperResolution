---
name: model-weight-hosting
description: "Where model weights are served from (jsDelivr CDN default vs self-hosted in the Space or a HF model repo), caching, and size budgets per model. Use when changing how or where models load, or diagnosing slow first runs."
---
# Model-weight hosting & caching

## Sizes (per scale)
slim ≈ 0.9 MB · medium ≈ 2.8 MB · thick ≈ 28 MB · maxim-deblurring ≈ 112 MB (22 shards).

## Options
1. **Default — jsDelivr**: UpscalerJS fetches `https://cdn.jsdelivr.net/npm/<pkg>@<version>/models/...` (unpkg fallback). Zero setup; version-pinned; needs `connect-src https://cdn.jsdelivr.net` in CSP.
2. **Self-host in the Space**: copy `node_modules/@upscalerjs/<model>/models/` into `public/models/<model>/` at build time and pass a model definition with `path` pointing there. Large shards go via LFS.
3. **HF model repo** (`Digitalbuilder2026/superresolution-weights`): best for big custom weights; load by URL `https://huggingface.co/<repo>/resolve/main/...` (CORS allowed).

## Rules
- Start with option 1; move to 2 if CDN reliability or privacy reviews require it.
- Show download size before first use of thick/maxim; let users opt in.
- Browser HTTP cache handles repeat visits; optionally cache in Cache Storage with a version key.
- Record hashes of self-hosted shards in `docs/weights.lock`.
