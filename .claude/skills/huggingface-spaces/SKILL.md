---
name: huggingface-spaces
description: "Hosting this app on a public static Hugging Face Space: Space README front-matter, static SDK, file limits, LFS, custom domain and monitoring. Use when creating, configuring or deploying the Space."
---
# Hugging Face Hub & Spaces

## Space config
Space `Digitalbuilder2026/superresolution`, SDK **static** (free CPU hardware is irrelevant — inference runs in the visitor's browser). Root `README.md` front-matter:
```yaml
---
title: SuperResolution
emoji: 🔍
colorFrom: indigo
colorTo: blue
sdk: static
app_file: index.html
pinned: false
license: mit
short_description: Enhance pixelated or blurry images in your browser
---
```
## Facts to rely on
- A static Space serves files as-is; `index.html` at the root (or `app_file`). No server code, no custom HTTP headers.
- Files > 10 MB must go through Git LFS (`huggingface-cli upload` handles this automatically).
- Public Space = anyone with the link can use it; the paid account is only needed later for a GPU Gradio Space (e.g. Real-ESRGAN fallback).
- Deploy via `huggingface-cli upload` from CI (see `github-actions-cicd`), not manual web uploads.
- Check the deployed URL `https://digitalbuilder2026-superresolution.static.hf.space` after every deploy (smoke test: page loads, enhance 2× works).
