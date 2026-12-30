import type { Comic } from '@/domain/entities/Comic';
import type { LectorComicPort } from '../ports/LectorComicPort';

/**
 * Caso de uso: abrir un cómic desde sus bytes crudos.
 *
 * En el Hito 1 es deliberadamente fino: orquesta solo el puerto de lectura.
 * Los hitos de traducción lo ampliarán con `TraductorVisualPort` y
 * `CacheTraduccionPort` sin tocar la UI ni el dominio.
 */
export class AbrirComicUseCase {
  constructor(private readonly lector: LectorComicPort) {}

  async ejecutar(origen: Blob, nombreArchivo: string): Promise<Comic> {
    return await this.lector.abrir(origen, nombreArchivo);
  }
}
