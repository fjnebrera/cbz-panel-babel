import JSZip from 'jszip';
import type { LectorComicPort } from '@/application/ports/LectorComicPort';
import type { Comic } from '@/domain/entities/Comic';
import type { Pagina } from '@/domain/entities/Pagina';
import { ComicIlegibleError } from '@/domain/errores/ErroresDominio';
import { ComicZipMapper } from './mappers/ComicZipMapper';

/** Extensiones de imagen admitidas como página de cómic. */
const PATRON_IMAGEN = /\.(jpe?g|png|webp)$/i;

/**
 * Adaptador de infraestructura del puerto `LectorComicPort`: lee un .cbz
 * (un zip de imágenes) con JSZip.
 *
 * - filtra solo páginas de imagen, ignorando la basura habitual
 *   (`__MACOSX`, ficheros ocultos, directorios)
 * - ordena por ruta completa con orden natural (`pagina_2` < `pagina_10`)
 * - descomprime las entradas en secuencia, para mantener bajo el pico de
 *   memoria (solo hay una página inflada cada vez)
 */
export class CbzZipAdapter implements LectorComicPort {
  async abrir(origen: Blob, nombreArchivo: string): Promise<Comic> {
    let zip: JSZip;
    try {
      zip = await JSZip.loadAsync(origen);
    } catch {
      throw new ComicIlegibleError(
        `No se pudo descomprimir "${nombreArchivo}": ¿es un .cbz o .zip válido?`,
      );
    }

    const rutas = this.rutasOrdenadas(zip);
    const paginas: Pagina[] = [];

    for (const [posicion, ruta] of rutas.entries()) {
      const entrada = zip.file(ruta);
      if (!entrada) continue;

      let bytes: ArrayBuffer;
      try {
        bytes = await entrada.async('arraybuffer');
      } catch {
        throw new ComicIlegibleError(`No se pudo extraer la página "${ruta}" de "${nombreArchivo}".`);
      }

      paginas.push(ComicZipMapper.aPagina(ruta, posicion + 1, bytes));
    }

    // La invariante «al menos una página» la impone el propio dominio:
    // `Comic.crear` lanza `ComicVacioError` si no hay páginas.
    return ComicZipMapper.aComic(nombreArchivo, paginas);
  }

  /** Rutas de imagen válidas, en orden natural de lectura. */
  private rutasOrdenadas(zip: JSZip): string[] {
    return Object.values(zip.files)
      .filter((entrada) => !entrada.dir)
      .map((entrada) => entrada.name)
      .filter((ruta) => PATRON_IMAGEN.test(ruta))
      .filter((ruta) => this.esVisible(ruta))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  }

  /** Descarta segmentos ocultos (`.archivo`) y metadatos de sistema (`__MACOSX`). */
  private esVisible(ruta: string): boolean {
    return ruta.split('/').every(
      (segmento) => segmento.length > 0 && !segmento.startsWith('.') && !segmento.startsWith('__'),
    );
  }
}
