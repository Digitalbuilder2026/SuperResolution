# Example: lab report "Results" and "Discussion" sections

## Purpose
A model for `docs/report/lab-report.md` §4 and §5. It shows how to present published lab numbers with their source, keep them apart from our own measurements, state the metric convention, and discuss "restore vs invent" honestly.

## Rules this example follows
- Every number in the sample comes from CourseLabs lab-cv-20 instructions, 2026-11-21. No SuperResolution (ESRGAN) numbers appear, because none exist yet in `docs/report/results.md`. The ESRGAN table is left as a marked placeholder.
- The lab's models (OpenCV EDSR and others) are named. They are never presented as our model.

## Example text

```markdown
## 4 Results

### 4.1 Metric and timing conventions

We report PSNR (peak signal-to-noise ratio) in decibels (dB). We compute it as OpenCV's `cv2.PSNR` does: mean squared error over all colour channels, a peak value of 255, and no border crop. Higher is closer to the original. A gain of about 3 dB means about half the squared error. We time model loading and image enhancement separately, and start the enhancement clock only after the model has loaded.

### 4.2 Reference results from the course lab

The following table repeats the course lab's benchmark on a 384 by 384 crop of the wasp photograph. The lab shrank the crop with bicubic interpolation and enlarged it again with each OpenCV model. These are the lab's numbers, not ours.

| Scale | Bicubic (dB) | FSRCNN (dB) | ESPCN (dB) | LapSRN (dB) | EDSR (dB) |
|---|---|---|---|---|---|
| x2 | 27.26 | 27.79 | 27.98 | 27.53 | 29.09 |
| x3 | 23.42 | 23.97 | 24.18 | no model | 25.41 |
| x4 | 22.59 | 23.13 | 23.27 | 23.10 | 23.77 |

Source: CourseLabs lab-cv-20 instructions, 2026-11-21, page 6.

On this photograph every network beat bicubic at every scale. EDSR led bicubic by 1.8 dB at x2, 2.0 dB at x3 and 1.2 dB at x4. The lead is smallest at x4, where 15 of every 16 output pixels are missing from the input.

The gain has a cost. On the lab's test machine, EDSR took 0.66 s to enhance at x4, against 2 ms for ESPCN.

### 4.3 Results for this app

TODO(cv-ml-engineer): copy the bicubic and ESRGAN rows from `docs/report/results.md`. Include the image set, scale, PSNR (dB), load time (ms) and enhance time (ms). Do not fill this table from any other source.

## 5 Discussion

### 5.1 Sharper is not the same as closer

The lab tested where a network stops restoring and starts inventing. It drew the word RESOLUTION with letters 5 px, 4 px and 3 px tall, then enlarged each 4 times with bicubic and with EDSR.

| Letter height | Bicubic (dB) | EDSR (dB) |
|---|---|---|
| 5 px | 16.81 | 16.74 |
| 4 px | 16.08 | 14.40 |
| 3 px | 14.36 | 14.69 |

Source: CourseLabs lab-cv-20 instructions, 2026-11-21, page 7.

At 4 px, EDSR scored 1.7 dB lower than bicubic, yet its output looked better: crisp strokes and clean gaps. Several of its letters were not the letters of RESOLUTION. The network drew what blobs of that size usually were in its training photographs. Bicubic stayed soft, but it showed only what the small image held.

### 5.2 What this means for users of the app

ESRGAN is a different network from EDSR, so the lab's numbers do not predict ours. The lesson carries over: when the input is too small to pin down the answer, a learned model still produces a confident answer. For that reason the app shows the bicubic result next to the ESRGAN result. It offers Test mode with PSNR against a known original. It also warns users not to treat enhanced text, number plates or faces as evidence.
```

## Checked against
- `../docs/courselabs-lab-cv-20-findings.md`: every number and its page; the scope warning (lab models are not ESRGAN).
- `../docs/google-style-accessible-docs.md`: each table is introduced by a sentence before it; header row only; no merged cells; heading levels not skipped.
- `../docs/google-style-units-of-measure.md`: units in column headers ("Bicubic (dB)"); units repeated in prose ("1.8 dB at x2, 2.0 dB at x3 and 1.2 dB at x4").
- `../docs/microsoft-style-voice-top-tips.md`: short sentences, active voice, sentence-case headings.

## Verified
Checker: `/tmp/claude-0/s/384962249436/scratchpad/knowledge-work/technical-writer/check_md.py` (scratchpad, not in the repo). It checks heading levels and trailing punctuation (outer file and fenced Markdown samples), one level-1 heading, link text, sentences of 26 words or more in the samples and, when a source file is given, that every decimal number in the samples appears in that source. It does not check integers, the meaning of sentences or whether links resolve.

Command (run from the repo root on 2026-12-04):

```
python3 -I /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/technical-writer/check_md.py knowledge/technical-writer/examples/lab-report-results-section.md /tmp/claude-0/s/384962249436/scratchpad/knowledge-work/lab-instructions.txt
```

Output:

```
file: knowledge/technical-writer/examples/lab-report-results-section.md
headings checked, fenced samples: 1, links: []
sample words: 532; sentences >=26 words: none
decimal numbers in samples: 25; not found in source: none
RESULT: PASS
```
