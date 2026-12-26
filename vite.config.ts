import { copyFileSync, createReadStream, mkdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Serves the speech runtime from our own site, so the recitation coach does not load code from anywhere else. */
function speechRuntime(): Plugin {
  const from = resolve(__dirname, 'node_modules/onnxruntime-web/dist');
  const files = ['ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs'];
  let out = 'dist';
  return {
    name: 'speech-runtime',
    configResolved: (c) => { out = resolve(c.root, c.build.outDir); },
    configureServer: (s) => {
      s.middlewares.use((req, res, next) => {
        const f = files.find((x) => req.url?.split('?')[0]?.endsWith(`/ort/${x}`));
        if (!f) return next();
        res.setHeader('Content-Type', f.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
        res.setHeader('Content-Length', statSync(resolve(from, f)).size);
        createReadStream(resolve(from, f)).pipe(res);
      });
    },
    closeBundle: () => { mkdirSync(resolve(out, 'ort'), { recursive: true }); for (const f of files) copyFileSync(resolve(from, f), resolve(out, 'ort', f)); },
  };
}

export default defineConfig({
  base: './',
  resolve: { alias: [
    { find: '@', replacement: resolve(__dirname, 'src') },
    // The coach runs on the processor only. The full build would add a 29 MB graphics runtime that is never used.
    { find: 'onnxruntime-web/all', replacement: resolve(__dirname, 'node_modules/onnxruntime-web/dist/ort.wasm.min.mjs') },
  ] },
  build: { target: 'es2022', chunkSizeWarningLimit: 700 },
  plugins: [
    react(), tailwind(), speechRuntime(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icon-180.png', 'fonts/UthmanicHafs.ttf'],
      manifest: {
        name: 'Al Surah', short_name: 'Al Surah', description: 'Learn, recite and remember the Quran, one surah at a time.',
        theme_color: '#f6f2ea', background_color: '#f6f2ea', display: 'standalone', start_url: './#/today', scope: './', categories: ['education', 'kids'],
        icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
      },
      workbox: {
        // Fatiha and Juz Amma are ready offline straight away. Every other surah is kept after it is first opened.
        globPatterns: ['**/*.{js,css,html,svg,woff2,ttf}', 'data/surah/001.json', 'data/surah/{078,079,08?,09?,1??}.json', 'data/timing/*/{001,078,079,08?,09?,1??}.json'],
        globIgnores: ['ort/**', '**/web-*.js'],
        maximumFileSizeToCacheInBytes: 3_000_000,
        runtimeCaching: [{ urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.includes('/worlds/'), handler: 'CacheFirst', options: { cacheName: 'places-v1', expiration: { maxEntries: 40 } } }, { urlPattern: ({ url, sameOrigin }) => sameOrigin && /\/(data|ort)\//.test(url.pathname), handler: 'CacheFirst', options: { cacheName: 'quran-data-v2', expiration: { maxEntries: 400 } } }],
      },
    }),
  ],
  test: { environment: 'jsdom', include: ['tests/unit/**/*.test.ts'] },
});
