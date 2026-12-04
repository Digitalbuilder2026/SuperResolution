# Example: Space `README.md` (front-matter for a static Space)

Proposed repo location: `space/README.md`. `deploy.yml` copies it to `dist/README.md`, so it becomes
the **root** README of the Space repo (the only place Spaces read config from). The GitHub project
`README.md` stays separate.

Keys checked against `docs/hf-spaces-config-reference.md`: `title`, `emoji`, `colorFrom`/`colorTo`
(allowed values: red, yellow, green, blue, indigo, purple, pink, gray), `sdk: static`,
`app_file: index.html` (we upload the built root, so no `app_build_command`), `pinned`,
`short_description`. `license` is not on the Spaces config reference page. It's kept from the
`huggingface-spaces` skill as repo-card metadata, but its effect wasn't verified.
`custom_headers` is deliberately left out (COEP/COOP/CORP only. It needs perf + security review first).

```markdown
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

# SuperResolution

Enhance pixelated or blurry images with AI, entirely in your browser
(UpscalerJS + TensorFlow.js). Your image never leaves your device.

Source code: https://github.com/Digitalbuilder2026/SuperResolution
```

## Verified
Run on 2026-12-04 with PyYAML 6.0.4 in the scratch venv (file at
`/tmp/claude-0/s/384962249436/scratchpad/knowledge-work/devops-release-engineer/ex/README.md`):
```
README.md front-matter OK: {'title': 'SuperResolution', 'emoji': '🔍', 'colorFrom': 'indigo', 'colorTo': 'blue', 'sdk': 'static', 'app_file': 'index.html', 'pinned': False, 'license': 'mit', 'short_description': 'Enhance pixelated or blurry images in your browser'}
keys not in config reference: ['license']
```
Not verified: how the Hub renders this card. Nothing was uploaded.
