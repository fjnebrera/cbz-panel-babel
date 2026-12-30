import { fileURLToPath, URL } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * libarchive.js arrastra un fallback por defecto: si no se le pasa
 * `workerUrl`, usa `new URL("./worker-bundle.js", import.meta.url)`. Al
 * empaquetar, Vite detecta ese patrón y emite el worker como asset muerto
 * en `dist/assets` (61 kB que jamás se piden, porque el adaptador siempre
 * pasa su propia `workerUrl`). Este mini-plugin reescribe el fallback para
 * que apunte a la copia local de `public/libarchive`, donde ya vive el
 * `libarchive.wasm` que el worker espera encontrar a su lado: sin CDN,
 * sin asset duplicado y con un default que funciona.
 */
const fallbackWorkerLocal = (): Plugin => ({
  name: 'libarchive-fallback-worker-local',
  transform(codigo, id) {
    if (!id.includes('libarchive.js/dist/libarchive.js')) return;
    const reescrito = codigo.replace(
      'new URL("./worker-bundle.js",import.meta.url)',
      '"libarchive/worker-bundle.js"',
    );
    return reescrito === codigo ? undefined : { code: reescrito, map: null };
  },
});

export default defineConfig({
  plugins: [fallbackWorkerLocal()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
