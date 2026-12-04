# Using secrets in GitHub Actions
Source: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets
Retrieved: 2026-12-04
Applies to: GitHub.com docs, `free-pro-team@latest`

## Creating a repository secret
- Needs `write` access (organization repo) or collaborator status (personal repo).
- In the web UI: repo **Settings → Security → Secrets and variables → Actions → Secrets tab → New
  repository secret**, then Name + Secret.
- With the CLI: `gh secret set SECRET_NAME` (prompts for the value) or `gh secret set SECRET_NAME < file`.
  `gh secret list` lists the secrets.
- Environment secrets also exist (`gh secret set --env ENV_NAME ...`). They need owner/admin rights.

## Using secrets in a workflow
- Reference them with `${{ secrets.NAME }}` as a step `with:` input or in `env:`.
- Pass them through **environment variables**, not on the command line: command-line args "may be
  visible to other users (using the `ps` command)". When a secret is used in a shell, quote it (`"$VAR"`).
- An unset secret evaluates to an **empty string**, so it doesn't fail on its own.
- Secrets can't be used directly in `if:`. Put them in job-level `env` and test the env var instead.
- Secrets are **not** passed to workflows triggered from forks (except `GITHUB_TOKEN`), are not passed
  automatically to reusable workflows, and are not available to Dependabot-triggered runs.
- Non-secret sensitive values should be masked with `::add-mask::VALUE`.
- Secrets larger than 48 KB need the gpg workaround, which isn't relevant to us.

## What this means for SuperResolution
- The user creates the repository secret `HF_TOKEN` in `Digitalbuilder2026/SuperResolution`, using a
  fine-grained Hugging Face token with write access to the Space only (Settings → Secrets and
  variables → Actions, or `gh secret set HF_TOKEN`). Agents never see, print or commit the value.
- `deploy.yml` exposes it only in the `env:` of the upload/verify steps. `hf` reads `HF_TOKEN` from
  the environment, so we never pass `--token`.
- Add an explicit guard step (`[ -n "$HF_TOKEN" ] || exit 1` with an `::error::` message), because a
  missing secret silently becomes `""`.
- Fork PRs don't get `HF_TOKEN`. That's fine, because only `push` to `main` and manual dispatch deploy.
  Dependabot PRs also run CI without secrets, so `ci.yml` must not need any.
