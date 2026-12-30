/** Intenciones de navegación emitidas al detectar un swipe. */
export interface RespuestaGesto {
  /** Deslizar hacia la izquierda (adelante en lectura LTR). */
  izquierda: () => void;
  /** Deslizar hacia la derecha (atrás en lectura LTR). */
  derecha: () => void;
}

/** Desplazamiento mínimo en px para considerar el toque un swipe. */
const UMBRAL_DESPLAZAMIENTO = 48;

/**
 * Traduce gestos táctiles de swipe en el visor en intenciones de
 * navegación. Solo responde si el movimiento es claramente horizontal,
 * para no robar los gestos verticales del sistema.
 */
export class GestosTactiles {
  private origenX = 0;
  private origenY = 0;
  private activo = false;

  constructor(
    private readonly elemento: HTMLElement,
    private readonly alDeslizar: RespuestaGesto,
  ) {
    this.elemento.addEventListener('touchstart', this.alIniciar, { passive: true });
    this.elemento.addEventListener('touchend', this.alTerminar, { passive: true });
  }

  private alIniciar = (evento: TouchEvent): void => {
    const toque = evento.touches[0];
    if (!toque) return;
    this.origenX = toque.clientX;
    this.origenY = toque.clientY;
    this.activo = true;
  };

  private alTerminar = (evento: TouchEvent): void => {
    if (!this.activo) return;
    this.activo = false;

    const toque = evento.changedTouches[0];
    if (!toque) return;

    const dx = toque.clientX - this.origenX;
    const dy = toque.clientY - this.origenY;

    if (Math.abs(dx) < UMBRAL_DESPLAZAMIENTO) return;
    if (Math.abs(dx) <= Math.abs(dy)) return;

    if (dx < 0) {
      this.alDeslizar.izquierda();
    } else {
      this.alDeslizar.derecha();
    }
  };
}
