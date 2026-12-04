---
name: project-planning-backlog
description: "Planning and tracking the project: milestones, backlog items with acceptance criteria, priorities, and status reporting. Use when breaking work into tasks, sequencing work across experts, or reporting progress."
---
# Project planning & backlog management

## Milestones
- **M1 Baseline**: upload → bicubic 2×/4× → compare → PNG export, deployed to the Space.
- **M2 AI**: ESRGAN slim/medium/thick via UpscalerJS in a worker, progress + cancel.
- **M3 Quality**: test mode with PSNR/SSIM, blurry mode (MAXIM), JPG/WebP export.
- **M4 Polish**: accessibility AA, compat matrix pass, lab report, release v1.0.

## Backlog item format (`docs/backlog.md`)
```
### SR-012 Compare slider
Owner: frontend-engineer · Reviewers: accessibility-compat-tester · Milestone: M1 · Status: todo|doing|review|done
Acceptance: draggable + keyboard (←/→, Home/End); aria slider attrs; works on touch.
```
## Rules
- Every item has one owner, acceptance criteria, and a milestone.
- Sequence by dependency; independent items are marked so the orchestrator can run them in parallel.
- Weekly status: done / next / blocked, in `docs/status.md`.
