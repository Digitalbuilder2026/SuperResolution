# SuperResolution: team guide for Claude

**What this project builds:** a browser-only AI image enhancer. A user uploads a pixelated or blurry image, the app enhances it in the browser with **UpscalerJS 1.0.0 + TensorFlow.js 4.11.0**, the user compares before and after, then exports the result. The app is deployed as a **public static Hugging Face Space**, so there is no server-side inference.

## Pinned stack (do not change without Project Lead approval)
- `@tensorflow/tfjs` **4.11.0**. UpscalerJS needs `~4.11.0`, and newer tfjs is not supported.
- `upscaler` 1.0.0, `@upscalerjs/esrgan-slim|medium|thick` 1.0.0, `@upscalerjs/maxim-deblurring` 0.1.0.
- Install with `npm ci`. Add new packages with `npm i --save-exact`. `npm ls @tensorflow/tfjs` must show a single 4.11.0.

## The team
There are 11 experts, each a project subagent in `.claude/agents/`. Each agent's preloaded skills come from `.claude/skills/` through its `skills:` field. The full role and skill matrix is in `docs/expert-roster.md`. Each agent's model, name and personality are listed in `docs/agent-brains.md`.

| Agent | Name | Model | Owns |
|---|---|---|---|
| `project-lead` | Margo | opus | Scope, backlog, priorities, decisions, sign-off |
| `research-analyst` | Ravi | opus | Model/library research, licences, sources |
| `ux-ui-designer` | Lena | sonnet | Flows, wireframes, component specs, copy |
| `cv-ml-engineer` | Kenji | opus | Model registry, enhancement pipeline, PSNR/SSIM |
| `frontend-engineer` | Tomás | sonnet | Vite + TS app: upload, controls, compare, export |
| `browser-performance-engineer` | Priya | opus | Worker, backend, tiling, memory, perf budgets |
| `qa-test-engineer` | Dana | sonnet | Vitest/Playwright tests, fixtures, acceptance checks |
| `accessibility-compat-tester` | Sam | sonnet | WCAG 2.2 AA, browser/device matrix |
| `security-privacy-reviewer` | Ines | opus | Read-only security, privacy, licence and supply-chain review |
| `devops-release-engineer` | Otto | sonnet | GitHub Actions CI/CD, Hugging Face Space deploy, releases |
| `technical-writer` | Clara | sonnet | README, docs/, lab report, help text |

## How the orchestrator runs the team
The **main session is the orchestrator**. It is the only one that starts experts, and it makes no product decisions on its own: it routes work, merges results, and asks the user when a decision is theirs.

1. **Plan:** For anything bigger than a one-file change, ask `project-lead` first to break it into backlog items. Each item gets an owner, reviewers and acceptance criteria, and the items that can run in parallel are marked.
2. **Run experts in parallel:** Start every expert whose task doesn't depend on another expert's unfinished output **in the same turn** (several Agent calls in one message). Examples:
   - The research analyst and the UX designer work during design.
   - The frontend engineer and the browser performance engineer work on separate files during build.
   - The QA engineer, the accessibility tester and the security reviewer test at the same time.

   Run dependent steps one after another.
3. **Hand off through the orchestrator:** Experts **cannot start each other**. Every agent has `disallowedTools: Agent`. Each agent ends its report with a `## Handoff` section (`to: <agent> — <task, file paths>`). The orchestrator reads it, gives the next expert the needed context (file paths, decisions, acceptance criteria), and starts them.
4. **Share through files:** Experts pass work to each other through repo files (`src/`, `tests/`, `docs/...`), not through chat. In a handoff, give file paths, not pasted content.
5. **Verify:** Before reporting work as done, have `qa-test-engineer` confirm it. Security-relevant changes and releases also need `security-privacy-reviewer`.
6. **Escalate:** Questions listed under "Blockers / questions for the user" in a report go to the user, word for word. Don't guess the answer.

Typical pipeline: `project-lead` → (`research-analyst` ∥ `ux-ui-designer`) → `cv-ml-engineer` → (`frontend-engineer` ∥ `browser-performance-engineer`) → (`qa-test-engineer` ∥ `accessibility-compat-tester` ∥ `security-privacy-reviewer`) → `technical-writer` → `devops-release-engineer` → `project-lead` sign-off.

## Knowledge folders
Each agent has `knowledge/<agent-name>/` with `docs/` (notes from official documentation, each with its `Source:` link and retrieval date) and `examples/` (small worked examples, with verification output where they could be run). Each agent reads its folder before answering and trusts it over memory. When the orchestrator hands off work, it can point the next expert at a specific note or example by its path. To add or correct knowledge, put the change in that agent's folder and cite an official source.

## Repo conventions
- `main` is always deployable. Work on `feat/`, `fix/` and `docs/` branches with PRs, unless the user says to push to `main`.
- Never commit secrets, `node_modules/` or `dist/`. Deploys use the `HF_TOKEN` GitHub secret, which the user adds.
- Run Playwright with `--trace off`.
- Key docs: `docs/expert-roster.md`, `docs/backlog.md`, `docs/traceability.md`, `docs/decisions.md`, `docs/report/lab-report.md`.
