# GitHub Projects (planning boards)
Source: https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects
Retrieved: 2026-12-04
Applies to: GitHub Projects on GitHub.com (free-pro-team@latest docs)

## What the page says
- A project is "an adaptable table, board, and roadmap" built from issues and pull requests, at **user or organization level**. It does not enforce a methodology.
- Sync is two-way: changing a field (e.g. assignee) in the project changes the issue, and vice versa; grouping by assignee lets you reassign by dragging.
- Three layouts for saved views: **table**, **kanban board**, **timeline-style roadmap**. Views can be filtered, sorted, sliced and grouped.
- Custom fields add metadata beyond the built-in ones (assignee, milestone, labels): date, number, single select (e.g. Low/Medium/High priority), text, and **iteration** (week-by-week, with breaks). Up to **50 fields** per project, built-in included.
- Automation: built-in workflows set fields when items are added or changed, auto-archive, and auto-add items from a repository; the GraphQL API and GitHub Actions give more control.
- Insights: configurable charts over project items. Status updates ("On track", "At risk"), start and target dates, Markdown message.

## What this means for SuperResolution
- `docs/backlog.md` stays the **source of truth** (experts share work through repo files). A Project is optional mirroring for the user, not a second backlog.
- If mirrored, use these fields: `Owner` (single select of the 11 agents), `Milestone` (built-in), `Status` (todo/doing/review/done, matching the backlog format), `Parallel group` (text, e.g. "P-M3-a") so the orchestrator can see which items fan out together.
- Board view by Status for daily work; roadmap view by milestone for the lab deadline; a status update ("On track"/"At risk") mirrors `docs/status.md` weekly.
- Automation through GitHub Actions would touch CI, which is the devops-release-engineer's area; I would request it in a Handoff, not do it.
