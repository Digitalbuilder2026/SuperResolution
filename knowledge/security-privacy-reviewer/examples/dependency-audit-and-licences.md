# Example: dependency audit, tfjs pin check and runtime licence summary

## Context
Pre-release supply-chain review of `/home/user/SuperResolution` at commit `64c7298` ("Add expert subagents, skills, CLAUDE.md and pin TF.js 4.11.0"). Only read-only commands were run, and nothing was installed or changed.

## Verified
Command:
```
cd /home/user/SuperResolution && node -v && npm -v && npm ls @tensorflow/tfjs; echo "exit=$?"; npm audit --omit=dev; echo "exit=$?"
```
Real output:
```
v22.23.5
10.9.9
superresolution@0.1.0 /home/user/SuperResolution
+-- @tensorflow/tfjs@4.11.0
+-- @upscalerjs/esrgan-medium@1.0.0
| `-- @tensorflow/tfjs@4.11.0 deduped
+-- @upscalerjs/esrgan-slim@1.0.0
| `-- @tensorflow/tfjs@4.11.0 deduped
+-- @upscalerjs/esrgan-thick@1.0.0
| `-- @tensorflow/tfjs@4.11.0 deduped
+-- @upscalerjs/maxim-deblurring@0.1.0
| `-- @tensorflow/tfjs@4.11.0 deduped
`-- upscaler@1.0.0
  +-- @tensorflow/tfjs@4.11.0 deduped
  `-- @upscalerjs/default-model@1.0.0
    `-- @tensorflow/tfjs@4.11.0 deduped

exit=0
found 0 vulnerabilities
exit=0
```

Direct runtime dependencies. The licence comes from each `node_modules/<pkg>/package.json`, read with `node -e "require(...).license"`:
```
@tensorflow/tfjs@4.11.0	"Apache-2.0"
upscaler@1.0.0	"MIT"
@upscalerjs/esrgan-slim@1.0.0	"MIT"
@upscalerjs/esrgan-medium@1.0.0	"MIT"
@upscalerjs/esrgan-thick@1.0.0	"MIT"
@upscalerjs/maxim-deblurring@0.1.0	"MIT"
```

Full runtime tree (`npm ls --omit=dev --all --parseable`, each `package.json` read by a short Node script that also looks for `preinstall`, `install` and `postinstall` scripts):
```
runtime packages: 104
MIT            83
Apache-2.0     8
ISC            8
BSD-3-Clause   2
Apache-2.0 AND MIT 1
BlueOak-1.0.0  1
BSD-2-Clause   1
non-MIT/Apache/BSD/ISC: Apache-2.0 AND MIT: @tensorflow/tfjs-layers@4.11.0 | BlueOak-1.0.0: graceful-fs@4.2.12
install scripts: core-js
```
Follow-up checks, also run:
- `npm ls graceful-fs core-js`: `core-js@3.29.1` comes from `@tensorflow/tfjs`, and `graceful-fs@4.2.12` comes from `upscaler > wireit@0.14.13 > proper-lockfile`.
- The `core-js` postinstall is `node -e "try{require('./postinstall')}catch(e){}"`. Its `postinstall.js` prints a funding banner.
- `head -3` of the LICENSE files of `@upscalerjs/maxim-deblurring` and `@upscalerjs/esrgan-thick` shows `MIT License`.

## Findings
| ID | Severity | Finding | Evidence | Fix owner |
|---|---|---|---|---|
| DEP-1 | Pass | A single `@tensorflow/tfjs@4.11.0`, all others deduped. The pin holds. | `npm ls` above, exit 0 | none |
| DEP-2 | Pass | 0 known vulnerabilities in runtime dependencies. The release gate (high/critical) is not triggered. | `npm audit --omit=dev`, exit 0 | none |
| LIC-1 | Info | `graceful-fs@4.2.12` declares `BlueOak-1.0.0`. This licence is permissive, but it is not on our pre-approved list (MIT, Apache-2.0, BSD, ISC). It arrives through `upscaler`'s runtime dependency `wireit`, which is a build tool and is unlikely to be in the browser bundle. Ask the Project Lead to approve BlueOak-1.0.0, or confirm that it is absent from `dist/`. | licence summary above | project-lead (decision), technical-writer (record) |
| LIC-2 | Low | Apache-2.0 §4(a) requires shipping a copy of the licence with the distributed bundle. `THIRD_PARTY_NOTICES.md` does not exist yet. Generate it with `npx license-checker --production --summary` plus the full Apache-2.0 text, and include it in the Space upload. | `ls` of repo root shows no THIRD_PARTY_NOTICES.md | technical-writer, devops-release-engineer (ship in dist) |
| SUP-1 | Info | One install script (`core-js` postinstall, funding banner only, wrapped in try/catch). It is acceptable. Note it so that any new install script stands out in the next review. | postinstall source read | none |
| SUP-2 | Info | The npm package licence is MIT for every model, but the weights' upstream terms (ESRGAN, MAXIM) were **not** checked in this review. The npm LICENSE does not prove the weights' licence. | not verified | research-analyst |

Release decision: **not blocked.** There are no high or critical findings. LIC-1 and LIC-2 must be closed before a public release.
