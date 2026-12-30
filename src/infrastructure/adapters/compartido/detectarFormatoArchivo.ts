/** Formatos de archivo de cómic que el sistema sabe abrir. */
export type FormatoArchivo = 'cbz' | 'cbr' | 'desconocido';

/** Firmas ZIP: cabecera de fichero, zip vacío y segmento dividido. */
const FIRMAS_ZIP: readonly (readonly number[])[] = [
  [0x50, 0x4b, 0x03, 0x04],
  [0x50, 0x4b, 0x05, 0x06],
  [0x50, 0x4b, 0x07, 0x08],
];

/** Firma RAR4: `Rar!\x1a\x07\x00`. */
const FIRMA_RAR4: readonly number[] = [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00];

/** Firma RAR5: `Rar!\x1a\x07\x01\x00`. */
const FIRMA_RAR5: readonly number[] = [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x01, 0x00];

function empiezaPor(cabecera: Uint8Array, firma: readonly number[]): boolean {
  return firma.every((byte, indice) => cabecera[indice] === byte);
}

/**
 * Detecta el formato real del archivo por sus magic bytes. La extensión
 * miente a menudo (muchos `.cbr` son ZIP renombrados y viceversa), así que
 * la cabecera manda; si no coincide ninguna firma conocida, se recurre a
 * la extensión del nombre; y si tampoco es soportada, devuelve
 * `desconocido`.
 */
export function detectarFormatoArchivo(cabecera: Uint8Array, nombreArchivo: string): FormatoArchivo {
  if (FIRMAS_ZIP.some((firma) => empiezaPor(cabecera, firma))) return 'cbz';
  if (empiezaPor(cabecera, FIRMA_RAR4) || empiezaPor(cabecera, FIRMA_RAR5)) return 'cbr';
  if (/\.(cbz|zip)$/i.test(nombreArchivo)) return 'cbz';
  if (/\.(cbr|rar)$/i.test(nombreArchivo)) return 'cbr';
  return 'desconocido';
}
