import { describe, expect, it, vi, beforeEach } from 'vitest';
import { Archive } from 'libarchive.js';
import { CbrArchiveAdapter } from './CbrArchiveAdapter';
import { ComicCifradoError, ComicIlegibleError, ComicVacioError } from '@/domain/errores/ErroresDominio';

// Mock de la frontera de libarchive.js: los tests unitarios no deben
// depender de su implementación real (worker + wasm).
vi.mock('libarchive.js', () => ({
  Archive: {
    init: vi.fn(),
    open: vi.fn(),
  },
}));

const abrirMock = vi.mocked(Archive.open);
const initMock = vi.mocked(Archive.init);

/** Archivo cualquiera: el contenido es irrelevante porque open está mockeado. */
const ORIGEN = new Blob([new Uint8Array(8)]);

type LectorFalso = Awaited<ReturnType<typeof Archive.open>>;

/** File ya extraído por libarchive.js (al adaptador solo le hacen falta
 *  `name` y `arrayBuffer()`, y un File real los cumple). */
function archivoExtraidoFalso(
  nombre: string,
  datos: Blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'application/octet-stream' }),
): File {
  return new File([datos], nombre);
}

function lectorFalso(
  entradas: Array<{ file: File | null; path: string }>,
  opciones: { cifrado?: boolean | null } = {},
) {
  return {
    hasEncryptedData: vi.fn(async () => opciones.cifrado ?? false),
    extractFiles: vi.fn(async () => {}),
    getFilesArray: vi.fn(async () => entradas),
    close: vi.fn(async () => {}),
  };
}

function comoLector(lector: ReturnType<typeof lectorFalso>): LectorFalso {
  return lector as unknown as LectorFalso;
}

beforeEach(() => {
  // Solo se reinicia `open`: las llamadas a `init` se acumulan a propósito
  // para poder verificar la inicialización única en su propio test.
  abrirMock.mockReset();
  initMock.mockReturnValue({});
});

describe('CbrArchiveAdapter', () => {
  const adaptador = new CbrArchiveAdapter();

  it('filtra lo que no es página, ordena de forma natural y numera', async () => {
    abrirMock.mockResolvedValue(
      comoLector(
        lectorFalso([
          { file: archivoExtraidoFalso('pagina_1.png'), path: '' },
          { file: archivoExtraidoFalso('pagina_2.png'), path: '' },
          { file: archivoExtraidoFalso('pagina_03.png'), path: '' },
          { file: archivoExtraidoFalso('pagina_10.png'), path: '' },
          { file: archivoExtraidoFalso('pagina_1.png'), path: 'capitulo_2/' },
          { file: archivoExtraidoFalso('nota.txt'), path: '' },
          { file: archivoExtraidoFalso('pagina_13.png'), path: '__MACOSX/' },
          { file: archivoExtraidoFalso('.oculto.png'), path: '' },
        ]),
      ),
    );

    const comic = await adaptador.abrir(ORIGEN, 'demo.cbr');

    expect(comic.titulo).toBe('demo');
    expect(comic.totalPaginas).toBe(5);
    expect(comic.paginas.map((pagina) => pagina.rutaInterna)).toEqual([
      'capitulo_2/pagina_1.png',
      'pagina_1.png',
      'pagina_2.png',
      'pagina_03.png',
      'pagina_10.png',
    ]);
    expect(comic.paginas.map((pagina) => pagina.numero)).toEqual([1, 2, 3, 4, 5]);
  });

  it('reenvuelve cada página con el MIME correcto', async () => {
    abrirMock.mockResolvedValue(
      comoLector(lectorFalso([{ file: archivoExtraidoFalso('pagina_1.png'), path: '' }])),
    );

    const comic = await adaptador.abrir(ORIGEN, 'demo.cbr');

    expect(comic.paginas[0]?.tipoMime).toBe('image/png');
    expect(comic.paginas[0]?.contenido.type).toBe('image/png');
    expect(comic.paginas[0]?.contenido.size).toBe(3);
  });

  it('extrae el archivo en una sola pasada y libera el worker', async () => {
    // Regresión del cuello de botella: el API por página reabre un handle
    // de lectura por cada archivo y los va acumulando sin liberar.
    const lector = lectorFalso([
      { file: archivoExtraidoFalso('pagina_1.png'), path: '' },
      { file: archivoExtraidoFalso('pagina_2.png'), path: '' },
      { file: archivoExtraidoFalso('nota.txt'), path: '' },
    ]);
    abrirMock.mockResolvedValue(comoLector(lector));

    const comic = await adaptador.abrir(ORIGEN, 'una-pasada.cbr');

    expect(lector.extractFiles).toHaveBeenCalledOnce();
    expect(lector.getFilesArray).toHaveBeenCalledOnce();
    expect(lector.close).toHaveBeenCalledOnce();
    expect(comic.totalPaginas).toBe(2);
  });

  it('sobrevive a cómics largos: 160 páginas en orden natural (regresión de la fuga)', async () => {
    const entradas: Array<{ file: File | null; path: string }> = [];
    for (let i = 1; i <= 160; i += 1) {
      entradas.push({
        file: archivoExtraidoFalso(`pagina_${String(i).padStart(4, '0')}.png`),
        path: '',
      });
    }
    entradas.push({ file: archivoExtraidoFalso('nota.txt'), path: '' });
    abrirMock.mockResolvedValue(comoLector(lectorFalso(entradas)));

    const comic = await adaptador.abrir(ORIGEN, 'largo.cbr');

    expect(comic.totalPaginas).toBe(160);
    expect(comic.paginas[0]?.rutaInterna).toBe('pagina_0001.png');
    // El punto exacto donde fallaba un RAR5 real con el flujo por página.
    expect(comic.paginas[126]?.rutaInterna).toBe('pagina_0127.png');
    expect(comic.paginas[126]?.numero).toBe(127);
    expect(comic.paginas[159]?.rutaInterna).toBe('pagina_0160.png');
    expect(comic.paginas.map((pagina) => pagina.numero)).toEqual(
      Array.from({ length: 160 }, (_, indice) => indice + 1),
    );
  });

  it('falla con ComicVacioError si no hay imágenes', async () => {
    abrirMock.mockResolvedValue(
      comoLector(lectorFalso([{ file: archivoExtraidoFalso('nota.txt'), path: '' }])),
    );

    await expect(adaptador.abrir(ORIGEN, 'vacio.cbr')).rejects.toThrow(ComicVacioError);
  });

  it('falla con ComicIlegibleError si libarchive no puede abrir el archivo', async () => {
    abrirMock.mockRejectedValueOnce(new Error('wasm failure'));

    await expect(adaptador.abrir(ORIGEN, 'roto.cbr')).rejects.toThrow(ComicIlegibleError);
  });

  it('falla con ComicCifradoError y libera el worker si el archivo está cifrado', async () => {
    const lector = lectorFalso([], { cifrado: true });
    abrirMock.mockResolvedValue(comoLector(lector));

    await expect(adaptador.abrir(ORIGEN, 'secreto.cbr')).rejects.toThrow(ComicCifradoError);
    expect(lector.close).toHaveBeenCalledOnce();
  });

  it('traduce un fallo de extracción a ComicIlegibleError con la causa original, y libera el worker', async () => {
    const lector = {
      ...lectorFalso([]),
      extractFiles: vi.fn(async () => {
        throw new Error('Lzma decoder error');
      }),
    };
    abrirMock.mockResolvedValue(comoLector(lector));

    let capturado: unknown;
    try {
      await adaptador.abrir(ORIGEN, 'corrupto.cbr');
    } catch (error) {
      capturado = error;
    }

    expect(capturado).toBeInstanceOf(ComicIlegibleError);
    expect((capturado as Error).message).toContain('Lzma decoder error');
    expect(lector.close).toHaveBeenCalledOnce();
  });

  it('traduce errores no previstos de la frontera a ComicIlegibleError', async () => {
    const lector = {
      ...lectorFalso([]),
      getFilesArray: vi.fn(async () => {
        throw new Error('unknown libarchive error');
      }),
    };
    abrirMock.mockResolvedValue(comoLector(lector));

    await expect(adaptador.abrir(ORIGEN, 'raro.cbr')).rejects.toThrow(ComicIlegibleError);
  });

  it('inicializa libarchive.js una única vez, de forma perezosa y con worker local', async () => {
    // El flag de inicialización es estado de módulo, así que se prueba en
    // un módulo recién evaluado (vi.resetModules + import dinámico), sin
    // depender del orden ni del historial de los otros tests.
    vi.resetModules();
    const { CbrArchiveAdapter: AdaptadorRecienImportado } = await import('./CbrArchiveAdapter');
    const { Archive: ArchiveRecienImportado } = await import('libarchive.js');
    const initRecienImportado = vi.mocked(ArchiveRecienImportado.init);
    const abrirRecienImportado = vi.mocked(ArchiveRecienImportado.open);
    abrirRecienImportado.mockResolvedValue(
      comoLector(lectorFalso([{ file: archivoExtraidoFalso('pagina_1.png'), path: '' }])),
    );

    const adaptadorVirgen = new AdaptadorRecienImportado();
    await adaptadorVirgen.abrir(ORIGEN, 'uno.cbr');
    await adaptadorVirgen.abrir(ORIGEN, 'dos.cbr');

    // Una sola llamada a init pese a abrir dos cómics, y siempre con el
    // worker servido localmente desde public/libarchive.
    expect(initRecienImportado).toHaveBeenCalledTimes(1);
    expect(initRecienImportado).toHaveBeenCalledWith({ workerUrl: 'libarchive/worker-bundle.js' });
  });
});
