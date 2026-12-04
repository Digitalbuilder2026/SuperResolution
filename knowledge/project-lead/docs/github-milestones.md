# GitHub milestones
Source: https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/about-milestones
Retrieved: 2026-12-04
Applies to: GitHub.com (free-pro-team@latest docs), repo Digitalbuilder2026/SuperResolution

## What the page says
- A milestone tracks progress on a **group of issues or pull requests in one repository**. You create it, then associate issues and PRs with it.
- The milestone page shows: a user-written description (can hold a project overview, teams, projected due dates), the due date, a **completion percentage**, counts of open and closed issues/PRs, and the list of them.
- From the milestone page you can edit the milestone and create new issues that are associated with it by default.
- Open issues/PRs inside a milestone can be **prioritised by drag and drop**. Note from the page: "If there are more than 500 open issues in a milestone, you won't be able to prioritize issues."

## What this means for SuperResolution
- Create four repo milestones that mirror `docs/backlog.md`: **M1 Baseline, M2 AI, M3 Quality, M4 Polish**. Put the milestone's exit criteria (the traceability rows it must turn ✅) in the milestone description, since the page says the description can hold an overview and due dates.
- One backlog item (SR-xxx) = one issue, assigned to exactly one milestone. PRs link the issue and inherit the milestone.
- The completion percentage counts closed issues/PRs only. It is a progress signal, **not** sign-off: I sign off a milestone only when its rows in `docs/traceability.md` are ✅ (feature + passing test + doc).
- Use drag-and-drop order inside a milestone as the priority order; our backlog is far below the 500-issue limit.
