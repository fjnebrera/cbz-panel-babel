> [Leer en español](README.es.md)

# CBZ Panel Babel

A local web reader for digital comics (`.cbz` and `.cbr`) with contextual *in-place* translation rendered directly on the speech bubbles and text boxes.

## Motivation

This project was born from a strictly personal, non-profit need: overcoming the language barrier with English so comics can be read on their original publication date — without waiting months for a local edition, without spoilers, and without external tools that break the reading rhythm.

## Project Philosophy

- **Open source and non-profit.** Free to use, study, modify and share.
- **Full privacy with a BYOK model.** *Bring Your Own Key*: AI-powered features run in your own browser with your own API key. Comics never leave your device — this project runs no servers.
- **Faithful to the medium.** Translation is overlaid on the original speech bubble, the way a comic is meant to be read — no side panels.
- **Light by design.** Vanilla HTML, CSS and TypeScript, built for tablet and desktop reading.

## Content Disclaimer

CBZ Panel Babel is a reading tool only. It does not include, host, distribute or link to comics or any copyright-protected material.

## Architecture

No frameworks, no backend: vanilla HTML, CSS and TypeScript bundled with [Vite](https://vite.dev/), built on **SOLID + KISS** principles with a **Hexagonal (Ports & Adapters)** architecture and a **DDD**-shaped layout. A format router decides by real file signature (magic bytes) which adapter opens each comic — extensions lie, contents don't:

```text
src/
├── main.ts                              # Composition root (manual dependency injection)
├── domain/                              # Zero external dependencies
│   ├── entities/Comic.ts                # Aggregate root, immutable and frozen
│   ├── entities/Pagina.ts               # Immutable page
│   └── errores/ErroresDominio.ts        # ComicVacioError, ComicCifradoError, …
├── application/
│   ├── ports/LectorComicPort.ts        # Contract, free of DOM types
│   └── use-cases/AbrirComicUseCase.ts
└── infrastructure/
    ├── adapters/EnrutadorLectorComicAdapter.ts   # Strategy: routing by magic bytes
    ├── adapters/compartido/rutasDePaginas.ts    # Shared filtering + natural sort
    ├── adapters/compartido/detectarFormatoArchivo.ts
    ├── adapters/cbz/CbzZipAdapter.ts            # .cbz via JSZip
    ├── adapters/cbz/mappers/ComicZipMapper.ts
    ├── adapters/cbr/CbrArchiveAdapter.ts        # .cbr (RAR4/RAR5) via libarchive.js
    ├── adapters/cbr/mappers/ComicCbrMapper.ts
    └── ui/                                       # Responsive viewer
        ├── visor/VisorComic.ts                   # Buttons, keyboard, swipe, drag & drop
        ├── visor/GestosTactiles.ts
        ├── visor/EntradaTeclado.ts
        └── estilos/visor.css
```

The `.cbr` adapter runs [libarchive.js](https://www.npmjs.com/package/libarchive.js) in a Web Worker with its WASM served locally from the project itself (copied to `public/libarchive` by `scripts/copiar-libarchive.mjs`, which `predev`/`prebuild` invoke automatically): no CDN, no CORS, and safe for subpath deployments. Unit tests (Vitest) sit next to the code they cover: `Comic.test.ts`, `Pagina.test.ts`, `CbzZipAdapter.test.ts`, `CbrArchiveAdapter.test.ts`, `EnrutadorLectorComicAdapter.test.ts` and `detectarFormatoArchivo.test.ts`.

## Quick Start

```bash
npm install     # install dependencies
npm run dev     # start the dev server and open a .cbz/.cbr
npm run test    # run the Vitest suite
npm run build   # type-check (tsc -b) and build for production
```

Open a comic with the **Open comic…** button or by dragging it onto the reader. Turn pages with the on-screen buttons, the ← / → arrow keys or touch swipes.

## Status & Roadmap

- [x] **Milestone 1** — Local `.cbz` reader with natural page sorting, navigation (buttons, keyboard, touch swipe) and Vitest unit tests.
- [x] **Milestone 1.5** — `.cbr` archive support via dedicated adapter and format-based routing.
- [ ] **Milestone 2** — In-place speech bubble detection and translation via OpenAI-compatible adapter (BYOK) and IndexedDB cache.
- [ ] **Milestone 3** — Installable PWA packaging for tablet reading.

## License

Distributed under the [GNU Affero General Public License v3.0](LICENSE) — `AGPL-3.0-only`. In short: any modified version you distribute or serve over a network must remain open under the same license.

**Third-party components:** [jszip](https://www.npmjs.com/package/jszip) (MIT) and [libarchive.js](https://www.npmjs.com/package/libarchive.js) (MIT), which bundles [libarchive](https://www.libarchive.org/) (BSD) compiled to WebAssembly and served locally from this repository.
