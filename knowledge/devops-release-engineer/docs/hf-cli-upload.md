# Hugging Face `hf` CLI: install, auth, upload a folder to a Space
Source: https://huggingface.co/docs/huggingface_hub/guides/cli
Retrieved: 2026-12-04
Applies to: `huggingface_hub` 2.6.0 (docs version selector and links show v2.6.0; PyPI install in a
scratch venv on 2026-12-04 resolved to 2.6.0)

## The command name: `hf`, not `huggingface-cli`
- Quote: "The `huggingface_hub` Python package comes with a built-in CLI called `hf`."
- The guide never mentions `huggingface-cli` (0 occurrences on the page).
- Checked locally: after `pip install -U huggingface_hub` (2.6.0), the venv has `bin/hf` and **no**
  `bin/huggingface-cli` (see `examples/deploy-workflow.md`, Verified).
- Install options: the standalone installer (`curl -LsSf https://hf.co/cli/install.sh | bash`, recommended
  by the docs), `uvx hf ...`, `pip install -U "huggingface_hub"` or Homebrew `brew install hf`. For CI we
  use pip with a version pin, which is reproducible and comes from PyPI, which we already trust.
- `HF_HUB_DISABLE_UPDATE_CHECK=1` silences the "newer version available" warning, which the docs
  suggest for CI.

## Auth
- `hf auth login --token $HF_TOKEN` exists, but every command also picks up the **`HF_TOKEN`
  environment variable**. The docs recommend env vars over pasting tokens. `--token <value>` on the
  command line is discouraged.

## `hf upload`
- Usage: `hf upload [repo_id] [local_path] [path_in_repo]`.
- Upload a folder's contents to the repo root: `hf upload <repo> ./dist .`
- Spaces need `--repo-type=space` (alias `--type`). Without it the default is `model`.
- Quote: "If the repo doesn't exist yet, it will be created automatically." `--private/--no-private`
  only applies on creation.
- `--include` / `--exclude` glob filters. `--delete` gives glob patterns of remote files to delete in
  the same commit. The docs' Space sync example:
  `hf upload Wauplin/space-example --repo-type=space --exclude="/logs/*" --delete="*" --commit-message="Sync local Space with Hub"`.
- Package docstring of `HfApi.upload_folder` (2.6.0): `.gitattributes` "will not be deleted even if it
  matches the patterns". Upload goes over HTTP and "doesn't require git or git-lfs to be installed".
- `--commit-message`, `--commit-description`, `--revision`, `--create-pr`, and `--every` (background
  periodic commits).
- `hf upload --help` (2.6.0) states: "Folders with many files are split into several commits. If a folder
  upload is interrupted, re-run the same command to resume it."

## What this means for SuperResolution
- **Contradiction with the project skill `github-actions-cicd`**: it uses
  `pip install -U "huggingface_hub[cli]"` and `huggingface-cli upload ...`. With the current library the
  `huggingface-cli` executable is not installed, so that step would fail with "command not found". Use:
  `pip install "huggingface_hub==2.6.0"` then
  `hf upload Digitalbuilder2026/superresolution dist . --repo-type=space --delete="*" --commit-message="Deploy <sha>"`.
- Because upload auto-creates missing repos, the deploy workflow should **check the Space exists**
  first (`HfApi().repo_info(..., repo_type="space")`) and fail instead of silently creating a
  misconfigured repo. The user creates the Space once, manually.
- `--delete="*"` makes the Space mirror `dist/` exactly (stale hashed Vite assets are removed, and
  `.gitattributes` is kept). Copy the Space `README.md` into `dist/` before uploading so it survives.
- A deploy may land as several commits if `dist/` has many files, so it isn't strictly atomic. Our
  bundle is small, so in practice this is one commit. The smoke test checks a `version.txt` with the
  commit SHA.
- The skill claim "files > 10 MB must go through Git LFS (CLI handles it)" was not confirmed on this
  page. The CLI uploads over HTTP (with `hf_xet` by default), so no git/LFS setup is needed in CI.
