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
short_description: Enhance pixelated or blurry images in your browser
---
```
Licence: the Spaces config reference does not list a `license:` key; state the MIT licence in the README body instead.

## Facts to rely on
- A static Space serves files as-is; `index.html` at the root (or `app_file`). No server code. The only configurable response headers are cross-origin isolation ones via the `custom_headers` front-matter key (COEP, COOP, CORP); there is no way to set a CSP header, so the CSP goes in a `<meta>` tag.
- `hf upload` sends files over HTTP and needs no local git or git-lfs.
- Public Space = anyone with the link can use it; the paid account is only needed later for a GPU Gradio Space (e.g. Real-ESRGAN fallback).
- Deploy via `hf upload` (huggingface_hub 2.6.0 installs only `hf`; there is no `huggingface-cli`) from CI (see `github-actions-cicd`), not manual web uploads.
- Check the deployed URL `https://digitalbuilder2026-superresolution.static.hf.space` (static Spaces are served from `<owner>-<space>.static.hf.space`; the Hub API `GET /api/spaces/<owner>/<space>` `host` field is authoritative, retrieved 2026-12-08; the plain `.hf.space` form 404s for static Spaces) after every deploy (smoke test: page loads, enhance 2× works).
