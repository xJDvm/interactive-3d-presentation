import { BORRADOR, HOJA, MAX_DIBUJO, MAX_TRAZOS, type Trazo } from '../compartido/protocolo';
import { estilo, pintarTrazo } from '../compartido/trazos';

const LADO = 640;
/** Hoja para dibujar con el dedo, con colores, grosores y borrador. Guarda los trazos listos para enviar. */
export class Hoja {
  trazos: Trazo[] = [];
  tinta = 0; grosor = 1;
  /** Cada vez que el dibujo cambia: un trazo que crece, deshacer o borrar todo. */
  alCambiar?: () => void;
  /** Al levantar el dedo y mientras se traza, en 0..1: para que la luciérnaga vaya en la punta. */
  alTrazar?: (x: number, y: number, fin: boolean) => void;
  private c: CanvasRenderingContext2D;
  /** Lo ya terminado, para repintar solo el trazo que va creciendo. */
  private hecho = document.createElement('canvas');
  private actual?: Trazo;
  constructor(public cv: HTMLCanvasElement) {
    cv.width = cv.height = this.hecho.width = this.hecho.height = LADO; this.c = cv.getContext('2d')!;
    const punto = (e: PointerEvent) => { const r = cv.getBoundingClientRect(), q = (v: number) => Math.max(0, Math.min(HOJA, Math.round(v * HOJA))); return [q((e.clientX - r.left) / r.width), q((e.clientY - r.top) / r.height)]; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (this.actual || this.lleno()) return; cv.setPointerCapture(e.pointerId);
      const [x, y] = punto(e); this.actual = [estilo(this.tinta, this.grosor), x, y]; this.trazos.push(this.actual); this.pintar(); this.alCambiar?.(); this.alTrazar?.(x / HOJA, y / HOJA, false);
    });
    cv.addEventListener('pointermove', (e) => {
      const p = this.actual; if (!p || !cv.hasPointerCapture(e.pointerId) || this.lleno()) return; const [x, y] = punto(e);
      if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 3.5) return; p.push(x, y); this.pintar(); this.alCambiar?.(); this.alTrazar?.(x / HOJA, y / HOJA, false);
    });
    for (const f of ['pointerup', 'pointercancel'] as const) cv.addEventListener(f, (e) => {
      const p = this.actual; if (!p || !cv.hasPointerCapture(e.pointerId)) return;
      this.actual = undefined; pintarTrazo(this.hecho.getContext('2d')!, LADO, p); this.pintar(); this.alTrazar?.(p[p.length - 2] / HOJA, p[p.length - 1] / HOJA, true);
    });
  }
  /** Ya no cabe más: hay que deshacer algo para seguir. */
  lleno() { return (!this.actual && this.trazos.length >= MAX_TRAZOS) || this.trazos.reduce((a, t) => a + t.length, 0) >= MAX_DIBUJO - 3; }
  get borrando() { return this.tinta === BORRADOR; }
  deshacer() { this.trazos.pop(); this.rehacer(); }
  vaciar() { this.trazos = []; this.rehacer(); }
  private rehacer() {
    this.actual = undefined; const c = this.hecho.getContext('2d')!; c.clearRect(0, 0, LADO, LADO);
    for (const t of this.trazos) pintarTrazo(c, LADO, t);
    this.pintar(); this.alCambiar?.();
  }
  private pintar() { this.c.clearRect(0, 0, LADO, LADO); this.c.drawImage(this.hecho, 0, 0); if (this.actual) pintarTrazo(this.c, LADO, this.actual); }
}
