import { describe, expect, it, vi } from 'vitest';
import { Comic } from '@/domain/entities/Comic';
import { Pagina } from '@/domain/entities/Pagina';
import type { LectorComicPort } from '@/application/ports/LectorComicPort';
import { EnrutadorLectorComicAdapter } from './EnrutadorLectorComicAdapter';
import { FormatoNoSoportadoError } from '@/domain/errores/ErroresDominio';

const ZIP = [0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00];
const RAR5 = [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0x01, 0x00];
const BASURA = [0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07];

function blobDeCabecera(bytes: readonly number[]): Blob {
  return new Blob([Uint8Array.from(bytes)]);
}

function comicFalso(): Comic {
  const pagina = Pagina.crear('pagina_1.png', 1, new Blob(['x'], { type: 'image/png' }), 'image/png');
  return Comic.crear('falso', [pagina]);
}

function lectorFalso() {
  const abrir = vi.fn<(origen: Blob, nombreArchivo: string) => Promise<Comic>>();
  abrir.mockResolvedValue(comicFalso());
  const puerto: LectorComicPort = { abrir };
  return { puerto, abrir };
}

describe('EnrutadorLectorComicAdapter', () => {
  it('delega en el adaptador cbz cuando la cabecera es ZIP', async () => {
    const cbz = lectorFalso();
    const cbr = lectorFalso();
    const enrutador = new EnrutadorLectorComicAdapter(cbz.puerto, cbr.puerto);
    const origen = blobDeCabecera(ZIP);

    await enrutador.abrir(origen, 'comic.cbz');

    expect(cbz.abrir).toHaveBeenCalledOnce();
    expect(cbz.abrir).toHaveBeenCalledWith(origen, 'comic.cbz');
    expect(cbr.abrir).not.toHaveBeenCalled();
  });

  it('delega en el adaptador cbr cuando la cabecera es RAR5', async () => {
    const cbz = lectorFalso();
    const cbr = lectorFalso();
    const enrutador = new EnrutadorLectorComicAdapter(cbz.puerto, cbr.puerto);

    await enrutador.abrir(blobDeCabecera(RAR5), 'comic.cbr');

    expect(cbr.abrir).toHaveBeenCalledOnce();
    expect(cbr.abrir).toHaveBeenCalledWith(expect.any(Blob), 'comic.cbr');
    expect(cbz.abrir).not.toHaveBeenCalled();
  });

  it('los magic bytes ganan: un ZIP renombrado a .cbr va al adaptador cbz', async () => {
    const cbz = lectorFalso();
    const cbr = lectorFalso();
    const enrutador = new EnrutadorLectorComicAdapter(cbz.puerto, cbr.puerto);

    await enrutador.abrir(blobDeCabecera(ZIP), 'mentira.cbr');

    expect(cbz.abrir).toHaveBeenCalledOnce();
    expect(cbr.abrir).not.toHaveBeenCalled();
  });

  it('sin firma conocida, la extensión decide (.zip → cbz)', async () => {
    const cbz = lectorFalso();
    const cbr = lectorFalso();
    const enrutador = new EnrutadorLectorComicAdapter(cbz.puerto, cbr.puerto);

    await enrutador.abrir(blobDeCabecera(BASURA), 'comic.zip');

    expect(cbz.abrir).toHaveBeenCalledOnce();
    expect(cbr.abrir).not.toHaveBeenCalled();
  });

  it('lanza FormatoNoSoportadoError y no llama a ningún adaptador', async () => {
    const cbz = lectorFalso();
    const cbr = lectorFalso();
    const enrutador = new EnrutadorLectorComicAdapter(cbz.puerto, cbr.puerto);

    await expect(enrutador.abrir(blobDeCabecera(BASURA), 'comic.epub')).rejects.toThrow(
      FormatoNoSoportadoError,
    );
    expect(cbz.abrir).not.toHaveBeenCalled();
    expect(cbr.abrir).not.toHaveBeenCalled();
  });
});
