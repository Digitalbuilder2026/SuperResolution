# Decisions

| Date | Decision | Reason | Decided by |
|---|---|---|---|
| 2026-12-04 | Pin `@tensorflow/tfjs` to **4.11.0** exactly. | `upscaler@1.0.0` and every `@upscalerjs/*` model require `~4.11.0`. | User |
| 2026-12-04 | Deploy as a **public static Hugging Face Space**, with inference running in the browser only. | No server cost, and the image stays on the user's device. | User |
| 2026-12-04 | **Option A:** use UpscalerJS ESRGAN models (slim/medium/thick, plus MAXIM for deblurring). Line the app up with the course lab with three additions: (1) a bicubic baseline and a PSNR "Test mode" using the lab's `cv2.PSNR` convention (all channels, MAX 255); (2) model-load time and enhance time shown separately; (3) an honesty warning that AI invents detail on tiny inputs and text. Converting the lab's own FSRCNN/ESPCN/EDSR models to TF.js is deferred. | Simplest route that works now. Matches the lab's lessons ("sharper is not closer", "time what you mean", "restore vs invent"). | User |
| 2026-12-04 | Approve licence **BlueOak-1.0.0** (`graceful-fs@4.2.12`, pulled in by `upscaler > wireit`). | Permissive licence; flagged by the security review (LIC-1). | User |
| 2026-12-04 | Test mode shows **"identical (no error)"** when MSE = 0. Reports and CSV files keep OpenCV's value, 361.20 dB. | Clearer for users; still matches `cv2.PSNR` where parity matters. | User |
| 2026-12-04 | Show the **honesty warning** when the uploaded image's **longest side is under 64 px**. | The lab showed AI inventing detail on tiny inputs; 64 px is a simple, testable rule. | User |
| 2026-12-04 | CI and local development use **Node 22** (`engines: >=22.12`). | Current Vitest needs Node ≥ 22.12. | User |
