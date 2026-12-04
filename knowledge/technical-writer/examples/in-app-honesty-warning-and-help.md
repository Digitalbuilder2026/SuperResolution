# Example: in-app honesty warning and help text

## Purpose
Model copy for the honesty warning (Option A) and short help text next to the controls. The UI wording is owned by `ux-ui-designer`; the technical writer supplies and edits it. Accessibility markup is shown only as guidance for `frontend-engineer` and `accessibility-compat-tester`.

## Rules this example follows
- Every sentence is under 26 words and starts with the key point.
- Statements, not questions; no exclamation marks.
- The warning has a text label ("Note"), so it doesn't rely on colour.
- The message comes from the course lab: enhancement makes an image look sharper but adds no information, and on tiny details it can draw things that were never there.
- No numbers appear in user-facing copy, so no number can go stale or be misread as a promise about ESRGAN.

## Example text

### Honesty warning (shown with every enhanced result)

```text
Note: Enhanced images can look sharper than the original without being more accurate. The AI predicts missing detail and can add letters, numbers or facial features that were never there. Don't use an enhanced image as evidence.
```

### Help text

```text
Pixelated / low-res: Makes a small image 2 or 4 times larger.
Blurry: Sharpens a full-size image without changing its size.
Bicubic: Blends the existing pixels. It looks softer but adds nothing new.
Test mode: Measures how close each result is to a sharp original you provide. Higher PSNR means closer.
Load time: Time to download and prepare the AI model. The first run is the slowest.
Enhance time: Time to process your image after the model is ready.
Pixel art: For sprites and icons, nearest-neighbour scaling keeps hard edges better than AI.
```

### Error message

Confirm the accepted formats with `frontend-engineer` before shipping this string.

```text
This file can't be opened. Choose a PNG, JPEG or WebP image.
```

### Markup guidance (not copy)
- Render the warning as visible text near the result, not only in a tooltip.
- Announce enhancement start, finish and errors through one `aria-live="polite"` region, not every progress percent.

## Checked against
- `../docs/courselabs-lab-cv-20-findings.md`: the warning paraphrases the lab's standard ("adds no information", "draws letters that were never there", no enhanced image "as if it were evidence").
- `../docs/google-style-accessible-docs.md`: sentences under 26 words; no question or exclamation marks; text cue in addition to colour; error says what went wrong and how to fix it.
- `../docs/microsoft-style-voice-top-tips.md`: contractions ("can't", "Don't"); sentence case; plain words instead of jargon.

## Verified
Checker: `/tmp/claude-0/s/384962249436/scratchpad/knowledge-work/technical-writer/check_md.py` (scratchpad, not in the repo). It checks heading levels and trailing punctuation (outer file and fenced Markdown samples), one level-1 heading, link text, sentences of 26 words or more in the samples and, when a source file is given, that every decimal number in the samples appears in that source. It does not check integers, the meaning of sentences or whether links resolve.

Command (run from the repo root on 2026-12-04):

```
python3 -I /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/technical-writer/check_md.py knowledge/technical-writer/examples/in-app-honesty-warning-and-help.md
```

Output:

```
file: knowledge/technical-writer/examples/in-app-honesty-warning-and-help.md
headings checked, fenced samples: 3, links: []
sample words: 142; sentences >=26 words: none
RESULT: PASS
```
