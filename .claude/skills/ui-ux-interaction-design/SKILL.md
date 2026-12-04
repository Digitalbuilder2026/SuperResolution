---
name: ui-ux-interaction-design
description: "UX patterns for this app: upload (drop/paste/pick), mode and scale choice, progress and cancel, before/after comparison slider, export panel, empty/error states. Use when designing screens or building UI components."
---
# UI/UX & interaction design

## Core flow (one screen)
1. **Upload**: drop zone + "Choose image" button + paste (Ctrl/Cmd+V). Show size limit and accepted types.
2. **Configure**: mode (Pixelated / Blurry), scale (2×/3×/4×/8×, disable options that exceed limits), quality (Fast/Balanced/Best = slim/medium/thick).
3. **Enhance**: primary button; then a progress bar with % and "Cancel". First run shows "Downloading model (X MB)…".
4. **Compare**: before/after slider (draggable divider, keyboard ←/→), zoom to 100%, toggle side-by-side.
5. **Export**: format (PNG/JPG/WebP), quality slider for lossy, "Download".

## States to design
Empty, file rejected (type/size), model downloading, processing, cancelled, error (with retry and "try a smaller scale"), done.

## Principles
- Privacy note visible: "Your image never leaves your device."
- **Honesty warning** (user decision 2026-12-04): show it when the uploaded image's **longest side is under 64 px**. It says that AI enhancement invents detail at this size and must not be treated as evidence (text, numbers, faces). The course lab found invented letters at heights of 3–6 px. Copy: `knowledge/technical-writer/examples/in-app-honesty-warning-and-help.md`.
- Never block the page; show the expected time for large jobs.
- Mobile first: controls stack vertically; slider usable by touch.
- Wireframes live in `docs/design/`; components follow them.
