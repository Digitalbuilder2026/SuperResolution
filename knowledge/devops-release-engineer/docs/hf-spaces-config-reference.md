# Spaces configuration reference (README front-matter)
Source: https://huggingface.co/docs/hub/spaces-config-reference
Retrieved: 2026-12-04
Applies to: Hugging Face Hub docs (main, as served on 2026-12-04)

Spaces are configured by the YAML block at the top of the **root `README.md`** of the Space repo.

## Keys relevant to a static Space
| Key | Type | Notes |
|---|---|---|
| `title` | string | Display title |
| `emoji` | string | Emoji characters only |
| `colorFrom` / `colorTo` | string | Thumbnail gradient: red, yellow, green, blue, indigo, purple, pink, gray |
| `sdk` | string | `gradio`, `docker` or `static` |
| `app_file` | string | Main file, relative to repo root (for static: the HTML file) |
| `app_build_command` | string | Static only: command run in a Job on each update; output stored in `refs/convert/build` |
| `fullWidth` | boolean | Full-width vs fixed-width column in the iframe; default `true` |
| `header` | string | `mini` or `default` |
| `short_description` | string | Shown on the Space thumbnail |
| `tags` | list | Free-form terms |
| `thumbnail` | string | URL of a custom social-sharing thumbnail |
| `pinned` | boolean | Keep on top of the profile |
| `disable_embedding` | boolean | Default `false` (embedding allowed) |
| `custom_headers` | dict | **Only** COEP, COOP and CORP headers allowed; all names/values lowercase |

Not for static Spaces: `python_version`, `sdk_version` (Gradio), `app_port` (Docker), `base_path`
(quote: "For static Spaces, use `app_file` instead."), and `suggested_hardware` / `suggested_storage`
(persistent storage is noted as no longer available).

`license` is **not** listed on this page. It is general repo-card metadata, and its effect on Spaces
was not verified in this session.

## What this means for SuperResolution
- Minimal valid front-matter: `title`, `emoji`, `colorFrom`, `colorTo`, `sdk: static`,
  `app_file: index.html`, `pinned`, `short_description`. All of these are documented keys.
- **Contradiction with the project skill `huggingface-spaces`**: it says "no custom HTTP headers".
  The reference allows `custom_headers` for the three cross-origin isolation headers (COEP, COOP, CORP),
  for example to enable `SharedArrayBuffer`. Other headers (CSP, cache-control) are still not
  configurable, so CSP must stay a `<meta>` tag. COEP `require-corp` would also require cross-origin
  resources (e.g. jsDelivr model weights) to be served with CORP/CORS, so it needs
  browser-performance + security review before use.
- Keep `disable_embedding` at the default unless security review asks otherwise.
