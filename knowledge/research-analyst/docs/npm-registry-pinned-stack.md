# npm registry metadata for the pinned stack
Source: https://registry.npmjs.org/upscaler (and the same endpoint for `@tensorflow/tfjs`, `@upscalerjs/esrgan-slim`, `@upscalerjs/esrgan-medium`, `@upscalerjs/esrgan-thick`, `@upscalerjs/maxim-deblurring`, `wireit`)
Retrieved: 2026-12-04
Applies to: @tensorflow/tfjs 4.11.0, upscaler 1.0.0, @upscalerjs/esrgan-* 1.0.0, @upscalerjs/maxim-deblurring 0.1.0

## How to read it
`GET https://registry.npmjs.org/<name>` returns the package document: `dist-tags` (e.g. `latest`), `versions[<v>]` (that version's package.json: `license`, `dependencies`, `peerDependencies`, `deprecated`, `dist.unpackedSize`, `dist.fileCount`) and `time[<v>]` (publish time). Scoped names work as `@scope/name` or `@scope%2fname`. Reachable from this sandbox with curl and Node `fetch`.

## Findings (2026-12-04)
| Package | Pinned | latest | Published (pinned) | Licence | Peer tfjs | Deprecated |
|---|---|---|---|---|---|---|
| @tensorflow/tfjs | 4.11.0 | **4.22.0** (`next` 4.23.0-rc.0) | 2023-09-13 | Apache-2.0 | n/a | no |
| upscaler | 1.0.0 | 1.0.0 | 2026-04-27 | MIT | `~4.11.0` | no |
| @upscalerjs/esrgan-slim | 1.0.0 | 1.0.0 | 2026-04-27 | MIT | `~4.11.0` | no |
| @upscalerjs/esrgan-medium | 1.0.0 | 1.0.0 | 2026-04-27 | MIT | `~4.11.0` | no |
| @upscalerjs/esrgan-thick | 1.0.0 | 1.0.0 | 2026-04-27 | MIT | `~4.11.0` | no |
| @upscalerjs/maxim-deblurring | 0.1.0 | 0.1.0 | 2023-12-01 | MIT | `~4.11.0` | no |

- `~4.11.0` means >= 4.11.0 and < 4.12.0. So tfjs 4.22.0 is **outside** the UpscalerJS peer range: the pin is forced, not just conservative.
- upscaler 1.0.0 was preceded by 1.0.0-beta.19 (2023-11-18); there is no release after 1.0.0. `canary` tag is 0.10.0-canary.5 (older).
- upscaler 1.0.0 runtime `dependencies`: `@upscalerjs/default-model 1.0.0` and **`wireit ^0.14.0`** (a Google npm-scripts build tool, Apache-2.0, latest 0.15.0). A build tool as a runtime dependency is unusual; it does not reach the browser bundle unless imported, but it is in the install tree.
- Local `npm ls @tensorflow/tfjs` shows a single 4.11.0, deduped under every @upscalerjs model.

## What this means for SuperResolution
- No newer UpscalerJS releases to evaluate; the only "newer" item is tfjs 4.22.0, which UpscalerJS does not accept. Keep the pin; no Project Lead decision needed today.
- All six packages are permissive (MIT / Apache-2.0).
- Flag `wireit` to the security-privacy reviewer for the supply-chain inventory.
- Re-run `knowledge/research-analyst/examples/check-pinned-packages.mjs` before each release.
