import type { AbrirComicUseCase } from '@/application/use-cases/AbrirComicUseCase';
import type { Comic } from '@/domain/entities/Comic';
import type { Pagina } from '@/domain/entities/Pagina';
import { EntradaTeclado } from './EntradaTeclado';
import { GestosTactiles } from './GestosTactiles';

/** Extensiones de archivo aceptadas al abrir (el formato real lo decide el
 *  enrutador por magic bytes; la extensión es solo un filtro amable). */
const EXTENSIONES_ACEPTADAS = /\.(cbz|cbr|zip|rar)$/i;

/** Estados visuales del visor; solo uno es visible a la vez. */
type EstadoVisor = 'vacio' | 'cargando' | 'lectura' | 'error';

function requerir<T extends HTMLElement>(id: string): T {
  const elemento = document.getElementById(id);
  if (!elemento) {
    throw new Error(`Falta el elemento #${id} en el DOM`);
  }
  return elemento as T;
}

function mensajeDe(error: unknown): string {
  return error instanceof Error ? error.message : 'Error inesperado al abrir el cómic';
}

/**
 * Presentador del visor: traduce interacciones (botones, teclado, swipe y
 * arrastrar-y-soltar) en navegación por las páginas del cómic y gestiona los
 * object URLs de las imágenes mostradas.
 */
export class VisorComic {
  private readonly visor = requerir<HTMLElement>('visor');
  private readonly imagen = requerir<HTMLImageElement>('imagen-pagina');
  private readonly titulo = requerir<HTMLElement>('titulo-comic');
  private readonly indicador = requerir<HTMLElement>('indicador');
  private readonly barraSuperior = requerir<HTMLElement>('barra-superior');
  private readonly barraInferior = requerir<HTMLElement>('barra-inferior');
  private readonly estadoVacio = requerir<HTMLElement>('estado-vacio');
  private readonly estadoCargando = requerir<HTMLElement>('estado-cargando');
  private readonly estadoError = requerir<HTMLElement>('estado-error');
  private readonly mensajeError = requerir<HTMLElement>('mensaje-error');
  private readonly btnAnterior = requerir<HTMLButtonElement>('btn-anterior');
  private readonly btnSiguiente = requerir<HTMLButtonElement>('btn-siguiente');
  private readonly btnAbrir = requerir<HTMLButtonElement>('btn-abrir');
  private readonly btnAbrirInicial = requerir<HTMLButtonElement>('btn-abrir-inicial');
  private readonly btnReintentar = requerir<HTMLButtonElement>('btn-reintentar');
  private readonly entradaCbz = requerir<HTMLInputElement>('entrada-cbz');

  private comic: Comic | null = null;
  private indiceActual = 0;
  private cargaActiva = 0;
  private urlActual: string | null = null;
  private precargada: { indice: number; url: string } | null = null;

  constructor(private readonly abrirComic: AbrirComicUseCase) {}

  iniciar(): void {
    this.btnAbrir.addEventListener('click', () => this.entradaCbz.click());
    this.btnAbrirInicial.addEventListener('click', () => this.entradaCbz.click());
    this.btnReintentar.addEventListener('click', () => this.entradaCbz.click());

    this.entradaCbz.addEventListener('change', () => {
      const archivo = this.entradaCbz.files?.[0];
      if (archivo) {
        void this.abrirArchivo(archivo);
      }
      this.entradaCbz.value = '';
    });

    this.btnAnterior.addEventListener('click', () => this.anterior());
    this.btnSiguiente.addEventListener('click', () => this.siguiente());

    this.configurarArrastre();

    new EntradaTeclado({
      anterior: () => this.anterior(),
      siguiente: () => this.siguiente(),
    });

    new GestosTactiles(this.visor, {
      izquierda: () => this.siguiente(),
      derecha: () => this.anterior(),
    });
  }

  private async abrirArchivo(archivo: File): Promise<void> {
    if (!EXTENSIONES_ACEPTADAS.test(archivo.name)) {
      this.mostrarError(`"${archivo.name}" no es un archivo de cómic (.cbz, .cbr, .zip o .rar).`);
      return;
    }

    const carga = ++this.cargaActiva;
    this.comic = null;
    this.liberarRecursos();
    this.mostrarEstado('cargando');

    try {
      const comic = await this.abrirComic.ejecutar(archivo, archivo.name);
      if (carga !== this.cargaActiva) return; // el usuario abrió otro archivo

      this.comic = comic;
      this.titulo.textContent = comic.titulo;
      this.mostrarEstado('lectura');
      this.mostrarPagina(0);
    } catch (error) {
      if (carga !== this.cargaActiva) return;
      this.mostrarError(mensajeDe(error));
    }
  }

  siguiente(): void {
    if (this.comic) this.mostrarPagina(this.indiceActual + 1);
  }

  anterior(): void {
    if (this.comic) this.mostrarPagina(this.indiceActual - 1);
  }

  private mostrarPagina(indice: number): void {
    const comic = this.comic;
    if (!comic) return;

    const pagina = comic.paginaEn(indice);
    if (!pagina) return;

    if (this.urlActual) {
      URL.revokeObjectURL(this.urlActual);
    }
    this.urlActual = this.urlDe(pagina, indice);
    this.imagen.src = this.urlActual;
    this.indiceActual = indice;

    this.indicador.textContent = `${pagina.numero} / ${comic.totalPaginas}`;
    this.btnAnterior.disabled = indice === 0;
    this.btnSiguiente.disabled = indice === comic.totalPaginas - 1;

    // Pre-carga la siguiente página para que el avance sea fluido.
    this.liberarPrecargada();
    const siguientePagina = comic.paginaEn(indice + 1);
    if (siguientePagina) {
      const url = URL.createObjectURL(siguientePagina.contenido);
      new Image().src = url;
      this.precargada = { indice: indice + 1, url };
    }
  }

  private urlDe(pagina: Pagina, indice: number): string {
    if (this.precargada && this.precargada.indice === indice) {
      const { url } = this.precargada;
      this.precargada = null;
      return url;
    }
    return URL.createObjectURL(pagina.contenido);
  }

  private liberarRecursos(): void {
    if (this.urlActual) {
      URL.revokeObjectURL(this.urlActual);
      this.urlActual = null;
    }
    this.liberarPrecargada();
    this.indiceActual = 0;
    this.indicador.textContent = '– / –';
  }

  private liberarPrecargada(): void {
    if (this.precargada) {
      URL.revokeObjectURL(this.precargada.url);
      this.precargada = null;
    }
  }

  private mostrarEstado(estado: EstadoVisor): void {
    this.estadoVacio.hidden = estado !== 'vacio';
    this.estadoCargando.hidden = estado !== 'cargando';
    this.estadoError.hidden = estado !== 'error';
    this.imagen.hidden = estado !== 'lectura';
    this.barraSuperior.hidden = estado === 'vacio';
    this.barraInferior.hidden = estado !== 'lectura';
  }

  private mostrarError(mensaje: string): void {
    this.mensajeError.textContent = mensaje;
    this.mostrarEstado('error');
  }

  private configurarArrastre(): void {
    this.visor.addEventListener('dragover', (evento) => {
      evento.preventDefault();
      this.visor.classList.add('soltando');
    });

    this.visor.addEventListener('dragleave', () => {
      this.visor.classList.remove('soltando');
    });

    this.visor.addEventListener('drop', (evento) => {
      evento.preventDefault();
      this.visor.classList.remove('soltando');
      const archivo = evento.dataTransfer?.files[0];
      if (archivo) {
        void this.abrirArchivo(archivo);
      }
    });
  }
}
