import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// `sandwright dashboard` serves the built UI and the API on the same port.
// It answers only to a localhost Host header, hence changeOrigin.
const API_PROXY = { '/api': { target: 'http://localhost:4477', changeOrigin: true } };

// The barrels in these folders import every module. Without this, a lazy page's pure helpers
// land in the main chunk, as that chunk imports each barrel.
const PURE_MODULES = /\/src\/(shared|run-view)\//;

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { treeshake: { moduleSideEffects: (id) => !PURE_MODULES.test(id) } },
  },
  server: { proxy: API_PROXY },
  preview: { proxy: API_PROXY },
});
