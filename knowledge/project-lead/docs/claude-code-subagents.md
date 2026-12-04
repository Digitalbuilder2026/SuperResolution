# Claude Code subagents: configuration and orchestration
Source: https://code.claude.com/docs/en/sub-agents
Retrieved: 2026-12-04
Applies to: Claude Code (current docs as fetched); project agents in `.claude/agents/`

## What the page says
- Each subagent runs in **its own context window** with its own system prompt, tool access and the session's permission rules. Its requests count toward the same usage limits.
- **Scope and priority**: managed settings (1) > `--agents` CLI flag (2) > `.claude/agents/` project (3) > `~/.claude/agents/` user (4) > plugin `agents/` (5). Project subagents are meant to be checked into version control. Keep `name` values unique.
- Frontmatter: only `name` and `description` are required. Field names are camelCase and "Claude Code ignores a field it doesn't recognize without reporting an error". A file with a `name` but no `description` is skipped.
- `description` drives automatic delegation; keep it short (startup warning when combined custom descriptions exceed 15,000 tokens).
- `tools` / `disallowedTools`: if both are set, `disallowedTools` is applied first. An entry with a specifier such as `Bash(git push *)` removes the **whole** tool; to block only some commands use a `permissions.deny` rule instead.
- `skills`: the **full content** of each listed skill is injected at startup (first 32 names). It controls preloading, not access: the subagent can still invoke other skills unless `Skill` is removed.
- Startup context of a non-fork subagent: its own system prompt, the delegation message, the CLAUDE.md hierarchy, a git status snapshot, preloaded skills. It does **not** see the parent conversation, invoked skills or files already read.
- Nesting: by default a subagent can spawn subagents up to three layers deep; to keep one from spawning, omit `Agent` from `tools` or add it to `disallowedTools`.
- Concurrency: "at least 20 subagents can run at once in a session" by default; above the limit spawning fails with `Concurrent subagent limit reached`.
- Patterns the page recommends: isolate high-volume work (tests, docs fetching, logs); **run parallel research** with separate subagents, then synthesize; **chain** subagents, where Claude passes relevant context from one to the next.

## What this means for SuperResolution
- Our design matches the doc: all 11 experts have `disallowedTools: Agent`, so only the orchestrator fans out. Every Handoff I write must therefore be **self-contained** (file paths, decision IDs, acceptance criteria), because the next expert starts with a fresh context and will not see my conversation.
- Parallel groups I mark in `docs/backlog.md` should be sized to the concurrency limit (well under 20 in practice; our largest fan-out is 3 testers).
- Skills preloaded via `skills:` are full text in every run, so skills must stay short and **consistent with decisions**. Example found today: `image-quality-metrics` and `technical-writing-lab-report` skills say "Y channel, border crop", which conflicts with decision D-2026-12-04-01, Option A (lab's cv2.PSNR, all channels). Changing a skill is a config change I request, not one I make.
- Misspelled frontmatter fields fail silently, so agent-file edits need a review step (orchestrator or QA).
