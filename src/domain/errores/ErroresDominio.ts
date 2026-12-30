/**
 * Errores del dominio. Expresan incumplimientos de invariantes o archivos
 * que no pueden materializarse como cómic. No dependen de nada externo y
 * sus mensajes están redactados en español para mostrarse tal cual al usuario.
 */
export class ErrorDominio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = this.constructor.name;
  }
}

/** El archivo no contiene ninguna página de imagen legible. */
export class ComicVacioError extends ErrorDominio {}

/** El archivo no es un zip/cbz válido o no se pudo descomprimir. */
export class ComicIlegibleError extends ErrorDominio {}

/** Datos insuficientes o inválidos para construir una página. */
export class PaginaInvalidaError extends ErrorDominio {}

/** El archivo está cifrado con contraseña y no puede abrirse. */
export class ComicCifradoError extends ErrorDominio {}

/** El archivo no corresponde a ningún formato de cómic soportado. */
export class FormatoNoSoportadoError extends ErrorDominio {}
