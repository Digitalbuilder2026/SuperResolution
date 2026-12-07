# make_golden.py: reference values for tests/unit/{metrics,bicubic,testMode}.test.ts.
# Run: <venv>/bin/python -I tests/fixtures/golden/make_golden.py tests/fixtures/golden
# Needs opencv(-contrib) 4.10.0, scikit-image 0.26.0, numpy. Images are synthetic
# (generated here, no third-party content). Pixels are stored as base64 RGBA.
import base64, json, sys
import numpy as np, cv2, skimage
from skimage.metrics import structural_similarity

out = sys.argv[1]
b64 = lambda a: base64.b64encode(np.ascontiguousarray(a, np.uint8).tobytes()).decode()

def synth(h, w, seed):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:h, 0:w]
    img = np.zeros((h, w, 3), np.float64)
    img[..., 0] = 128 + 60 * np.sin(xx / 5.0 + seed)
    img[..., 1] = 200 - 1.2 * yy
    img[..., 2] = 40 + 1.5 * xx
    img += rng.normal(0, 8, img.shape)
    img = np.clip(img, 0, 255).astype(np.uint8)
    cv2.circle(img, (w // 2, h // 2), min(h, w) // 4, (230, 20, 20), 2)
    cv2.putText(img, 'SR', (4, h - 6), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
    return img  # treated as RGB

def rgba(rgb, alpha=None):
    a = np.full(rgb.shape[:2] + (1,), 255, np.uint8) if alpha is None else alpha[..., None]
    return np.concatenate([rgb, a], axis=2)

def cv_psnr(t, r):  # cv2.PSNR over the 3 colour channels (lab convention)
    return float(cv2.PSNR(np.ascontiguousarray(t), np.ascontiguousarray(r)))

def sk_ssim(t, r):
    return float(structural_similarity(t, r, channel_axis=2, data_range=255, gaussian_weights=True,
                                       sigma=1.5, use_sample_covariance=False))

meta = dict(opencv=cv2.__version__, skimage=skimage.__version__, numpy=np.__version__,
            psnr='cv2.PSNR on R,G,B (MAX 255, no Y, no crop)',
            ssim='skimage structural_similarity(channel_axis=2, data_range=255, gaussian_weights=True, sigma=1.5, use_sample_covariance=False)')

# ---- metrics.json --------------------------------------------------------
cases = []
H = W = 60
for name, scale, seed, noise in [('bicubic-x2', 2, 1, 0), ('bicubic-x3', 3, 2, 0), ('bicubic-x4-noisy', 4, 3, 6)]:
    truth = synth(H, W, seed)
    small = cv2.resize(truth, (W // scale, H // scale), interpolation=cv2.INTER_CUBIC)
    test = cv2.resize(small, (W, H), interpolation=cv2.INTER_CUBIC)
    if noise:
        test = np.clip(test + np.random.default_rng(seed).normal(0, noise, test.shape), 0, 255).astype(np.uint8)
    # Random alpha on the test image: PSNR/SSIM must ignore it.
    alpha = np.random.default_rng(100 + seed).integers(0, 256, (H, W), dtype=np.uint8)
    mse = float(np.mean((test.astype(np.float64) - truth) ** 2))
    cases.append(dict(name=name, width=W, height=H, truth=b64(rgba(truth)), test=b64(rgba(test, alpha)),
                      psnr_cv2=cv_psnr(truth, test), mse=mse, ssim_skimage=sk_ssim(truth, test)))

t2 = np.zeros((2, 2, 3), np.uint8); r2 = t2.copy(); r2[0, 0, 0] = 10
tiny = dict(width=2, height=2, truth=b64(rgba(t2)), test=b64(rgba(r2)),
            psnr_cv2=cv_psnr(t2, r2), mse=float(np.mean((r2.astype(np.float64) - t2) ** 2)))
ident = synth(16, 16, 9)
identical = dict(psnr_cv2=cv_psnr(ident, ident.copy()), ssim_skimage=sk_ssim(ident, ident.copy()))
json.dump(dict(meta=meta, cases=cases, tiny2x2=tiny, identical=identical), open(f'{out}/metrics.json', 'w'), indent=1)

# ---- bicubic.json --------------------------------------------------------
truth = rgba(synth(H, W, 5), np.random.default_rng(7).integers(0, 256, (H, W), dtype=np.uint8))
resizes = []
for scale in (2, 3, 4):
    small = cv2.resize(truth, (W // scale, H // scale), interpolation=cv2.INTER_CUBIC)
    up = cv2.resize(small, (W, H), interpolation=cv2.INTER_CUBIC)
    resizes.append(dict(scale=scale, small=b64(small), restored=b64(up),
                        psnr_cv2_restored=cv_psnr(truth[..., :3], up[..., :3])))
odd_src = rgba(synth(23, 37, 11))
odd = dict(width=37, height=23, src=b64(odd_src), outW=50, outH=31,
           out=b64(cv2.resize(odd_src, (50, 31), interpolation=cv2.INTER_CUBIC)))
json.dump(dict(meta=meta, width=W, height=H, truth=b64(truth), degrade=resizes, odd=odd),
          open(f'{out}/bicubic.json', 'w'), indent=1)

print(json.dumps(dict(meta=meta,
    metrics=[(c['name'], c['psnr_cv2'], c['mse'], c['ssim_skimage']) for c in cases],
    tiny2x2=(tiny['psnr_cv2'], tiny['mse']), identical=identical,
    bicubic=[(r['scale'], r['psnr_cv2_restored']) for r in resizes]), indent=1))
