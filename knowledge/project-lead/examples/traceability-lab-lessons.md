# Example: traceability rows mapping lab lessons to app features (good output)

What good looks like: every lab lesson has a row; each row names a concrete feature file, a concrete test and a doc section; status is ✅ only when all three exist and the test passes; lessons we deliberately do not implement say so and point at the decision. Paths are the planned ones (nothing is built yet), so every status is ⬜. These rows would be appended to `docs/traceability.md`.

| Req ID | Requirement (lab lesson, summarised) | Feature / file | Test | Doc section | Status |
|---|---|---|---|---|---|
| L1 | Bicubic is the baseline every model must beat | `src/enhance/bicubic.ts` (SR-010); bicubic row always shown in Test mode (SR-031) | unit `bicubic.test.ts`; e2e `test-mode.spec.ts` checks the bicubic row exists | Report §2 Method; README "How it works" | ⬜ |
| L2 | Models differ in speed and size; choose for the job | Quality selector Fast/Balanced/Best = ESRGAN slim/medium/thick, with download size (SR-020) | e2e `controls.spec.ts` | Report §2; help text "Which quality?" | ⬜ |
| L3 | Sharper is not closer: score against ground truth with PSNR (cv2.PSNR, MAX 255, all channels) | `src/lib/metrics.ts` `psnr()` (SR-031) | unit `metrics.test.ts` golden 38.9226 dB; parity with cv2.PSNR ≤ 0.02 dB | Report §3 metric convention; §4 Results | ⬜ |
| L4 | Time model load and enhance separately | Worker reports `loadMs` and `enhanceMs`; UI shows both (SR-033) | unit `timing.test.ts` (two fields, both > 0); e2e second run shows load ≈ 0 ms (cached) | Report §4 timing table; README "Performance" | ⬜ |
| L5 | Benchmark every method at every scale on a bicubic-shrunk crop that divides exactly | Test mode crops to a multiple of the scale and shrinks with bicubic (SR-031) | e2e `test-mode.spec.ts` at ×2 and ×4 on fixture `wasp-like-384.png` (own/CC0 image) | Report §4 table: method × scale × PSNR × ms | ⬜ |
| L6 | On tiny inputs/text a network invents detail and can score worse than bicubic | Honesty warning shown when input is small or Test mode PSNR(model) < PSNR(bicubic) (SR-034) | e2e `warning.spec.ts` with a tiny-text fixture | Report §5 Discussion (failure cases); help text | ⬜ |
| L7 | Evidence-consistent shortlist instead of "enhance and read" (Kestrel Extra) | Not implemented in the app (out of scope, D-2026-12-04-01) | none | Report §5: cite the lab Extra as why the app makes no reading claims | ⬜ (doc only) |
| L8 | Do not hand over an enhanced image as evidence | Export filename/metadata marks "AI-enhanced"; warning copy says it adds no information (SR-034, SR-035) | e2e `export.spec.ts` checks filename suffix `-enhanced` | README "Limits"; Report §5 | ⬜ |
| D1 | Lab models FSRCNN/ESPCN/EDSR in-app | Deferred by D-2026-12-04-01 | none | Report §6 future work | deferred |

Gaps found while writing these rows (become backlog items): SR-035 export naming for L8; fixture images for L5 and L6 need sources recorded in `docs/assets-sources.md`.

## Checked against
- `docs/lab-cv-20-requirements.md` (lessons L1 to L8)
- `docs/opencv-psnr.md` (L3 convention and tolerance)
- `docs/github-milestones.md` (status ✅ only via traceability, not milestone percentage)
- `examples/decision-record-option-a.md` (scope of L7 and D1)
