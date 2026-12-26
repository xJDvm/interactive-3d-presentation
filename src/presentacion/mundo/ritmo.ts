import { limitar } from './base';

/**
 * Tiempo de la frase actual. Las escenas se apoyan en esto y no en segundos fijos:
 * así, al cambiar el guion o la voz, la animación se estira o se encoge sola.
 */
export const ritmo = {
  /** Segundos, contados desde que empezó la toma, en que arranca la voz. */
  inicio: 0,
  /** Duración real del audio, o la estimada por el texto si aún no hay audio. */
  dura: 0,
  /** Segundos desde que la Luna terminó de hablar; -1 mientras habla. */
  fin: -1,
  /** Segundo de la toma en que la voz va por la fracción `f` (0 a 1). */
  en(f: number) { return this.inicio + this.dura * f; },
  /** Duración pedida como parte de la voz, entre un mínimo y un máximo razonables. */
  parte(f: number, min: number, max: number) { return limitar(this.dura * f, min, max); },
};
