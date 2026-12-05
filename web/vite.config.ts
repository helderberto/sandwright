import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// `sandwright dashboard` serves the built UI and the API on the same port.
// It answers only to a localhost Host header, hence changeOrigin.
const API_PROXY = { '/api': { target: 'http://localhost:4477', changeOrigin: true } };

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { outDir: 'dist', emptyOutDir: true },
  server: { proxy: API_PROXY },
  preview: { proxy: API_PROXY },
});
