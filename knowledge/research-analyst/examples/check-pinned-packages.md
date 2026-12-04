# Example: check pinned versions, licences and peer deps from the npm registry

Script: `knowledge/research-analyst/examples/check-pinned-packages.mjs` (Node 22, no dependencies, uses built-in `fetch`).

What it checks for each pinned package, using `https://registry.npmjs.org/<name>` (see `docs/npm-registry-pinned-stack.md`):
- the pinned version exists on the registry;
- its `license` is on the permissive allowlist (MIT, Apache-2.0, BSD-2/3-Clause, ISC, 0BSD), else FAIL;
- it is not `deprecated`;
- its `peerDependencies["@tensorflow/tfjs"]` accepts 4.11.0 (`~`, `^` and exact ranges);
- whether `dist-tags.latest` is newer than the pin. This is a **flag only**: the research analyst reports it, the Project Lead decides.
- with a `package.json` path argument: that the file pins exactly these versions (no `^`/`~`).

Exit code 0 when all checks pass, 1 on any FAIL, so it can run in CI or before a release.

## Verified
Run on 2026-12-04 from the repo root:

```
$ node knowledge/research-analyst/examples/check-pinned-packages.mjs package.json
@tensorflow/tfjs@4.11.0  published 2023-09-13  unpacked 147.1 MB
    licence Apache-2.0 | NEWER latest=4.22.0 (flag only)
upscaler@1.0.0  published 2026-04-27  unpacked 0.5 MB
    licence MIT | peer tfjs ~4.11.0 ok | latest=1.0.0
@upscalerjs/esrgan-slim@1.0.0  published 2026-04-27  unpacked 4.8 MB
    licence MIT | peer tfjs ~4.11.0 ok | latest=1.0.0
@upscalerjs/esrgan-medium@1.0.0  published 2026-04-27  unpacked 12.4 MB
    licence MIT | peer tfjs ~4.11.0 ok | latest=1.0.0
@upscalerjs/esrgan-thick@1.0.0  published 2026-04-27  unpacked 119.8 MB
    licence MIT | peer tfjs ~4.11.0 ok | latest=1.0.0
@upscalerjs/maxim-deblurring@0.1.0  published 2023-12-01  unpacked 117.0 MB
    licence MIT | peer tfjs ~4.11.0 ok | latest=0.1.0
package.json pins checked: package.json
RESULT: all checks pass
exit=0
```

Negative test (a scratch copy of `package.json` with tfjs changed to `^4.22.0`, kept outside the repo):

```
$ node knowledge/research-analyst/examples/check-pinned-packages.mjs <scratch>/bad-package.json | tail -3
package.json @tensorflow/tfjs: FAIL has "^4.22.0", expected exact "4.11.0"
package.json pins checked: <scratch>/bad-package.json
RESULT: 1 failure(s)
exit=1
```

Reading the result: tfjs 4.22.0 exists but is outside UpscalerJS's `~4.11.0` peer range (>= 4.11.0, < 4.12.0), so the pin stays. Nothing to escalate.
