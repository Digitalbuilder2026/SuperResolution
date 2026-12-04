# GitHub Actions workflow syntax (triggers, permissions, concurrency, jobs)
Source: https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax
Retrieved: 2026-12-04
Applies to: GitHub.com docs, `free-pro-team@latest` (GitHub-hosted runners)

Concurrency details were cross-checked against the companion how-to page
https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency
(retrieved the same day). Both pages have the same concurrency section.

## Triggers (`on`)
- `on.push.<branches|tags|...>` and `on.pull_request.<branches|...>` take glob filters.
- `on.workflow_dispatch` adds manual runs. Quote: "This trigger only receives events when the
  workflow file is on the default branch." Optional `inputs` (up to 25 top-level properties, payload up
  to 65,535 characters). Values are in the `inputs` context, where booleans stay booleans. In
  `github.event.inputs` they become strings.
- `on.workflow_run` (with `workflows` and `branches` filters) chains one workflow after another.
  We don't use it. See "What this means" below.

## `permissions`
- Sets the access of the `GITHUB_TOKEN`, either at the top level (all jobs) or per job.
- Levels are `read`, `write` and `none`. Quote: "If you specify the access for any of these
  permissions, all of those that are not specified are set to `none`."
- `contents: read` lets a job read the repository (enough for `actions/checkout`). `contents: write`
  would be needed to create a release.
- `permissions: read-all` grants read on every scope.

## `concurrency` (workflow level or `jobs.<job_id>.concurrency`)
- At most one running and one pending run per group. By default a new queued run **cancels the
  existing pending run** in the same group and takes its place.
- `cancel-in-progress: true` also cancels the run that is currently executing. It can be an expression.
- New `queue` property: `single` (default) or `max` (up to 100 pending runs, FIFO by the time each
  started waiting). `queue: max` together with `cancel-in-progress: true` is a validation error.
- Group names are case-insensitive. Workflow-level expressions may use only the `github`, `inputs` and
  `vars` contexts.
- Group names must be unique across workflows, otherwise workflows cancel each other. The docs suggest
  prefixing with `${{ github.workflow }}`.
- Fallback pattern for events where `head_ref` is undefined:
  `group: ${{ github.head_ref || github.run_id }}`.

## Jobs and steps
- `jobs.<job_id>.needs`: dependent jobs run only if the needed jobs succeed, unless `if: always()`.
- `jobs.<job_id>.environment` is a name or `{name, url}`. All deployment protection rules must pass
  before the job is sent to a runner.
- Step `timeout-minutes` is a positive integer, at most 360.
- `uses:` can reference a commit SHA, a major tag (`@v6`), an exact tag (`@v6.2.0`) or a branch. The
  current examples on this page use **`actions/checkout@v6`** and **`actions/setup-node@v7`**.
- New top-level / job-level `cache-mode` (`read|write|write-only|none`). If omitted, the default
  depends on the trigger. Declaring `write` on low-trust triggers can reintroduce cache-poisoning risk.

## What this means for SuperResolution
- `ci.yml`: `on: pull_request` + `push: branches: [main]`, `permissions: contents: read`, and
  concurrency `${{ github.workflow }}-${{ github.head_ref || github.run_id }}` with
  `cancel-in-progress: true`. This cancels superseded PR runs but never cancels runs on `main`
  (unique `run_id`).
- `deploy.yml`: fixed group `deploy-hf-space` with `cancel-in-progress: false`. A running upload is
  never killed halfway, and only the newest pending deploy is kept (the default `queue: single`), which
  is what we want: the latest `main` wins.
- `workflow_dispatch` works only once `deploy.yml` is on `main`. Plan the first deploy accordingly.
- Gate deploys inside `deploy.yml` (build + unit tests run in the same job before the upload step).
  That is simpler than `workflow_run` chaining.
- The project skill pins `actions/checkout@v4`. The official examples are now on `@v6` / setup-node
  `@v7`. Major-tag pinning is still documented as valid. Upgrading is a decision for review (see
  Handoff in the report).
