# Decisions

| Date | Decision | Reason | Decided by |
|---|---|---|---|
| 2026-12-04 | Pin `@tensorflow/tfjs` to **4.11.0** exactly. | `upscaler@1.0.0` and every `@upscalerjs/*` model require `~4.11.0`. | User |
| 2026-12-04 | Deploy as a **public static Hugging Face Space**, with inference running in the browser only. | No server cost, and the image stays on the user's device. | User |
| 2026-12-04 | **Option A:** use UpscalerJS ESRGAN models (slim/medium/thick, plus MAXIM for deblurring). Line the app up with the course lab with three additions: (1) a bicubic baseline and a PSNR "Test mode" using the lab's `cv2.PSNR` convention (all channels, MAX 255); (2) model-load time and enhance time shown separately; (3) an honesty warning that AI invents detail on tiny inputs and text. Converting the lab's own FSRCNN/ESPCN/EDSR models to TF.js is deferred. | Simplest route that works now. Matches the lab's lessons ("sharper is not closer", "time what you mean", "restore vs invent"). | User |
