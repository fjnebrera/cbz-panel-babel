// Copia el worker y el wasm de libarchive.js a `public/libarchive` para que
// se sirvan como estáticos locales (sin CDN) en dev, build y preview.
// npm lo ejecuta automáticamente antes de `dev` y `build` (predev/prebuild),
// de modo que el repositorio no necesita committed artefactos duplicados.
import { cpSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const carpetaScripts = dirname(fileURLToPath(import.meta.url));
const raizProyecto = dirname(carpetaScripts);
const origen = join(raizProyecto, 'node_modules', 'libarchive.js', 'dist');
const destino = join(raizProyecto, 'public', 'libarchive');

mkdirSync(destino, { recursive: true });
cpSync(join(origen, 'worker-bundle.js'), join(destino, 'worker-bundle.js'));
cpSync(join(origen, 'libarchive.wasm'), join(destino, 'libarchive.wasm'));

console.log('libarchive.js: worker-bundle.js y libarchive.wasm copiados en public/libarchive/');
