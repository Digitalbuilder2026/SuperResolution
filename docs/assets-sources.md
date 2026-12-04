# Asset sources and licences

Owner: research-analyst (Ravi) · Backlog: SR-005 · Decision: PL-04 · Checked: 2026-12-04

Every image committed to this repo that we did not make ourselves is listed here, with the licence quoted from a primary source. Generated test fixtures (`tests/fixtures/`, made by `scripts/make-fixtures.mjs`) are our own and are not listed.

## Result

| Sample | Committed original | "Try it" version (app, e2e) | Licence | Decision |
|---|---|---|---|---|
| Coffee cup | `samples/coffee.png` (600 x 400, 466,706 B) | `public/samples/coffee-128.png` (128 x 85) | **CC0** ("No copyright restrictions. CC0 by the photographer (Rachel Michetti).") | **Used** |
| Chelsea the cat | `samples/chelsea.png` (451 x 300, 240,512 B) | `public/samples/chelsea-128.png` (128 x 85) | **CC0** ("No copyright restrictions. CC0 by the photographer (Stefan van der Walt).") | **Used** |
| Astronaut (Eileen Collins) | not committed | not committed | **Public domain** (NASA; "No known copyright restrictions, released into the public domain.") | Fallback only, not needed |
| motorcycle_left | not committed | not committed | not checked | Not needed |

Both first choices of PL-04 are CC0, so the fallback was not used. PL-04 can move from "provisional" to "confirmed" (Project Lead's call, see Handoff in the SR-005 report).

Sorted by file name, `public/samples/` holds `chelsea-128.png` then `coffee-128.png`.

## Evidence per image

Primary source: the scikit-image 0.26.0 API reference for `skimage.data`, which is generated from the docstrings in the scikit-image source (`src/skimage/data/_fetchers.py` at tag v0.26.0). I fetched the page and also read the same docstrings in the installed package; the text is identical in both.

- Docs page: https://scikit-image.org/docs/stable/api/skimage.data.html (page title "skimage.data — skimage 0.26.0 documentation", HTTP 200), retrieved **2026-12-04** with Firecrawl (`maxAge: 0`, live fetch).
- Source (linked from that page): https://github.com/scikit-image/scikit-image/blob/v0.26.0/src/skimage/data/_fetchers.py
- Installed copy: scikit-image **0.26.0** wheel, `skimage/data/_fetchers.py`, in the project's Python venv, read on 2026-12-04.

### coffee.png

Docs anchor: https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.coffee (source lines L933-L949). Retrieved 2026-12-04. Quote:

> Coffee cup.
>
> This photograph is courtesy of Pikolo Espresso Bar. It contains several elliptical shapes as well as varying texture (smooth porcelain to coarse wood grain).
>
> Returns: coffee (400, 600, 3) uint8 ndarray
>
> Notes
>
> No copyright restrictions.  CC0 by the photographer (Rachel Michetti).

- File: `skimage/data/coffee.png`, 466,706 bytes, SHA-256 `cc02f8ca188b167c775a7101b5d767d1e71792cf762c33d6fa15a4599b5a8de7`.
- Attribution (not required by CC0, given as courtesy): "Coffee cup" photo by Rachel Michetti, courtesy of Pikolo Espresso Bar, CC0, via scikit-image.

### chelsea.png

Docs anchor: https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.chelsea (source lines L911-L926; `skimage.data.cat` is an alias of the same function). Retrieved 2026-12-04. Quote:

> Chelsea the cat.
>
> An example with texture, prominent edges in horizontal and diagonal directions, as well as features of differing scales.
>
> Returns: chelsea (300, 451, 3) uint8 ndarray
>
> Notes
>
> No copyright restrictions.  CC0 by the photographer (Stefan van der Walt).

- File: `skimage/data/chelsea.png`, 240,512 bytes, SHA-256 `596aa1e7cb875eb79f437e310381d26b338a81c2da23439704a73c4651e8c4bb`.
- Attribution (courtesy): "Chelsea the cat" photo by Stefan van der Walt, CC0, via scikit-image.

### astronaut.png (fallback, not committed)

Docs anchor: https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut (source lines L403-L422). Retrieved 2026-12-04. Quote:

> Color image of the astronaut Eileen Collins.
>
> Photograph of Eileen Collins, an American astronaut. She was selected as an astronaut in 1992 and first piloted the space shuttle STS-63 in 1995. She retired in 2006 after spending a total of 38 days, 8 hours and 10 minutes in outer space.
>
> This image was downloaded from the NASA Great Images database <https://flic.kr/p/r9qvLn>`__.
>
> No known copyright restrictions, released into the public domain.

- File: `skimage/data/astronaut.png`, 791,555 bytes, SHA-256 `88431cd9653ccd539741b555fb0a46b61558b301d4110412b5bc28b5e3ea6cb5`.
- Note if it is ever used: it shows a real, identifiable person. NASA media guidelines (not checked here) restrict implying endorsement. Not needed now.

### What the package licence says

`scikit_image-0.26.0.dist-info/LICENSE.txt` (BSD-3-Clause for the code, plus BSD-2-Clause and MIT for named files) has **no entry for the data images**, and `skimage/data/README.txt` only explains `download_all()`. So the per-image docstrings above are the only licence statements scikit-image publishes for these files. I found no conflicting statement.

## How the committed files are made

`scripts/make-samples.py` (run with the project venv: `<venv>/bin/python -I scripts/make-samples.py`):

1. Checks each original's SHA-256 against the values above and that it is at most 1 MB, then copies it byte for byte to `samples/<name>.png`.
2. Resizes with `cv2.resize(..., interpolation=cv2.INTER_AREA)` so the longest side is 128 px (other side rounded: 400 x 128 / 600 = 85.3 -> 85; 300 x 128 / 451 = 85.1 -> 85), and writes `public/samples/<name>-128.png` with PNG compression 9.
3. `--check` rebuilds in memory and exits 1 if a committed file differs.

Run on 2026-12-04 (opencv 4.10.0, scikit-image 0.26.0):

```
coffee:  original 600x400 466706 B -> public/samples/coffee-128.png  128x85 22209 B sha256 9510a44caa5bef3e8623ad223412fc1a4ab8a2dc9868ff69492957a42bdd82c0
chelsea: original 451x300 240512 B -> public/samples/chelsea-128.png 128x85 21514 B sha256 5ccc6829a3fd6fb9987e9227a536f0a31995a44e906ae1f26bfbf008eac56f1f
RESULT: ok
```

A second run and `--check` gave the same bytes. A negative test (`--src` pointing at a scratch folder where `coffee.png` was replaced by another image) failed with a SHA-256 mismatch and exit 1.

Notes:
- libpng prints "iCCP: known incorrect sRGB profile" when reading the originals: they carry an embedded ICC profile that libpng flags. It is harmless. The 128 px files are written by OpenCV without an ICC profile (plain 8-bit RGB).
- Changes to the derived images are licence-free: CC0 waives all rights, including in adaptations.

## Not verified

- I did not find a CC0 deed or statement published by the photographers themselves (Rachel Michetti, Stefan van der Walt); the CC0 statement is scikit-image's, in its official docs and source. I judge the project's own official statement sufficient for this public static demo (residual risk: low).
- The NASA Flickr page (https://flic.kr/p/r9qvLn) was not fetched; the astronaut image is not used.
