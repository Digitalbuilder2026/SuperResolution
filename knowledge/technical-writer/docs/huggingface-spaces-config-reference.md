# Spaces configuration reference (Hugging Face Hub docs)
Source: https://huggingface.co/docs/hub/spaces-config-reference
Retrieved: 2026-12-04
Applies to: Hugging Face Hub documentation, Spaces config reference as published on the retrieval date (the page shows no version number)

## Key points
- A Space is configured by the YAML block at the top of `README.md` in the root of the Space repository.
- Fields relevant to a static site:
  - `title` (string): display title.
  - `emoji` (string): a single emoji.
  - `colorFrom`, `colorTo`: thumbnail gradient; allowed values are red, yellow, green, blue, indigo, purple, pink, gray.
  - `sdk`: one of `gradio`, `docker` or `static`.
  - `app_file`: path to the main file, relative to the repo root. For static Spaces this is the HTML file.
  - `app_build_command`: for static Spaces, a command run first to build the HTML (example given: `npm run build`), used together with `app_file: dist/index.html`. The build runs in a Job and its output is stored in `refs/convert/build`.
  - `short_description`: shown on the Space thumbnail.
  - `tags`: list of terms describing the Space.
  - `models`, `datasets`: Hub IDs used by the Space; parsed from code if not given.
  - `pinned`, `fullWidth`, `header` (`mini` or `default`), `thumbnail`, `disable_embedding`.
  - `custom_headers`: only COEP, COOP and CORP are allowed, all lowercase. Can enable cross-origin isolation (for example `SharedArrayBuffer`).
- The page does **not** list a `license` field. (Licence metadata in Hub README front-matter is covered on other Hub pages that we did not fetch; check before relying on it.)

## What this means for SuperResolution
- The Space README front-matter is owned by `devops-release-engineer`; the technical writer owns the prose under it. Minimum front-matter for our static Space: `title`, `emoji`, `colorFrom`, `colorTo`, `sdk: static`, `app_file`, `short_description`.
- Two deploy options exist: upload a prebuilt `dist/` with `app_file: index.html`, or let the Hub build with `app_build_command: npm run build` and `app_file: dist/index.html`. Which one we use is a DevOps decision; the README text must match it.
- `short_description` is user-facing copy and should follow our voice rules: plain, sentence case, no hype. Example: "Enhance small or blurry images in your browser. Nothing is uploaded."
- Our models load from npm/CDN, not from Hub model repos, so `models:` stays empty unless that changes. Don't list model IDs that the Space doesn't use.
- Our team skill says the Space front-matter `license:` should be MIT. This fetched page does not document that field, so verify it against the Hub model/repo card docs before the release.
- If the performance engineer needs `SharedArrayBuffer` (for example for multithreaded WASM), `custom_headers` is the documented way; mention it in the README "How it works" only once it is actually set.
