import type { LectorComicPort } from '@/application/ports/LectorComicPort';
import type { Comic } from '@/domain/entities/Comic';
import { FormatoNoSoportadoError } from '@/domain/errores/ErroresDominio';
import { detectarFormatoArchivo } from './compartido/detectarFormatoArchivo';

/** Bytes de cabecera suficientes para las firmas ZIP y RAR (la más larga). */
const BYTES_CABECERA = 8;

/**
 * Enrutador por formato (Strategy Pattern): implementa el mismo puerto que
 * los adaptadores concretos y decide, leyendo la cabecera real del archivo
 * (magic bytes), cuál de ellos debe abrirlo. La application no sabe que
 * existen varios formatos.
 */
export class EnrutadorLectorComicAdapter implements LectorComicPort {
  constructor(
    private readonly lectorCbz: LectorComicPort,
    private readonly lectorCbr: LectorComicPort,
  ) {}

  async abrir(origen: Blob, nombreArchivo: string): Promise<Comic> {
    const cabecera = new Uint8Array(await origen.slice(0, BYTES_CABECERA).arrayBuffer());

    switch (detectarFormatoArchivo(cabecera, nombreArchivo)) {
      case 'cbz':
        return await this.lectorCbz.abrir(origen, nombreArchivo);
      case 'cbr':
        return await this.lectorCbr.abrir(origen, nombreArchivo);
      default:
        throw new FormatoNoSoportadoError(
          `"${nombreArchivo}" no es un archivo de cómic reconocido (.cbz o .cbr).`,
        );
    }
  }
}
