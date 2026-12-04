---
name: dependency-supply-chain
description: "Dependency and supply-chain hygiene: exact version pins (tfjs 4.11.0), lockfile, npm audit, update policy, CDN integrity for model weights. Use when adding, updating or auditing packages."
---
# Dependency & supply-chain management

## Pins (exact, from package.json)
`@tensorflow/tfjs 4.11.0`, `upscaler 1.0.0`, `@upscalerjs/esrgan-slim|medium|thick 1.0.0`, `@upscalerjs/maxim-deblurring 0.1.0`. UpscalerJS requires tfjs `~4.11.0`; do not upgrade tfjs independently.

## Rules
- Install with `npm i --save-exact`; commit `package-lock.json`; CI uses `npm ci`.
- `npm ls @tensorflow/tfjs` must show exactly one version.
- `npm audit --omit=dev` in CI; high/critical in runtime deps blocks release.
- New dependency checklist: maintained (release < 2 yrs or stable), licence OK, size impact, no install scripts unless needed.
- Model weights fetched from jsDelivr are pinned by version in the URL; if self-hosting, record SHA-256 of each shard in `docs/weights.lock`.
- Dependabot/Renovate PRs: grouped monthly; tfjs/upscaler group requires manual approval.
