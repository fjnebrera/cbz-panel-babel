> [Read in English](README.md)

# CBZ Panel Babel

Visor web local de cómics digitales (`.cbz` y `.cbr`) con traducción contextual *in-place* renderizada directamente sobre los bocadillos y cajas de texto.

## Motivación

Este proyecto nace de una necesidad estrictamente personal y sin ánimo de lucro: superar la barrera idiomática con el inglés para poder leer cómics en su fecha de publicación original, sin esperar meses a una edición local, sin comerse spoilers y sin herramientas externas que rompan el ritmo de lectura.

## Filosofía del proyecto

- **Código abierto y sin ánimo de lucro.** Libre de usar, estudiar, modificar y compartir.
- **Privacidad total con modelo BYOK.** *Bring Your Own Key*: las funciones de IA se ejecutan en tu propio navegador con tu propia clave de API. Tus cómics nunca salen de tu dispositivo: este proyecto no tiene servidores.
- **Fiel al medio.** La traducción se superpone sobre el bocadillo original, como se supone que se lee un cómic: sin barras laterales.
- **Ligera por diseño.** HTML, CSS y TypeScript puro, pensada para leer en tablet y escritorio.

## Aviso sobre el contenido

CBZ Panel Babel es solo una herramienta de lectura: no incluye, aloja, distribuye ni enlaza cómics ni material protegido por derechos de autor.

## Arquitectura

Sin frameworks y sin backend: HTML, CSS y TypeScript puro empaquetados con [Vite](https://vite.dev/), sobre principios **SOLID + KISS**, con **arquitectura hexagonal** (puertos y adaptadores) y una disposición de estilo **DDD**. Un enrutador por formato decide, leyendo la firma real del archivo (magic bytes), qué adaptador abre cada cómic: las extensiones mienten, el contenido no:

```text
src/
├── main.ts                              # Raíz de composición (inyección manual de dependencias)
├── domain/                              # Cero dependencias externas
│   ├── entities/Comic.ts                # Raíz del agregado, inmutable y congelada
│   ├── entities/Pagina.ts               # Página inmutable
│   └── errores/ErroresDominio.ts        # ComicVacioError, ComicCifradoError, …
├── application/
│   ├── ports/LectorComicPort.ts         # Contrato sin tipos del DOM
│   └── use-cases/AbrirComicUseCase.ts
└── infrastructure/
    ├── adapters/EnrutadorLectorComicAdapter.ts   # Strategy: enrutado por magic bytes
    ├── adapters/compartido/rutasDePaginas.ts    # Filtrado y orden natural compartidos
    ├── adapters/compartido/detectarFormatoArchivo.ts
    ├── adapters/cbz/CbzZipAdapter.ts            # .cbz vía JSZip
    ├── adapters/cbz/mappers/ComicZipMapper.ts
    ├── adapters/cbr/CbrArchiveAdapter.ts        # .cbr (RAR4/RAR5) vía libarchive.js
    ├── adapters/cbr/mappers/ComicCbrMapper.ts
    └── ui/                                       # Visor responsive
        ├── visor/VisorComic.ts                   # Botones, teclado, swipe, arrastrar y soltar
        ├── visor/GestosTactiles.ts
        ├── visor/EntradaTeclado.ts
        └── estilos/visor.css
```

El adaptador `.cbr` ejecuta [libarchive.js](https://www.npmjs.com/package/libarchive.js) en un Web Worker con su WASM servido localmente desde el propio proyecto (copiado a `public/libarchive` por `scripts/copiar-libarchive.mjs`, que `predev`/`prebuild` invocan automáticamente): sin CDN, sin CORS y seguro para despliegues con subruta. Los tests unitarios (Vitest) viven junto al código que cubren: `Comic.test.ts`, `Pagina.test.ts`, `CbzZipAdapter.test.ts`, `CbrArchiveAdapter.test.ts`, `EnrutadorLectorComicAdapter.test.ts` y `detectarFormatoArchivo.test.ts`.

## Inicio rápido

```bash
npm install     # instalar dependencias
npm run dev     # arrancar el servidor de desarrollo y abrir un .cbz/.cbr
npm run test    # ejecutar la suite de Vitest
npm run build   # comprobar tipos (tsc -b) y compilar para producción
```

Abre un cómic con el botón **Abrir cómic…** o arrastrándolo sobre el visor. Pasa páginas con los botones en pantalla, las flechas ← / → del teclado o gestos de swipe.

## Estado y hoja de ruta

- [x] **Hito 1** — Lector local `.cbz` con orden natural de páginas, navegación (botones, teclado, swipe táctil) y tests unitarios con Vitest.
- [x] **Hito 1.5** — Soporte de archivos `.cbr` mediante un adaptador dedicado y enrutado por formato.
- [ ] **Hito 2** — Detección y traducción *in-place* de bocadillos mediante un adaptador compatible con OpenAI (BYOK) y caché en IndexedDB.
- [ ] **Hito 3** — Empaquetado como PWA instalable para lectura en tablet.

## Licencia

Se distribuye bajo la [Licencia Pública General Affero de GNU v3.0](LICENSE) — `AGPL-3.0-only`. En una línea: cualquier versión modificada que se distribuya o se sirva por red debe mantenerse abierta bajo la misma licencia.

**Componentes de terceros:** [jszip](https://www.npmjs.com/package/jszip) (MIT) y [libarchive.js](https://www.npmjs.com/package/libarchive.js) (MIT), que empaqueta [libarchive](https://www.libarchive.org/) (BSD) compilado a WebAssembly y servido localmente desde este repositorio.
