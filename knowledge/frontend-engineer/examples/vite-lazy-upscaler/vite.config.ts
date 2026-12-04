import { defineConfig } from 'vite';

export default defineConfig({
  // Relative URLs: the build works at any path (HF Space iframe, /subdir/, file preview).
  base: './',
  build: {
    target: 'es2022',
    // tfjs is large by nature; raise the warning limit instead of hiding it with manual chunks.
    chunkSizeWarningLimit: 2000,
  },
});
