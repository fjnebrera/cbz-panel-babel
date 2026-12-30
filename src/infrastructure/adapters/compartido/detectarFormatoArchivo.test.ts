import { describe, expect, it } from 'vitest';
import { detectarFormatoArchivo } from './detectarFormatoArchivo';

const ZIP = Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
const ZIP_VACIO = Uint8Array.from([0x50, 0x4b, 0x05, 0x06, 0x00, 0x00, 0x00, 0x00]);
const ZIP_SEGMENTO = Uint8Array.from([0x50, 0x4b, 0x07, 0x08, 0x00, 0x00, 0x00, 0x00]);
const RAR4 = Uint8Array.from([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x00, 0x00]);
const RAR5 = Uint8Array.from([0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x01, 0x00]);
const DESCONOCIDA = Uint8Array.from([0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07]);

describe('detectarFormatoArchivo', () => {
  it('reconoce las tres firmas ZIP como cbz', () => {
    expect(detectarFormatoArchivo(ZIP, 'comic.cbz')).toBe('cbz');
    expect(detectarFormatoArchivo(ZIP_VACIO, 'comic.cbz')).toBe('cbz');
    expect(detectarFormatoArchivo(ZIP_SEGMENTO, 'comic.cbz')).toBe('cbz');
  });

  it('reconoce RAR4 y RAR5 como cbr', () => {
    expect(detectarFormatoArchivo(RAR4, 'comic.cbr')).toBe('cbr');
    expect(detectarFormatoArchivo(RAR5, 'comic.cbr')).toBe('cbr');
  });

  it('los magic bytes ganan a la extensión: ZIP renombrado a .cbr es cbz', () => {
    expect(detectarFormatoArchivo(ZIP, 'trucho.cbr')).toBe('cbz');
  });

  it('los magic bytes ganan a la extensión: RAR renombrado a .cbz es cbr', () => {
    expect(detectarFormatoArchivo(RAR4, 'trucho.cbz')).toBe('cbr');
    expect(detectarFormatoArchivo(RAR5, 'trucho.cbz')).toBe('cbr');
  });

  it('sin firma conocida, recurre a la extensión', () => {
    expect(detectarFormatoArchivo(DESCONOCIDA, 'comic.cbz')).toBe('cbz');
    expect(detectarFormatoArchivo(DESCONOCIDA, 'comic.zip')).toBe('cbz');
    expect(detectarFormatoArchivo(DESCONOCIDA, 'comic.cbr')).toBe('cbr');
    expect(detectarFormatoArchivo(DESCONOCIDA, 'comic.rar')).toBe('cbr');
  });

  it('devuelve desconocido si ni firma ni extensión son soportadas', () => {
    expect(detectarFormatoArchivo(DESCONOCIDA, 'comic.epub')).toBe('desconocido');
    expect(detectarFormatoArchivo(DESCONOCIDA, 'comic')).toBe('desconocido');
  });

  it('es tolerante con cabeceras más cortas que la firma', () => {
    const corta = Uint8Array.from([0x50, 0x4b]);
    expect(detectarFormatoArchivo(corta, 'comic.cbr')).toBe('cbr');
    expect(detectarFormatoArchivo(new Uint8Array(0), 'comic.cbz')).toBe('cbz');
  });
});
