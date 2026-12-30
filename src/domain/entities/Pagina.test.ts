import { describe, expect, it } from 'vitest';
import { Pagina } from './Pagina';
import { PaginaInvalidaError } from '../errores/ErroresDominio';

describe('Pagina', () => {
  it('se crea inmutable y expone sus datos', () => {
    const pagina = Pagina.crear(
      'cap01/pagina_2.jpg',
      2,
      new Blob(['x'], { type: 'image/jpeg' }),
      'image/jpeg',
    );

    expect(pagina.rutaInterna).toBe('cap01/pagina_2.jpg');
    expect(pagina.numero).toBe(2);
    expect(pagina.tipoMime).toBe('image/jpeg');
    expect(Object.isFrozen(pagina)).toBe(true);
  });

  it('rechaza una ruta interna vacía', () => {
    expect(() => Pagina.crear('   ', 1, new Blob(['x']), 'image/png')).toThrow(PaginaInvalidaError);
  });

  it('rechaza números de página no enteros o menores que 1', () => {
    const contenido = new Blob(['x'], { type: 'image/png' });

    expect(() => Pagina.crear('p.png', 0, contenido, 'image/png')).toThrow(PaginaInvalidaError);
    expect(() => Pagina.crear('p.png', -3, contenido, 'image/png')).toThrow(PaginaInvalidaError);
    expect(() => Pagina.crear('p.png', 1.5, contenido, 'image/png')).toThrow(PaginaInvalidaError);
  });

  it('rechaza tipos que no son de imagen', () => {
    expect(() => Pagina.crear('p.png', 1, new Blob(['x']), 'application/zip')).toThrow(
      PaginaInvalidaError,
    );
  });
});
