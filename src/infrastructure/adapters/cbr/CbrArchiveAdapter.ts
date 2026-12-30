import { Archive } from 'libarchive.js';
import type { LectorComicPort } from '@/application/ports/LectorComicPort';
import type { Comic } from '@/domain/entities/Comic';
import type { Pagina } from '@/domain/entities/Pagina';
import { ComicCifradoError, ComicIlegibleError, ErrorDominio } from '@/domain/errores/ErroresDominio';
import { ComicCbrMapper } from './mappers/ComicCbrMapper';
import { rutasDePaginas } from '../compartido/rutasDePaginas';

/**
 * Ruta del worker de libarchive.js tal cual se sirve desde `public/`
 * (copiado por `scripts/copiar-libarchive.mjs`). Es deliberadamente
 * relativa: el constructor de `Worker` la resuelve contra la URL de la
 * página, así que funciona en `vite dev`, en `vite preview` y en
 * despliegues con subruta, siempre en el mismo origen (sin CORS ni CDN).
 */
const RUTA_WORKER = 'libarchive/worker-bundle.js';

/**
 * Archivo ya extraído por libarchive.js: un `File` real en el navegador
 * (frontera tipada aquí porque la librería declara `any[]`). El adaptador
 * solo necesita `name` y `arrayBuffer()`.
 */
type ArchivoExtraido = { name: string; arrayBuffer(): Promise<ArrayBuffer> };

/**
 * Entrada de `getFilesArray()`: `path` es el directorio contenedor (con
 * barra final, vacío en la raíz) y `file.name` el nombre del archivo.
 */
interface EntradaArchivoComprimido {
  file: ArchivoExtraido | null;
  path: string;
}

/** Lector devuelto por `Archive.open` (tipo no reexportado por la librería). */
type LectorArchivo = Awaited<ReturnType<typeof Archive.open>>;

/**
 * Adaptador de infraestructura del puerto `LectorComicPort`: lee un .cbr
 * (RAR4/RAR5, y de paso cualquier formato que libarchive entienda) con
 * libarchive.js, que corre en un Web Worker con WASM servido localmente.
 *
 * - la inicialización es perezosa: `Archive.init` solo se llama la primera
 *   vez que se abre un .cbr, y el worker y el wasm se cargan de verdad al
 *   abrir el primer archivo (quien solo use .cbz no paga ese coste)
 * - extracción en UNA sola pasada (`extractFiles`) seguida de lecturas
 *   secuenciales de las páginas ya materializadas, para cuidar la RAM
 * - todo fallo de libarchive.js se traduce a errores de dominio, con la
 *   causa original embebida en el mensaje: ningún tipo ni excepción de la
 *   librería escapa del adaptador
 */
export class CbrArchiveAdapter implements LectorComicPort {
  private static inicializado = false;

  async abrir(origen: Blob, nombreArchivo: string): Promise<Comic> {
    if (!CbrArchiveAdapter.inicializado) {
      // Registro síncrono de la URL del worker (la carga real del worker y
      // del wasm ocurre dentro de `Archive.open`).
      Archive.init({ workerUrl: RUTA_WORKER });
      CbrArchiveAdapter.inicializado = true;
    }

    let lector: LectorArchivo;
    try {
      // El contrato del puerto usa `Blob`; libarchive.js declara `File` en
      // sus tipos, pero en runtime solo necesita `arrayBuffer()`, así que
      // la conversión es segura.
      lector = await Archive.open(origen as File);
    } catch {
      throw new ComicIlegibleError(
        `No se pudo abrir "${nombreArchivo}": el archivo parece corrupto o no es un RAR válido.`,
      );
    }

    try {
      return await this.extraerComic(lector, nombreArchivo);
    } catch (error) {
      if (error instanceof ErrorDominio) throw error;
      throw new ComicIlegibleError(`No se pudo leer "${nombreArchivo}" con libarchive.`);
    } finally {
      // Limpieza: libera el worker y el estado del archivo anterior.
      await lector.close();
    }
  }

  private async extraerComic(lector: LectorArchivo, nombreArchivo: string): Promise<Comic> {
    if (await lector.hasEncryptedData()) {
      throw new ComicCifradoError(
        `"${nombreArchivo}" está cifrado con contraseña: los cómics protegidos no están soportados.`,
      );
    }

    // Extracción en UNA sola pasada.
    //
    // El API por página (`file.extract()`) crea un generador nuevo por
    // llamada, y `entries()` reabre un handle de lectura sin liberar el
    // anterior (solo `close()` libera el último). Cada handle arrastra la
    // cadena de filtros del formato (ventana RAR5 sólida, diccionario
    // LZMA…), de modo que extraer página a página agota el heap del WASM
    // en cómics largos: un RAR5 real falló en la página 127 y el fixture
    // tar.xz de 150 páginas falló en la 125.
    //
    // `extractFiles()` recorre el archivo una única vez y termina el worker
    // al acabar: sin fugas. Después, `getFilesArray()` se sirve de la
    // caché del cliente (sin tocar el worker) y las páginas ya extraídas
    // son File reales respaldados por el navegador, que leemos en secuencia.
    try {
      await lector.extractFiles();
    } catch (error) {
      const causa = error instanceof Error ? error.message : 'formato no soportado';
      throw new ComicIlegibleError(`No se pudo descomprimir "${nombreArchivo}": ${causa}`);
    }

    const entradas = (await lector.getFilesArray()) as EntradaArchivoComprimido[];
    const porRuta = new Map<string, ArchivoExtraido>();
    const candidatas: string[] = [];
    for (const { file, path } of entradas) {
      if (!file) continue;
      const ruta = `${path}${file.name}`;
      porRuta.set(ruta, file);
      candidatas.push(ruta);
    }

    const paginas: Pagina[] = [];
    for (const [posicion, ruta] of rutasDePaginas(candidatas).entries()) {
      const archivo = porRuta.get(ruta);
      if (!archivo) continue;

      paginas.push(ComicCbrMapper.aPagina(ruta, posicion + 1, await archivo.arrayBuffer()));
    }

    // La invariante «al menos una página» la impone el propio dominio:
    // `Comic.crear` lanza `ComicVacioError` si no hay páginas.
    return ComicCbrMapper.aComic(nombreArchivo, paginas);
  }
}
