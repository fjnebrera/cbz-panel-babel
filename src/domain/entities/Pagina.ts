import { PaginaInvalidaError } from '../errores/ErroresDominio';

/**
 * Página de un cómic: imagen inmutable con su posición de lectura.
 *
 * `contenido` usa `Blob`, un tipo estándar de plataforma (W3C File API):
 * no es DOM ni una librería externa, y permite que el dominio ignore por
 * completo cómo se obtuvo la imagen. La instancia se congela en tiempo de
 * ejecución para reforzar los `readonly` del compilador.
 */
export class Pagina {
  private constructor(
    /** Ruta original dentro del archivo comprimido (p. ej. "cap01/pagina_2.jpg"). */
    readonly rutaInterna: string,
    /** Posición de lectura, base 1, ya resuelta por orden natural. */
    readonly numero: number,
    /** Bytes de la imagen ya descomprimidos. */
    readonly contenido: Blob,
    /** Tipo MIME de la imagen (p. ej. "image/png"). */
    readonly tipoMime: string,
  ) {
    Object.freeze(this);
  }

  static crear(rutaInterna: string, numero: number, contenido: Blob, tipoMime: string): Pagina {
    if (!rutaInterna.trim()) {
      throw new PaginaInvalidaError('La página necesita una ruta interna no vacía');
    }
    if (!Number.isInteger(numero) || numero < 1) {
      throw new PaginaInvalidaError(`Número de página inválido: ${numero}`);
    }
    if (!tipoMime.startsWith('image/')) {
      throw new PaginaInvalidaError(`La página no es una imagen: ${tipoMime}`);
    }
    return new Pagina(rutaInterna, numero, contenido, tipoMime);
  }
}
