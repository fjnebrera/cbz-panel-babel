/**
 * Lógica de selección de páginas compartida por todos los adaptadores de
 * archivo comprimido (.cbz, .cbr): qué rutas son páginas de cómic y en
 * qué orden se leen.
 */

/** Extensiones de imagen admitidas como página de cómic. */
const PATRON_IMAGEN = /\.(jpe?g|png|webp)$/i;

/**
 * Una ruta es página de cómic si es una imagen admitida y no está oculta
 * (`.archivo`) ni es metadato de sistema (`__MACOSX`).
 */
function esPagina(ruta: string): boolean {
  if (!PATRON_IMAGEN.test(ruta)) return false;
  return ruta.split('/').every(
    (segmento) => segmento.length > 0 && !segmento.startsWith('.') && !segmento.startsWith('__'),
  );
}

/**
 * Filtra las rutas candidatas y las devuelve en orden natural de lectura
 * (`pagina_2` antes que `pagina_10`).
 */
export function rutasDePaginas(candidatas: readonly string[]): string[] {
  return candidatas
    .filter(esPagina)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
}
