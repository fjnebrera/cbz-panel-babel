import type { Pagina } from './Pagina';
import { ComicVacioError, ErrorDominio } from '../errores/ErroresDominio';

/**
 * Cómic: raíz del agregado. Inmutable y congelado en tiempo de ejecución.
 * Sus invariantes (título legible y al menos una página) se validan en el
 * único punto de construcción, de modo que no exista nunca un Comic inválido.
 */
export class Comic {
  private constructor(
    /** Título legible, derivado del nombre del archivo. */
    readonly titulo: string,
    /** Páginas en orden de lectura (índice base 0 aquí, base 1 en Pagina.numero). */
    readonly paginas: readonly Pagina[],
  ) {
    Object.freeze(this.paginas);
    Object.freeze(this);
  }

  static crear(titulo: string, paginas: readonly Pagina[]): Comic {
    const tituloLimpio = titulo.trim();
    if (!tituloLimpio) {
      throw new ErrorDominio('El cómic necesita un título');
    }
    if (paginas.length === 0) {
      throw new ComicVacioError('El archivo no contiene ninguna página de imagen');
    }
    return new Comic(tituloLimpio, [...paginas]);
  }

  get totalPaginas(): number {
    return this.paginas.length;
  }

  /** Devuelve la página en `indice` (base 0) o `undefined` si está fuera de rango. */
  paginaEn(indice: number): Pagina | undefined {
    if (!Number.isInteger(indice) || indice < 0 || indice >= this.paginas.length) {
      return undefined;
    }
    return this.paginas[indice];
  }
}
