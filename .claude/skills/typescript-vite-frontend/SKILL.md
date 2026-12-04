---
name: typescript-vite-frontend
description: "Project conventions for the Vite + TypeScript web app: layout, scripts, strict TS, static build for a Hugging Face Space. Use when creating or editing app source files, build config, or npm scripts."
---
# TypeScript + Vite frontend

## Stack
Vite (vanilla-ts template, no framework unless the Project Lead approves one), TypeScript `strict: true`, plain CSS with custom properties. Build output `dist/` is a static site.

## Layout
```
index.html
src/main.ts            app bootstrap, UI wiring
src/ui/                upload, mode/scale picker, compare slider, export
src/enhance/           upscaler wrapper, model registry, worker entry
src/lib/metrics.ts     PSNR/SSIM (pure)
src/lib/image.ts       decode, resize, export
tests/                 vitest unit tests; e2e/ Playwright
public/                static assets (favicon, sample images)
```

## Scripts (package.json)
`dev` = `vite`, `build` = `tsc --noEmit && vite build`, `preview` = `vite preview`, `test` = `vitest run`, `e2e` = `playwright test --trace off`.

## Rules
- `vite.config.ts`: `base: './'` so the build works under any Space path.
- Keep tfjs/upscaler in their own chunk (dynamic `import()` on first enhance) so first paint stays fast.
- No secrets, no server calls: everything runs client-side.
- Pinned deps: never bump `@tensorflow/tfjs` off `4.11.0` (see `upscalerjs-api`).
