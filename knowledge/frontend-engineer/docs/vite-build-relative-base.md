# Vite production build, relative base and dynamic-import load errors
Source: https://vite.dev/guide/build
Retrieved: 2026-12-04
Applies to: Vite current major as documented on 2026-12-04 (the page refers to Rolldown options; the scratch build used vite 8.4.1)

## Notes
- `vite build` uses `<root>/index.html` as the entry and produces a bundle for static hosting.
- **Default browser targets** for this major: Chrome/Edge >= 111, Firefox >= 114, Safari >= 16.4 (Baseline Widely
  Available). `build.target` can go lower (minimum `es2015`), but Vite still needs native ESM dynamic import and
  `import.meta`. Vite only transforms syntax: "does not cover polyfills".
- **Public base path**: `base` rewrites JS-imported asset URLs, CSS `url()` and asset references in `.html`. It can also be
  set with the CLI flag `--base`. For URLs built at runtime, use `import.meta.env.BASE_URL`, written exactly like that,
  because it is replaced statically (`import.meta.env['BASE_URL']` won't work).
- **Relative base**: "If you don't know the base path in advance, you may set a relative base path with `"base": "./"`
  or `"base": ""`." This needs `import.meta` support.
- **Chunking**: configured through `build.rolldownOptions.output.codeSplitting` (Rolldown). Dynamic `import()` creates
  split points without any config.
- **Load errors**: when a dynamic import fails, Vite emits a `vite:preloadError` event on `window`. `event.payload` holds the
  error, and `event.preventDefault()` stops it being thrown. A common cause is a redeploy that deletes old hashed
  chunks while a user still has the old page open. The docs suggest reloading, and serving the HTML with
  `Cache-Control: no-cache`.

## What this means for SuperResolution
- Keep `base: './'`. The Space URL and iframe path are not ours to control. Verified in
  `../examples/vite-lazy-upscaler/` (works under a nested path, all requests stay relative).
- Our pinned-dep chunk (`tfjs` + `upscaler`) is split off just by importing it dynamically. No manual chunks are needed.
- Each HF Space deploy replaces `dist/`, so a user mid-session can hit a missing `engine-*.js`. Handle
  `vite:preloadError` with a friendly "The app was updated, reload" message, and also catch the rejected `import()` in the enhance
  flow so Retry works (the example clears its cached promise on failure).
- The default targets exclude Safari < 16.4. That matches the compat matrix (Safari >= 16.4), so no legacy plugin is needed.
- We cannot set HTTP headers on a static Space, so `Cache-Control: no-cache` on HTML is outside our control. Raise it with
  devops if stale-chunk errors show up.
