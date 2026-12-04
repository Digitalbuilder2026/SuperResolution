---
name: open-source-licensing
description: "License compliance for libraries, model weights, training data and sample images used in the app; attribution file. Use when adding a dependency, model, dataset or sample image, or preparing a release."
---
# Open-source licensing

## Current inventory (verify on every addition)
| Component | License |
|---|---|
| upscaler, @upscalerjs/* models | MIT |
| @tensorflow/tfjs | Apache-2.0 |
| Vite, Vitest, Playwright | MIT / Apache-2.0 |
| ESRGAN / MAXIM papers | cite in report (academic attribution) |

## Rules
- Only permissive licences (MIT, Apache-2.0, BSD, ISC, **BlueOak-1.0.0**, approved 2026-12-04 for `graceful-fs` via `upscaler > wireit`) without approval. GPL/AGPL/non-commercial (e.g. some face-restoration weights) ⇒ Project Lead decision.
- Model weights have their own terms — check the model card / repo, not just the npm package.
- Sample/fixture images: own photos, generated, or CC0 only; record source in `docs/assets-sources.md`.
- Maintain `THIRD_PARTY_NOTICES.md`; regenerate with `npx license-checker --production --summary` before each release.
- Hugging Face Space README front-matter `license:` field = project licence (MIT).
