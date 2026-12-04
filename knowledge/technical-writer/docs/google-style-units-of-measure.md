# Units of measurement (Google developer documentation style guide)
Source: https://developers.google.com/style/units-of-measure
Retrieved: 2026-12-04
Applies to: Google developer documentation style guide, page "Last updated 2026-04-17 UTC"

## Key rules
- Put a nonbreaking space between a number and its unit: `64&nbsp;GB`, `25&nbsp;mm`. The guide marks `64GB` (no space) as not recommended. The rule applies in HTML and Markdown.
- No space for currency, percent or angle degrees: `$10`, `65%`, `180°`.
- When a number and unit modify a noun, don't hyphenate unless needed for clarity: "200 GB disk". But "a 128-bit system" is hyphenated.
- In a range, repeat the unit and use "to", not a hyphen: "-40 °C to 85 °C". A hyphen can be read as a minus sign.
- Hyphenate multiplied units: "40 person-hours".
- Use "per" rather than a slash when there is room ("requests per day"); a slash is acceptable in narrow table cells.
- Use the byte system the technology uses. Don't write MB when you mean MiB (decimal kB/MB/GB = powers of 1000; binary KiB/MiB/GiB = powers of 1024).

## What this means for SuperResolution
- Every number in the README, lab report and in-app text carries its unit: "27.72 dB", "370 ms", "38.57 MB". The guide asks for a nonbreaking space (`&nbsp;`) in Markdown source too. Team convention (not from the guide): in tables, put the unit in the column header, for example "PSNR (dB)", so cells hold bare numbers.
- Write ranges as "1.2 dB to 2.0 dB", not "1.2-2.0 dB". Note the lab text itself writes "1.2 to 2 dB"; when we quote the lab, we keep its wording in quotation marks and restate it in our own style elsewhere.
- Scale factors are not units of measure. Write them as "×2" or "x4" consistently; pick one per document.
- Model sizes: the lab gives model file sizes in MB (for example EDSR x4, 38.57 MB). Before stating a model size, check whether the source means MB or MiB and copy the source's unit; don't convert silently.
- Timings: say "ms" and state what was timed (load or enhance), per the lab's load-vs-enhance lesson.
