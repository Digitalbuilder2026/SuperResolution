# axe-core API: tags, run options, results
Source: https://github.com/dequelabs/axe-core/blob/develop/doc/API.md
Retrieved: 2026-12-04
Applies to: axe-core API doc on the `develop` branch (the example in this folder ran axe-core 4.14.1)

## Tags
- Each rule has one tag for its WCAG version/level, or `best-practice` if WCAG does not require it.
- WCAG level tags: `wcag2a`, `wcag2aa`, `wcag2aaa`, `wcag21a`, `wcag21aa`, `wcag22aa`.
- Criterion tags: `wcag111` = SC 1.1.1, etc. Use these to fill the "WCAG criterion" field in a finding.
- Other tags: `ACT`, `section508`, `TTv5`, `EN-301-549`, `RGAAv4`, `experimental` (off by default), `cat.*`.
- To run A and AA you must list **both** level tags; `runOnly` accepts `{type:'tag', values:[...]}`, an
  array, or a single string.

## Results
- Four arrays: `passes`, `violations`, `incomplete` ("needs review": could not decide pass/fail), `inapplicable`.
- Each result has `id`, `impact`, `tags`, `helpUrl`, and `nodes`; each node has `html`, `impact`, `target`
  (CSS selectors; extra entries mean iframe levels).
- `impact` is one of `minor`, `moderate`, `serious`, `critical` (null when passed).
- `resultTypes` limits which types get full node lists (others are capped at one node).

## What this means for SuperResolution
- Our gate is on `impact` serious/critical; `incomplete` items go to the manual list, not ignored.
- Always include `wcag22aa` in tag lists; 2.2 is the project target.
- Finding template: rule `id` + criterion tags + `target` selector + `helpUrl`.
- axe cannot judge everything (meaningful alt text, live-region wording, target-size edge cases, focus
  appearance); those stay manual.
