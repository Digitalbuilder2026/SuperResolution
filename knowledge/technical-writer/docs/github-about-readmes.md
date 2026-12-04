# About the repository README file (GitHub Docs)
Source: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes
Retrieved: 2026-12-04
Applies to: GitHub Docs, version "free-pro-team@latest" (GitHub.com) as of the retrieval date

## Key points
- A README is often the first thing a visitor sees. GitHub says README files typically cover:
  - what the project does
  - why it is useful
  - how users can get started
  - where users can get help
  - who maintains and contributes to it
- GitHub surfaces a README from the hidden `.github` directory, the repository root, or `docs/`. If several exist, the order is `.github`, then root, then `docs`.
- Content beyond 500 KiB is truncated when the README is viewed on GitHub.
- GitHub auto-generates a table of contents ("Outline") from headings, so good headings double as navigation.
- Every heading gets an anchor, so you can link to sections.
- Use **relative links** for files in the repo, for example `[Contribution guidelines for this project](docs/CONTRIBUTING.md)`. GitHub rewrites them for the current branch, and they keep working in clones; absolute links may not.
- Link text must stay on one line or the link breaks.
- A README should contain only what developers need to get started using and contributing; longer documentation belongs elsewhere (GitHub suggests wikis).

## What this means for SuperResolution
- Repo `README.md` sections map to GitHub's list: what it does (one paragraph and live Space link), why (browser-only, private, no upload to a server), get started (`npm ci && npm run dev`), usage, how it works, help (issues), credits and licence.
- Keep the README short. Put the lab report in `docs/report/lab-report.md` and link to it with a relative link, for example `[lab report](docs/report/lab-report.md)`. We have no wiki; `docs/` plays that role.
- Use relative links for every in-repo file (`docs/decisions.md`, `THIRD_PARTY_NOTICES.md`), absolute links only for external pages (the Space, upstream projects).
- Choose headings that read well in GitHub's generated outline: "Usage", "How it works", "Limits and honesty", "Credits".
- Only one README should be at the repo root. The Space has its own README with YAML front-matter in the Space repo (see `huggingface-spaces-config-reference.md`); don't add a second README in `.github/` or `docs/`, because it would change which file GitHub shows.
