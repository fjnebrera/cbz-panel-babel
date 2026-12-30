import '@/infrastructure/ui/estilos/visor.css';
import { AbrirComicUseCase } from '@/application/use-cases/AbrirComicUseCase';
import { CbzZipAdapter } from '@/infrastructure/adapters/cbz/CbzZipAdapter';
import { VisorComic } from '@/infrastructure/ui/visor/VisorComic';

// Raíz de composición: el único lugar que conoce a la vez adaptadores,
// casos de uso y UI. Sustituye a cualquier contenedor de dependencias.
const lectorComic = new CbzZipAdapter();
const abrirComic = new AbrirComicUseCase(lectorComic);

new VisorComic(abrirComic).iniciar();
