import { limitar, mezclar, seguir, tramo } from './mundo/base';

/**
 * El esfuerzo de la sala. Cada persona llena su propia barra al tocar y se le vacía sola; el juego
 * avanza según el promedio, así que nadie puede hacerlo por todos. Con una sola persona pide menos.
 */
export class Equipo {
  /** 0 = congelado, 1 = todos ayudando. */
  fuerza = 1;
  progreso = 0;
  private aporte = new Map<string, number>();
  /** Segundos desde el último toque de cada quien. */
  private quieto = new Map<string, number>();
  private gracia = 0;

  empezar() { this.aporte.clear(); this.quieto.clear(); this.progreso = 0; this.fuerza = 1; this.gracia = 2.5; }
  tocar(id: string, peso: number) { this.quieto.set(id, 0); this.aporte.set(id, Math.min(1, (this.aporte.get(id) ?? 0) + peso)); }
  de(id: string) { return this.aporte.get(id) ?? 0; }

  /**
   * `baja`: cuánto se pierde por segundo si nadie ayuda.
   * `prisa`: cuánto más rápido se vacía la barra de quien dejó de tocar.
   */
  actualizar(dt: number, ids: string[], baja = 0, prisa = 0) {
    const n = ids.length; if (!n) { this.fuerza = 1; return; }
    const muchos = Math.min(1, (n - 1) / 4), vacia = mezclar(0.32, 0.48, muchos), segundos = mezclar(11, 16, muchos);
    let suma = 0; for (const id of ids) {
      const q = (this.quieto.get(id) ?? 9) + dt; this.quieto.set(id, q);
      suma += this.de(id); this.aporte.set(id, Math.max(0, this.de(id) - (vacia + (q > 0.4 ? prisa : 0)) * dt));
    }
    this.gracia -= dt;
    // Al empezar hay un momento para reaccionar antes de que se note el frío
    const f = this.progreso >= 1 ? 1 : tramo(suma / n, 0.18, 0.62);
    this.fuerza = seguir(this.fuerza, this.gracia > 0 ? Math.max(f, 0.55) : f, 3, dt);
    if (this.progreso < 1) this.progreso = limitar(this.progreso + dt * (f > 0.03 ? f / segundos : -baja));
  }
}
