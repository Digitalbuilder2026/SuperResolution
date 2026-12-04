# TypeScript `strict` and related flags
Source: https://www.typescriptlang.org/tsconfig/strict.html (served as the TSConfig Reference, anchor `#strict`)
Retrieved: 2026-12-04
Applies to: TypeScript as documented on 2026-12-04 (local checks used tsc 6.0.2 and 7.0.2)

## Notes
- `strict` turns on the whole "strict mode family". Each member can then be switched off on its own. The reference lists:
  `alwaysStrict`, `strictNullChecks`, `strictBindCallApply`, `strictBuiltinIteratorReturn`, `strictFunctionTypes`,
  `strictPropertyInitialization`, `noImplicitAny`, `noImplicitThis`, `useUnknownInCatchVariables`.
- The page warns that future versions "may introduce additional stricter checking under this flag", so a TypeScript upgrade can
  produce new errors.
- The reference page shows `strict` as "Recommended" with "Default: `true`". We still set it explicitly, so the
  config does not depend on which compiler version is installed.
- `strictNullChecks`: `null`/`undefined` get their own types. Example from the docs: the result of `array.find()` may be
  `undefined` and must be narrowed before use.
- `useUnknownInCatchVariables`: catch variables are `unknown`, so error-handling code must check `instanceof Error`.
- `noUncheckedIndexedAccess` is **not** part of `strict`. It adds `undefined` to indexed access on undeclared
  keys, and it is opt-in.

## What this means for SuperResolution
- tsconfig: `"strict": true`, and also `"noUncheckedIndexedAccess": true`. The second one matters for byte-array and pixel work
  (`head[i]` is `number | undefined`, which forced the `?? -1` guard in the upload sniffer).
- DOM lookups (`querySelector`) return `T | null`. Guard them once at startup and throw if the markup is missing.
- Write `catch (err: unknown)` and show `err instanceof Error ? err.message : String(err)` in the UI, using `textContent`.
- Add `"moduleDetection": "force"`. Without it, a file with no import/export is a global script, and names like `status`
  clash with DOM globals (this happened in `../examples/vite-lazy-upscaler/`). That fix is from local testing, not from this page.
