# Hugging Face download hosts (Hub docs)
Source: https://huggingface.co/docs/hub/en/models-downloading#downloading-behind-a-proxy-or-firewall
Retrieved: 2026-12-08
Applies to: Hugging Face Hub documentation, section "Downloading behind a proxy or firewall", as published on the retrieval date (the page shows no version number)

## Key points
- Hugging Face documents the hosts that serve file downloads. A firewall or proxy that allows `huggingface.co` alone can block downloads. The documented hosts are:
  - `us.aws.cdn.hf.co`
  - `us.gcp.cdn.hf.co`
  - `cdn-lfs-us-1.hf.co`
  - `cdn-lfs-eu-1.hf.co`
  - `cas-server.xethub.hf.co`
  - `cas-server.xethub-eu.hf.co`
  - `transfer.xethub.hf.co`
  - `transfer.xethub-eu.hf.co`
- Hugging Face says these hosts may change. It recommends allowing the `hf.co` suffix instead of listing hosts one by one.

## What this means for SuperResolution
- On the live Space, `.bin` weight files are redirected (302) to `us.aws.cdn.hf.co` (observed 2026-12-08, `docs/security/review-v0.1.md` section 7). That host is on this list.
- The accepted exception LIVE-1 (`docs/security/csp.md` section 1.6) therefore names the suffix `.hf.co`, not one host. It must not widen to `huggingface.co` or any other suffix.
- Re-check the host list at each E4 run. Other regions may use other hosts (not verified: only one US egress was tested).
- The e2e network guard stays strict (`127.0.0.1:4173` only). Do not add `hf.co` to it: local `vite preview` does not redirect.
