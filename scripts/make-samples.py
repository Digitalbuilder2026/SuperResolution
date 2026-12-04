#!/usr/bin/env python3
"""Make the two committed sample photos and their small "try it" versions.

Owner: research-analyst (backlog SR-005, decision PL-04).
Licences and sources: docs/assets-sources.md.

What it does
1. Copies the original PNGs, byte for byte, from the installed scikit-image
   0.26 data folder (skimage/data/) to samples/<name>.png, and checks each
   file's SHA-256 against the value recorded below and in
   docs/assets-sources.md.
2. Writes public/samples/<name>-128.png: resized with cv2.INTER_AREA so the
   longest side is exactly 128 px (aspect ratio kept, other side rounded to
   the nearest pixel, minimum 1).

Run (from the repo root, with the project venv):
    /path/to/venv/bin/python -I scripts/make-samples.py

Options:
    --src DIR   folder that holds the scikit-image originals
                (default: the data folder of the installed skimage package)
    --check     do not write anything; exit 1 if the committed files differ
                from what the script would produce

Needs: scikit-image 0.26.x (only to locate the originals), opencv-python
4.x, numpy. The output is deterministic for a given OpenCV version
(PNG compression level fixed at 9).
"""

from __future__ import annotations

import argparse
import hashlib
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np

REPO = Path(__file__).resolve().parent.parent
LONGEST_SIDE = 128
MAX_ORIGINAL_BYTES = 1_000_000  # SR-005: each original <= 1 MB

# name -> SHA-256 of the scikit-image 0.26.0 original (see docs/assets-sources.md)
SAMPLES: dict[str, str] = {
    "coffee": "cc02f8ca188b167c775a7101b5d767d1e71792cf762c33d6fa15a4599b5a8de7",
    "chelsea": "596aa1e7cb875eb79f437e310381d26b338a81c2da23439704a73c4651e8c4bb",
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def default_src() -> Path:
    import skimage  # imported only to find the data folder

    if not skimage.__version__.startswith("0.26."):
        print(f"warning: scikit-image {skimage.__version__}, expected 0.26.x", file=sys.stderr)
    return Path(skimage.__file__).resolve().parent / "data"


def small_size(width: int, height: int) -> tuple[int, int]:
    """(w, h) with the longest side = LONGEST_SIDE, aspect ratio kept."""
    if width >= height:
        return LONGEST_SIDE, max(1, round(height * LONGEST_SIDE / width))
    return max(1, round(width * LONGEST_SIDE / height)), LONGEST_SIDE


def make_small(original: Path) -> bytes:
    img = cv2.imread(str(original), cv2.IMREAD_UNCHANGED)
    if img is None:
        raise SystemExit(f"cannot read {original}")
    h, w = img.shape[:2]
    size = small_size(w, h)
    small = cv2.resize(img, size, interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".png", small, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    if not ok:
        raise SystemExit(f"cannot encode {original}")
    return np.asarray(buf).tobytes()


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", type=Path, default=None)
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    src = args.src or default_src()

    samples_dir = REPO / "samples"
    public_dir = REPO / "public" / "samples"
    if not args.check:
        samples_dir.mkdir(parents=True, exist_ok=True)
        public_dir.mkdir(parents=True, exist_ok=True)

    print(f"opencv {cv2.__version__}  src {src}")
    failures = 0
    for name, expected in SAMPLES.items():
        original = src / f"{name}.png"
        got = sha256(original)
        if got != expected:
            print(f"FAIL {original}: sha256 {got} != expected {expected}", file=sys.stderr)
            failures += 1
            continue
        if original.stat().st_size > MAX_ORIGINAL_BYTES:
            print(f"FAIL {original}: larger than {MAX_ORIGINAL_BYTES} bytes", file=sys.stderr)
            failures += 1
            continue

        dst_orig = samples_dir / f"{name}.png"
        dst_small = public_dir / f"{name}-{LONGEST_SIDE}.png"
        small_bytes = make_small(original)

        if args.check:
            if not dst_orig.exists() or sha256(dst_orig) != expected:
                print(f"FAIL {dst_orig.relative_to(REPO)} missing or differs", file=sys.stderr)
                failures += 1
            if not dst_small.exists() or dst_small.read_bytes() != small_bytes:
                print(f"FAIL {dst_small.relative_to(REPO)} missing or differs", file=sys.stderr)
                failures += 1
        else:
            shutil.copyfile(original, dst_orig)
            dst_small.write_bytes(small_bytes)

        small = cv2.imdecode(np.frombuffer(small_bytes, np.uint8), cv2.IMREAD_UNCHANGED)
        oh, ow = cv2.imread(str(original), cv2.IMREAD_UNCHANGED).shape[:2]
        print(
            f"{name}: original {ow}x{oh} {original.stat().st_size} B sha256 {expected[:12]}..."
            f" -> {dst_small.relative_to(REPO)} {small.shape[1]}x{small.shape[0]}"
            f" {len(small_bytes)} B sha256 {hashlib.sha256(small_bytes).hexdigest()}"
        )

    print("RESULT:", "ok" if failures == 0 else f"{failures} failure(s)")
    return 0 if failures == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
