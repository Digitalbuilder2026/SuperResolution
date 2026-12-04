# npm audit (CLI v10)
Source: https://docs.npmjs.com/cli/v10/commands/npm-audit
Retrieved: 2026-12-04
Applies to: npm CLI v10 (the docs page shows 10.9.11; the local toolchain is npm 10.9.9 on Node v22.23.5)

## Key points
- `npm audit` "submits a description of the dependencies configured in your project to your default registry and asks for a report of known vulnerabilities."
- It exits with 0 when no vulnerabilities are found. By default it exits non-zero if it finds any. `--audit-level=<info|low|moderate|high|critical|none>` sets the failure threshold. It "does not filter the report output, it simply changes the command's failure threshold."
- "By default npm requires a package-lock or shrinkwrap in order to run the audit." `--no-package-lock` gives results that "may be different with every run".
- `--omit=dev` (or `optional`, `peer`) leaves those packages out of the payload sent to the Bulk Advisory endpoint, so dev-only advisories are not reported.
- `npm audit signatures` checks registry signatures and provenance attestations of the downloaded packages.
- `npm audit fix` runs a full `npm install`. `--force` may install SemVer-major changes outside your declared ranges. The docs warn: "If you don't have a clear idea of what you want to do, it is strongly recommended that you do not use this option!"
- `--ignore-scripts` stops npm from running install and lifecycle scripts of packages.

## What this means for SuperResolution
- The CI gate is `npm audit --omit=dev --audit-level=high`. A high or critical advisory in a runtime dependency blocks the release. Moderate and lower still appear in the output, so read them.
- Never run `npm audit fix --force` here. It can break the `@tensorflow/tfjs 4.11.0` pin, which needs Project Lead approval to change. Fixes go through a PR that keeps `npm ls @tensorflow/tfjs` at a single 4.11.0.
- `package-lock.json` must be committed, or audit results will not be reproducible.
- Consider adding `npm audit signatures` to CI as a cheap supply-chain check. The devops-release-engineer owns that change.
- The audit sends package names and versions to the registry. This is fine for this public project, but note it if a private registry is ever used.
