# Handoff log

One line per handoff. The orchestrator (main session) relays every handoff: experts never start each other.

| # | Phase | From | To | Task | Files |
|---|---|---|---|---|---|
| 1 | P0 | user → orchestrator | project-lead (Margo) | Plan the build | docs/plan.md, docs/backlog.md, docs/traceability.md, docs/status.md, docs/decisions.md |
| 2 | P1 | project-lead (Margo) | frontend-engineer (Tomás) | SR-001..003 scaffold, upload/export/format libs | package.json, vite.config.ts, tsconfig*.json, index.html, src/main.ts, src/styles/base.css, src/lib/{upload,export,format}.ts, tests/unit/* |
| 3 | P1 | project-lead (Margo) | cv-ml-engineer (Kenji) | SR-010/011/031 registry, bicubic, metrics, Test mode | src/lib/{image,bicubic,metrics,testMode}.ts, src/enhance/{registry,definitions}.ts, tests/unit/*, tests/fixtures/golden/ |
| 4 | P1 | project-lead (Margo) | browser-performance-engineer (Priya) | SR-020/021 worker, client, copy-models | src/enhance/{messages,enhance.worker,client}.ts, scripts/copy-models.mjs |
| 5 | P1 | project-lead (Margo) | ux-ui-designer (Lena) | SR-040 wireframes and copy | docs/design/{wireframes,copy}.md |
| 6 | P1 | project-lead (Margo) | research-analyst (Ravi) | SR-005/006 sample photo licences, samples, notices | docs/assets-sources.md, samples/, scripts/make-samples.py, THIRD_PARTY_NOTICES.md |
| 7 | P1 | project-lead (Margo) | technical-writer (Clara) | SR-050/051 How it works + Resources pages | how-it-works.html, resources.html |
| 8 | P1 | project-lead (Margo) | qa-test-engineer (Dana) | SR-060 Playwright config, fixtures, e2e specs | playwright.config.ts, scripts/make-fixtures.mjs, tests/e2e/ |
| 9 | P1 | project-lead (Margo) | accessibility-compat-tester (Sam) | SR-070 a11y checklist + axe/keyboard specs | docs/qa/a11y-checklist.md, tests/a11y/ |
| 10 | P1 | project-lead (Margo) | security-privacy-reviewer (Ines) | SR-080 CSP + threat checklist | docs/security/csp.md |
| 11 | P1 | project-lead (Margo) | devops-release-engineer (Otto) | SR-085 CI/deploy workflows, Space card | .github/workflows/{ci,deploy}.yml, space/README.md |
| 12 | P1 | security-privacy-reviewer (Ines) | orchestrator → frontend, perf, cv-ml, QA, devops, research, project-lead | CSP plugin, worker controls W-1..W-3, F1-F3, G4, checklist A–H | docs/security/csp.md (written by orchestrator; Ines is read-only) |
| 13 | P2 | orchestrator (Margo's plan) | technical-writer (Clara) | SR-052 README with Otto's deploy steps, LICENSE, Resources sample sources | README.md, LICENSE, resources.html |
| 14 | P1 | cv-ml-engineer (Kenji) | orchestrator → perf (Priya), project-lead (Margo), security (Ines), QA (Dana), frontend (Tomás) | Use loadModelDefinition in worker; padding 4 / patchSize 64; Test-mode flow + CSV header; approve §4.3 change | src/enhance/{registry,definitions}.ts, src/lib/{image,bicubic,metrics,testMode}.ts |
| 15 | P1 | orchestrator | cv-ml-engineer (Kenji) | Fix W-1 test to accept `{ model }` shorthand used by Priya's worker | tests/unit/registry.test.ts |
| 16 | P1 | cv-ml-engineer (Kenji) | project-lead (Margo) | Rule on §4.3 contract change, padding 4, maxInputEdge 1024/768 | docs/plan.md, docs/decisions.md, docs/status.md |
| 17 | P2 | technical-writer (Clara) | orchestrator → devops (Otto), project-lead (Margo), QA (Dana) | Review README deploy section, create docs/releases.md; traceability Doc column; re-run README commands | README.md, LICENSE, resources.html |
| 18 | P1 | project-lead (Margo) | orchestrator → perf (Priya), QA (Dana), writer (Clara) | Approved §4.3 same-origin path, padding 4, provisional maxInputEdge; worker should call loadModelDefinition(id, modelUrl) | docs/plan.md, docs/decisions.md, docs/status.md |
| 19 | P1 | browser-performance-engineer (Priya) | orchestrator → cv-ml (Kenji) review, security (Ines) review, frontend (Tomás), devops (Otto) review | Worker/client/messages; copy-models + weights.lock; use only EnhanceClient | src/enhance/{messages,enhance.worker,client}.ts, scripts/copy-models.mjs, docs/weights.lock |
| 20 | P2 | orchestrator (from Kenji, Priya, Lena, Ines, Sam, Dana, Clara, Ravi) | frontend-engineer (Tomás) | SR-041 full UI integrating EnhanceClient, registry, metrics, Test mode; CSP plugin; test-contract notes | index.html, src/main.ts, src/ui/**, src/styles/**, vite.config.ts |
| 21 | P2 | technical-writer (Clara), browser-performance-engineer (Priya) | devops-release-engineer (Otto) | Review README deploy section and copy-models; docs/releases.md; CI gates G1/G2/G5 + weights.lock check | README.md (deploy section), docs/releases.md, .github/workflows/ci.yml |
| 22 | P2 | browser-performance-engineer (Priya) | cv-ml-engineer (Kenji) | Peer review of worker/client/messages; fix registry tile-count comment | src/enhance/*.ts |
| 23 | P2 | devops-release-engineer (Otto) | orchestrator → security (Ines), project-lead (Margo), writer (Clara) | Tick CI gates G1/G2/G4/G5; confirm dispatch-only deploy; keep rollback caveat | README.md (deploy), .github/workflows/ci.yml, docs/releases.md |
| 24 | P2 review | cv-ml-engineer (Kenji) | orchestrator → perf (Priya), frontend (Tomás) | Review of SR-020: enforce maxInputEdge + output-size check in client.ts; downscale before enhance in UI; Node leak retracted | src/enhance/client.ts, src/main.ts / src/ui/** |
| 25 | P2 review | browser-performance-engineer (Priya) | orchestrator → cv-ml (Kenji) re-review, frontend (Tomás) | Fixed maxInputEdge guard + output-size check; perf.md started; UI must downscale and map bad-request to copy | src/enhance/client.ts, tests/unit/client.test.ts, docs/perf.md |
| 26 | P2 | cv-ml-engineer (Kenji) | orchestrator (knowledge upkeep) | Patch-size note corrected (padding inside patchSize), seam numbers; skill parity wording aligned by orchestrator | knowledge/cv-ml-engineer/**, .claude/skills/image-quality-metrics/SKILL.md |
| 27 | P2 | frontend-engineer (Tomás) | orchestrator → QA (Dana), UX (Lena), cv-ml (Kenji), perf (Priya), a11y (Sam), security (Ines) | SR-041 UI built; helpers.ts choose() race; confirm new strings; main-thread bicubic timing; dark tokens; review A–D | index.html, src/main.ts, src/ui/*, src/styles/base.css, src/lib/{downscale,upload,export}.ts, vite.config.ts |
| 28 | P3 | frontend-engineer (Tomás) | qa-test-engineer (Dana) | Local proof: fix choose() race, W-3/A4 assertions, two-sample e2e + screenshots, docs/qa/test-results.md, QA gate | tests/e2e/**, docs/qa/test-results.md, docs/qa/screenshots/ |
| 29 | P4 | frontend-engineer (Tomás) | accessibility-compat-tester (Sam) | A11y review incl. dark tokens, states, reflow | docs/qa/a11y-review-v0.1.md, tests/a11y/** |
| 30 | P4 | frontend, perf, cv-ml, devops | security-privacy-reviewer (Ines) | SR-081 checklist A–H on dist/ and src/, release decision | docs/security/review-v0.1.md (written by orchestrator) |
| 31 | P4 | frontend-engineer (Tomás) | ux-ui-designer (Lena) | UX review; confirm 6 new strings/decisions | docs/design/{copy,wireframes,ux-review-v0.1}.md |
| 32 | P4 | frontend-engineer (Tomás) | browser-performance-engineer (Priya) | Main-thread bicubic long tasks, startup size, memory via UI | docs/perf.md, src/enhance/* |
| 33 | P4 | perf (Priya), frontend (Tomás) | cv-ml-engineer (Kenji) | Review client fixes and Test-mode UI; PSNR in-app vs cv2; results table | docs/report/results-v0.1.md |
| 34 | P4 review | ux-ui-designer (Lena) | orchestrator → frontend (Tomás), a11y (Sam), QA (Dana) | Approved 6 strings/decisions; findings U-01..U-09 (2 High) | docs/design/{copy,wireframes,ux-review-v0.1}.md |
| 35 | P4 review | cv-ml-engineer (Kenji) | orchestrator → perf (Priya) M1/L2/L3, frontend (Tomás) L1/L4, a11y (Sam) L5, writer (Clara), QA (Dana); user question on Test-mode honesty warning | In-app PSNR/SSIM match cv2/skimage exactly; results table | docs/report/results-v0.1.md |
| 36 | P4 review | accessibility-compat-tester (Sam) | orchestrator → frontend (Tomás) A11Y-101..109, UX (Lena) zoom/pan + error position, QA (Dana), devops (Otto) Firefox/WebKit in CI | axe 0 violations in 18 states; 2 major, 7 minor | docs/qa/a11y-review-v0.1.md, tests/a11y/axe-states.spec.ts |
| 37 | P4 review | security-privacy-reviewer (Ines) | orchestrator → research (Ravi) SEC-2/6/11, devops (Otto) SEC-1/4/7, frontend (Tomás) SEC-1 build + SEC-5, project-lead (Margo) SEC-3, writer (Clara) csp.md update | Release BLOCKED on H2; worker verified outside page CSP | docs/security/review-v0.1.md (written by orchestrator) |
