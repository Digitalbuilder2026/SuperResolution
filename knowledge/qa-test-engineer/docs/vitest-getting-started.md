# Vitest getting started (install, write, run)
Source: https://vitest.dev/guide/
Retrieved: 2026-12-04
Applies to: Vitest docs as published on 2026-12-04 (current major; cross-checked locally with vitest 5.1.2 on Node 22.23.5)

## Key points
- Install as a dev dependency: `npm install -D vitest`. `npx vitest` also works, but the docs recommend a copy in `package.json`.
- Requirements stated on the page: "Vitest requires Vite >=v6.4.0 and Node >=v22.12.0".
- Test files are picked up by name: by default they "must contain `.test.` or `.spec.` in their file name".
- Basic shape: `import { expect, test } from 'vitest'`, then `test('name', () => { expect(x).toBe(y) })`.
- `vitest` (the default `test` script) runs in watch mode; `vitest run` runs once without watching, which is what CI needs. Extra flags such as `--reporter` and `--coverage` exist; the full list is in `npx vitest --help` / the CLI guide.
- Vitest reads `vite.config.*` by default, so Vite plugins and config apply to tests; a separate `vitest.config.*` is possible for test-only settings.
- Vitest and integrations may write artifacts to a `.vitest/` directory; the docs recommend adding it to `.gitignore`.

## What this means for SuperResolution
- Our `test` script is `vitest run` (one-shot), matching the docs' advice for non-watch runs. Unit tests live in `tests/` as `*.test.ts`.
- **Node version risk:** the `github-actions-cicd` skill says CI uses `setup-node 20`, but current Vitest needs Node >= 22.12. CI must use Node 22 (or a Vitest major that still supports 20 must be pinned). Flagged to devops-release-engineer.
- The Vite version we pick must be >= 6.4 for current Vitest.
- `metrics.ts` is a pure function, so it can be unit-tested in the default Node environment without jsdom (see `../examples/01-psnr-unit-test-vitest.md`).
- Add `.vitest/` to `.gitignore` when the app is scaffolded.
