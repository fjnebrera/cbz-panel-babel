import { describe, expect, it } from 'vitest';
import { Comic } from './Comic';
import { Pagina } from './Pagina';
import { ComicVacioError, ErrorDominio } from '../errores/ErroresDominio';

function paginaDePrueba(numero: number): Pagina {
  return Pagina.crear(
    `pagina_${numero}.png`,
    numero,
    new Blob(['pagina'], { type: 'image/png' }),
    'image/png',
  );
}

describe('Comic', () => {
  it('se crea con título y páginas en orden de lectura', () => {
    const comic = Comic.crear('Mi cómic', [paginaDePrueba(1), paginaDePrueba(2)]);

    expect(comic.titulo).toBe('Mi cómic');
    expect(comic.totalPaginas).toBe(2);
    expect(comic.paginas[0]?.numero).toBe(1);
    expect(comic.paginas[1]?.numero).toBe(2);
  });

  it('es inmutable: instancia y lista de páginas congeladas', () => {
    const comic = Comic.crear('Mi cómic', [paginaDePrueba(1)]);

    expect(Object.isFrozen(comic)).toBe(true);
    expect(Object.isFrozen(comic.paginas)).toBe(true);
  });

  it('rechaza un cómic sin páginas', () => {
    expect(() => Comic.crear('Vacío', [])).toThrow(ComicVacioError);
  });

  it('rechaza un título vacío', () => {
    expect(() => Comic.crear('   ', [paginaDePrueba(1)])).toThrow(ErrorDominio);
  });

  it('paginaEn respeta los límites y solo acepta enteros', () => {
    const comic = Comic.crear('Mi cómic', [paginaDePrueba(1), paginaDePrueba(2)]);

    expect(comic.paginaEn(0)?.numero).toBe(1);
    expect(comic.paginaEn(1)?.numero).toBe(2);
    expect(comic.paginaEn(-1)).toBeUndefined();
    expect(comic.paginaEn(2)).toBeUndefined();
    expect(comic.paginaEn(0.5)).toBeUndefined();
  });

  it('no se ve afectado por mutaciones de la lista original', () => {
    const paginas = [paginaDePrueba(1)];
    const comic = Comic.crear('Mi cómic', paginas);

    paginas.push(paginaDePrueba(2));

    expect(comic.totalPaginas).toBe(1);
  });
});
