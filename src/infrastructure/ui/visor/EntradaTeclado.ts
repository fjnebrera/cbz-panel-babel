/** Intenciones de navegación emitidas al pulsar las flechas del teclado. */
export interface RespuestaTeclado {
  anterior: () => void;
  siguiente: () => void;
}

/**
 * Escucha global del teclado para navegar el cómic con ←/→. El presentador
 * decide si hay cómic cargado; esta clase solo traduce teclas en intenciones.
 */
export class EntradaTeclado {
  constructor(private readonly alPulsar: RespuestaTeclado) {
    window.addEventListener('keydown', this.alPulsarTecla);
  }

  private alPulsarTecla = (evento: KeyboardEvent): void => {
    switch (evento.key) {
      case 'ArrowLeft':
        this.alPulsar.anterior();
        break;
      case 'ArrowRight':
        this.alPulsar.siguiente();
        break;
      default:
        break;
    }
  };
}
