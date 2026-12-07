import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

// CSP strings from docs/security/csp.md section 1. Injected at build time only (never in `vite dev`),
// so the source HTML files carry no CSP meta and e2e/a11y (vite preview) test the production policy.
export const APP_CSP =
  "default-src 'self'; script-src 'self'; worker-src 'self'; connect-src 'self'; img-src 'self' blob: data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";
export const DOC_CSP =
  "default-src 'self'; script-src 'none'; worker-src 'none'; connect-src 'none'; img-src 'self' data:; style-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'";

export function cspMeta(): Plugin {
  return {
    name: 'sr-csp-meta',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (/http-equiv=["']Content-Security-Policy/i.test(html)) {
          throw new Error(`CSP meta already present in ${ctx.filename}; it is injected by sr-csp-meta only`);
        }
        const page = ctx.filename.split(/[\\/]/).pop();
        const content = page === 'index.html' ? APP_CSP : DOC_CSP;
        return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content }, injectTo: 'head-prepend' }];
      },
    },
  };
}

// SEC-1: ship the licence texts with the site (Apache-2.0 for tfjs needs a copy; MIT notices). Emitted from the repo
// root files at build time, so there is no second copy to keep in sync.
export function licenceFiles(): Plugin {
  return {
    name: 'sr-licence-files',
    apply: 'build',
    generateBundle() {
      for (const fileName of ['THIRD_PARTY_NOTICES.md', 'LICENSE']) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(resolve(import.meta.dirname, fileName), 'utf8') });
      }
    },
  };
}

export default defineConfig({
  // Relative URLs: the build works at any path (HF Space iframe, /subdir/).
  base: './',
  plugins: [cspMeta(), licenceFiles()],
  worker: { format: 'es' },
  build: {
    target: 'es2022',
    // tfjs is large by nature; it lives in the lazy worker chunk, so raise the limit instead of hiding it.
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        howItWorks: resolve(import.meta.dirname, 'how-it-works.html'),
        resources: resolve(import.meta.dirname, 'resources.html'),
      },
    },
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
