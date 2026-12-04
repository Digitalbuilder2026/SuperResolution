# Write accessible documentation (Google developer documentation style guide)
Source: https://developers.google.com/style/accessibility
Retrieved: 2026-12-04
Applies to: Google developer documentation style guide, page "Last updated 2026-10-09 UTC"

## Key rules

### Ease of reading
- Break up walls of text with paragraphs, headings and lists.
- Aim for sentences under 26 words.
- Define acronyms and abbreviations the first time you use them.
- Put the most important information in the first sentence of a paragraph.
- Prefer direct, positive wording. The guide's example prefers "You can continue without a path" over "A missing path won't prevent you from continuing."
- Left-align text. Don't center or justify it.

### Headings
- Use a heading hierarchy and don't skip levels (an `h3` only after an `h2`; in Markdown `###` only after `##`).
- One level-1 heading for the page title.
- No empty headings. Headings should be descriptive and unique so readers can jump between them.

### Links
- Link text must make sense out of context. Don't use "click here" or "read this document".
- Use "see" for cross-references ("For more information, see ...").
- Say when a link does something unexpected, such as downloading a file or opening a new tab.

### Images
- Every image gets alt text that summarizes its intent; decorative images get empty alt text.
- Don't put new information only in an image. Give an equivalent text explanation.
- Don't use images of text, code or terminal output.

### Tables
- Introduce a table in the text before it, because not all screen readers announce tables.
- Header cells in the first row (and first column only if needed). Don't merge cells.
- Use a table only when it is the best way to present the information.

### Forms and messages
- Label every input with a `label` element, outside the field.
- Error messages say what went wrong and how to fix it.

### Rendering
- Don't use color, size or position as the main way to convey information; add a text cue.
- Don't use directional words such as "above" or "below". Use "preceding" or "following".
- Avoid "&" in place of "and" in text and headings.

## What this means for SuperResolution
- README and lab report: one `#` title, then `##`/`###` with no skipped levels. Our examples are checked with a heading-level script.
- Every figure in the lab report (before/after crops, PSNR charts) needs alt text, and the key numbers must also appear in a text table. A crop image must never be the only place a finding is stated.
- Introduce each PSNR table with a sentence that says what it compares, and keep tables unmerged.
- Error and warning copy in the app (upload too large, model failed to load) states the problem and the fix.
- The honesty warning must not rely on an amber color alone; it needs a text label such as "Note".
- Write "the following table", not "the table below".
