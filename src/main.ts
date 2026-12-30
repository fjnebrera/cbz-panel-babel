import '@/infrastructure/ui/estilos/visor.css';
import { AbrirComicUseCase } from '@/application/use-cases/AbrirComicUseCase';
import { CbzZipAdapter } from '@/infrastructure/adapters/cbz/CbzZipAdapter';
import { CbrArchiveAdapter } from '@/infrastructure/adapters/cbr/CbrArchiveAdapter';
import { EnrutadorLectorComicAdapter } from '@/infrastructure/adapters/EnrutadorLectorComicAdapter';
import { VisorComic } from '@/infrastructure/ui/visor/VisorComic';

// Raíz de composición: el único lugar que conoce a la vez adaptadores,
// casos de uso y UI. El enrutador decide por magic bytes qué adaptador
// abre el archivo; el caso de uso no sabe que existen varios formatos.
const lectorCbz = new CbzZipAdapter();
const lectorCbr = new CbrArchiveAdapter();
const lectorComic = new EnrutadorLectorComicAdapter(lectorCbz, lectorCbr);
const abrirComic = new AbrirComicUseCase(lectorComic);

new VisorComic(abrirComic).iniciar();
