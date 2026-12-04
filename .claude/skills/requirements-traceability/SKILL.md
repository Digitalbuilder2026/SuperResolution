---
name: requirements-traceability
description: "Tracing lab requirements to features, tests and documentation so nothing in the rubric is missed. Use when checking scope, planning tests, or preparing the submission."
---
# Requirements traceability

Maintain `docs/traceability.md` as a matrix:

| Req ID | Requirement (from lab instructions / user) | Feature / file | Test | Doc section | Status |
|---|---|---|---|---|---|
| R1 | Upload a pixelated or blurred image | `src/ui/upload.ts` | e2e `upload.spec.ts` | README "Usage" | ⬜ |
| R2 | Enhance resolution with AI | `src/enhance/` | integration `upscale.test.ts` | Report §2 | ⬜ |
| R3 | Export enhanced image | `src/lib/image.ts` | e2e `export.spec.ts` | README | ⬜ |
| R4 | Publicly deployed | Space + `deploy.yml` | smoke test | README link | ⬜ |
| R5 | Compare with baseline / metrics | `src/lib/metrics.ts` | unit `metrics.test.ts` | Report §4 | ⬜ |

## Rules
- Add rows when the lab instructions file (`lab-cv-20-super-resolution-instructions.html`) is added to the repo — copy each requirement verbatim.
- A requirement is ✅ only when feature, passing test, and doc all exist.
- Review the matrix at every milestone; gaps become backlog items.
