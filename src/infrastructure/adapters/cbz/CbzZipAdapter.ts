import JSZip from 'jszip';
import type { LectorComicPort } from '@/application/ports/LectorComicPort';
import type { Comic } from '@/domain/entities/Comic';
import type { Pagina } from '@/domain/entities/Pagina';
import { ComicIlegibleError } from '@/domain/errores/ErroresDominio';
import { ComicZipMapper } from './mappers/ComicZipMapper';
import { rutasDePaginas } from '../compartido/rutasDePaginas';

/**
 * Adaptador de infraestructura del puerto `LectorComicPort`: lee un .cbz
 * (un zip de imágenes) con JSZip.
 *
 * El filtrado de páginas y el orden natural de lectura viven en el helper
 * compartido `rutasDePaginas` (común a todos los formatos). Este adaptador
 * descomprime las entradas en secuencia, para mantener bajo el pico de
 * memoria (solo hay una página inflada cada vez).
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

    const candidatas = Object.values(zip.files)
      .filter((entrada) => !entrada.dir)
      .map((entrada) => entrada.name);
    const rutas = rutasDePaginas(candidatas);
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
}
