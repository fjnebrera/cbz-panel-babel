import type { Comic } from '@/domain/entities/Comic';

/**
 * Puerto de entrada: abre un archivo comprimido y lo materializa como
 * agregado `Comic` completamente cargado en memoria.
 *
 * Recibe `Blob` + `nombreArchivo` en lugar de `File` para que el contrato
 * no dependa de tipos del DOM.
 */
export interface LectorComicPort {
  abrir(origen: Blob, nombreArchivo: string): Promise<Comic>;
}
