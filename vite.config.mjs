import { defineConfig } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: '/dist/',
  publicDir: false,
  build: {
    outDir: 'public/dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    cssCodeSplit: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'frontend/main.js'),
        admin: resolve(__dirname, 'frontend/admin.js'),
      },
      output: {
        // фиксированные имена — сервер подставляет ?v= для сброса кеша
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name].js',
        assetFileNames: (info) => (/\.(woff2?|ttf)$/.test(info.names?.[0] || info.name || '') ? 'fonts/[name][extname]' : '[name][extname]'),
      },
    },
  },
  css: {
    preprocessorOptions: { scss: { api: 'modern-compiler' } },
  },
});
