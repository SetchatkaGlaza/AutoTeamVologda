import { defineConfig, createLogger } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Пути вида /images/... в CSS берутся из public/ во время работы сайта — это нормально,
// поэтому прячем шумное предупреждение «didn't resolve at build time».
const logger = createLogger();
const warnOnce = logger.warnOnce;
const warn = logger.warn;
const quiet = (msg) => typeof msg === 'string' && msg.includes("didn't resolve at build time");
logger.warn = (msg, opts) => { if (!quiet(msg)) warn(msg, opts); };
logger.warnOnce = (msg, opts) => { if (!quiet(msg)) warnOnce(msg, opts); };

export default defineConfig({
  customLogger: logger,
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
