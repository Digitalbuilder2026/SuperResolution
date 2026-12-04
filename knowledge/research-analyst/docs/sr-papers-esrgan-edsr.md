# ESRGAN and EDSR papers (arXiv abstracts)
Source: https://arxiv.org/abs/1809.00219
Retrieved: 2026-12-04
Applies to: ESRGAN arXiv:1809.00219v2 (17 Sep 2018); EDSR arXiv:1707.02921v1 (10 Jul 2017)
Also fetched: https://arxiv.org/abs/1707.02921

## ESRGAN: Enhanced Super-Resolution Generative Adversarial Networks
- Authors: Xintao Wang, Ke Yu, Shixiang Wu, Jinjin Gu, Yihao Liu, Chao Dong, Chen Change Loy, Yu Qiao, Xiaoou Tang. ECCV 2018 workshop. DOI 10.48550/arXiv.1809.00219.
- Starts from SRGAN, whose "hallucinated details are often accompanied with unpleasant artifacts".
- Three changes: (1) **RRDB** (Residual-in-Residual Dense Block) without batch normalisation as the building block; (2) a **relativistic** discriminator that judges "relative realness"; (3) perceptual loss computed on features **before** activation.
- Claim: "consistently better visual quality with more realistic and natural textures than SRGAN"; first place in the PIRM2018-SR Challenge (a perceptual-quality challenge). Official code: github.com/xinntao/ESRGAN.

## EDSR: Enhanced Deep Residual Networks for Single Image Super-Resolution
- Authors: Bee Lim, Sanghyun Son, Heewon Kim, Seungjun Nah, Kyoung Mu Lee. CVPR 2017 workshop (NTIRE). DOI 10.48550/arXiv.1707.02921.
- Gains come from "removing unnecessary modules in conventional residual networks" and from a larger model with stabilised training. Also proposes MDSR, one model for several scales.
- Won the NTIRE2017 SR challenge (a fidelity/PSNR-oriented challenge) and the workshop best paper award.

## The distinction that matters
- ESRGAN is optimised for **perceived** realism (GAN + perceptual loss). Its own abstract talks about *hallucinated* detail and textures.
- EDSR is a PSNR-oriented residual CNN (it is the model that wins the lab's PSNR tables).
- So a GAN model can look sharper than bicubic yet score lower PSNR. Both papers are about bicubic-degraded benchmarks; neither abstract claims recovery of real-world text or identity.

## What this means for SuperResolution
- Our models are ESRGAN-family (`@upscalerjs/esrgan-*`, RRDN architecture). In Test mode, expect PSNR gains over bicubic to be **small or negative** on some images; that is a property of the training objective, not a bug. Report it.
- The lab's EDSR numbers are a fidelity reference, not a target our ESRGAN models must hit.
- Cite: Wang et al. 2018 (arXiv:1809.00219) and Lim et al. 2017 (arXiv:1707.02921) in the lab report. arXiv pages show the "arXiv non-exclusive distribution" licence for the papers: cite and link, do not copy figures.
