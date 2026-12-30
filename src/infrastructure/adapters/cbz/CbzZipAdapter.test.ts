import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { CbzZipAdapter } from './CbzZipAdapter';
import { ComicIlegibleError, ComicVacioError } from '@/domain/errores/ErroresDominio';

/** PNG 1×1 transparente, válido, en bytes. */
const PNG_1X1 = Uint8Array.from(atob(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
), (caracter) => caracter.charCodeAt(0));

/** Zip de prueba con nombres que provocan orden lexicográfico incorrecto
 *  y basura que debe filtrarse (__MACOSX, ocultos, texto, directorios). */
async function cbzDePrueba(): Promise<Blob> {
  const zip = new JSZip();
  zip.file('pagina_1.png', PNG_1X1);
  zip.file('pagina_2.png', PNG_1X1);
  zip.file('pagina_03.png', PNG_1X1);
  zip.file('pagina_10.png', PNG_1X1);
  zip.file('capitulo_2/pagina_1.png', PNG_1X1);
  zip.file('nota.txt', 'no soy una imagen');
  zip.file('__MACOSX/pagina_13.png', PNG_1X1);
  zip.file('.oculto.png', PNG_1X1);
  zip.folder('carpeta-vacia');

  const bytes = await zip.generateAsync({ type: 'arraybuffer' });
  return new Blob([bytes], { type: 'application/zip' });
}

describe('CbzZipAdapter', () => {
  const adaptador = new CbzZipAdapter();

  it('abre el cbz con orden natural y filtrando lo que no es página', async () => {
    const comic = await adaptador.abrir(await cbzDePrueba(), 'demo.cbz');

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

  it('construye páginas con MIME correcto y contenido descomprimido', async () => {
    const comic = await adaptador.abrir(await cbzDePrueba(), 'demo.cbz');

    for (const pagina of comic.paginas) {
      expect(pagina.tipoMime).toBe('image/png');
      expect(pagina.contenido.type).toBe('image/png');
      expect(pagina.contenido.size).toBe(PNG_1X1.length);
    }
  });

  it('falla con ComicVacioError si no hay imágenes', async () => {
    const zip = new JSZip();
    zip.file('nota.txt', 'solo texto');
    const bytes = await zip.generateAsync({ type: 'arraybuffer' });

    await expect(adaptador.abrir(new Blob([bytes]), 'solo-texto.zip')).rejects.toThrow(
      ComicVacioError,
    );
  });

  it('falla con ComicIlegibleError si el archivo no es un zip', async () => {
    const basura = new Blob(['esto no es un archivo zip']);

    await expect(adaptador.abrir(basura, 'falso.cbz')).rejects.toThrow(ComicIlegibleError);
  });
});
