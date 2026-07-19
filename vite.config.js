// vite.config.js
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    outDir: 'public/dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'frontend/src/main.js'),
        admin: resolve(__dirname, 'frontend/src/admin.js'),
      },
      output: {
        // Отключаем хэши в именах файлов, чтобы EJS всегда мог их найти по фиксированному имени
        entryFileNames: '[name].js',
        chunkFileNames: '[name].js',
        assetFileNames: '[name].[ext]',
      },
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // Отключаем надоедливые предупреждения Sass о устаревании @import и darken()
        silenceDeprecations: ['legacy-js-api', 'import', 'global-builtin', 'color-functions'],
      },
    },
  },
});