# Apache License 2.0 (SPDX: Apache-2.0)
Source: https://spdx.org/licenses/Apache-2.0.html
Retrieved: 2026-12-04
Applies to: Apache License, Version 2.0 (January 2004), SPDX short identifier `Apache-2.0`

## Key points
- SPDX short identifier: `Apache-2.0`. Other pages for this licence: apache.org/licenses/LICENSE-2.0 and opensource.org/license/apache-2.0.
- Section 3 grants a patent licence from each contributor. That licence ends if you start patent litigation claiming that the Work infringes.
- Section 4 (Redistribution) applies when you distribute the Work or derivative works "in any medium, with or without modifications, and in Source or Object form". Its conditions:
  - (a) give recipients "a copy of this License";
  - (b) modified files must carry prominent notices that you changed them;
  - (c) keep the copyright, patent, trademark and attribution notices of the Source form;
  - (d) "If the Work includes a 'NOTICE' text file", include its attribution notices in a NOTICE file, in the docs, or in a display where third-party notices normally appear.

## What this means for SuperResolution
- `@tensorflow/tfjs` 4.11.0 and its sub-packages are Apache-2.0, and `@tensorflow/tfjs-layers` is declared "Apache-2.0 AND MIT". Our Space serves a minified bundle of them, which is distribution in Object form. So `THIRD_PARTY_NOTICES.md`, shipped in `dist/`, must include the full Apache-2.0 text, per 4(a).
- In the installed `node_modules/@tensorflow/*` packages, no NOTICE or LICENSE file was found (checked 2026-12-04 with `ls`). Requirement 4(d) is therefore currently not triggered by the npm tarballs. Re-check whenever tfjs is upgraded.
- Keep the licence banners that the bundler preserves. Do not strip `/*! ... */` comments in the Vite build without making sure THIRD_PARTY_NOTICES covers them.
