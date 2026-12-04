"""Bicubic vs ESPCN PSNR check, using the course lab's conventions.

Conventions (CourseLabs lab-cv-20 instructions, 2026-11-21, pages 4-6):
- Ground truth: a crop whose side divides by 2, 3 and 4 (384 x 384).
- Degrade: shrink with cv2.INTER_CUBIC (how the models' training pairs were made).
- Score: cv2.PSNR(result, truth) -> all channels, MAX = 255, no border crop, no Y conversion.
- Time model loading (readModel/setModel) separately from upsample().

Image: skimage.data.astronaut() (NASA photo, public domain; bundled with scikit-image).
Models: official ESPCN_x{2,3,4}.pb linked from the opencv_contrib dnn_superres README
(github.com/fannymonori/TF-ESPCN/tree/master/export, Apache-2.0).

Usage: python -I bicubic_vs_espcn_psnr.py <dir-containing-ESPCN_xN.pb>
"""
import hashlib
import os
import sys
import time

import cv2
import numpy as np
from skimage import data


def psnr_by_hand(a, b):
    mse = np.mean((a.astype(np.float64) - b.astype(np.float64)) ** 2)
    return float("inf") if mse == 0 else 10 * np.log10(255.0 ** 2 / mse)


def main(model_dir):
    rgb = data.astronaut()                      # 512 x 512 x 3, RGB
    truth = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)[64:448, 64:448].copy()  # 384 x 384, BGR like cv2.imread
    print(f"opencv {cv2.__version__}  truth {truth.shape}")
    print(f"{'scale':>5} {'method':>8} {'PSNR dB':>9} {'by hand':>9} {'load ms':>8} {'run ms':>8}")
    sr = cv2.dnn_superres.DnnSuperResImpl_create()
    for scale in (2, 3, 4):
        h, w = truth.shape[:2]
        small = cv2.resize(truth, (w // scale, h // scale), interpolation=cv2.INTER_CUBIC)

        t0 = time.perf_counter()
        up = cv2.resize(small, (w, h), interpolation=cv2.INTER_CUBIC)
        run_ms = (time.perf_counter() - t0) * 1000
        print(f"{scale:>5} {'Bicubic':>8} {cv2.PSNR(up, truth):9.2f} {psnr_by_hand(up, truth):9.2f} {'-':>8} {run_ms:8.2f}")

        path = os.path.join(model_dir, f"ESPCN_x{scale}.pb")
        sha = hashlib.sha256(open(path, "rb").read()).hexdigest()[:12]
        t0 = time.perf_counter()
        sr.readModel(path)
        sr.setModel("espcn", scale)
        load_ms = (time.perf_counter() - t0) * 1000
        sr.upsample(small)                       # warm-up, not timed
        t0 = time.perf_counter()
        out = sr.upsample(small)
        run_ms = (time.perf_counter() - t0) * 1000
        assert out.shape == truth.shape, (out.shape, truth.shape)
        print(f"{scale:>5} {'ESPCN':>8} {cv2.PSNR(out, truth):9.2f} {psnr_by_hand(out, truth):9.2f} {load_ms:8.2f} {run_ms:8.2f}  (sha256 {sha}...)")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
