import { Comic } from '@/domain/entities/Comic';
import { Pagina } from '@/domain/entities/Pagina';

/** MIME por extensión de las imágenes admitidas. */
const MIME_POR_EXTENSION: Readonly<Record<string, string>> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/**
 * Mapper estático: traduce los datos crudos extraídos con libarchive.js a
 * entidades de dominio. Es la única pieza que conoce ambas formas, de modo
 * que un cambio en el manejo del formato RAR solo toca este mapper (y el
 * adaptador que lo invoca).
 */
export class ComicCbrMapper {
  private constructor() {}

  /** Materializa el agregado a partir de las páginas ya mapeadas. */
  static aComic(nombreArchivo: string, paginas: readonly Pagina[]): Comic {
    return Comic.crear(ComicCbrMapper.tituloDesde(nombreArchivo), paginas);
  }

  /** Envuelve los bytes extraídos del archivo como página de dominio. */
  static aPagina(rutaInterna: string, numero: number, bytes: ArrayBuffer): Pagina {
    const tipoMime = ComicCbrMapper.tipoMime(rutaInterna);
    return Pagina.crear(rutaInterna, numero, new Blob([bytes], { type: tipoMime }), tipoMime);
  }

  /** "demo.cbr" → "demo"; si no quedara nada, conserva el nombre original. */
  private static tituloDesde(nombreArchivo: string): string {
    return nombreArchivo.replace(/\.[^.]+$/, '').trim() || nombreArchivo;
  }

  private static tipoMime(rutaInterna: string): string {
    const extension = rutaInterna.split('.').pop()?.toLowerCase() ?? '';
    return MIME_POR_EXTENSION[extension] ?? 'application/octet-stream';
  }
}
