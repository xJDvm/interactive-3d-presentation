import { COLORES, type Persona } from '../compartido/protocolo';
import { cuadro, repartirFilas, totalCuadros, type Mural } from '../compartido/mural';
import type { Tendedero } from './mundo/mundos';
import type { Luciernagas } from './mundo/gente';

/** Dirige la foto que se limpia entre todos: reparte cuadritos, lleva la cuenta y decide cuándo está lista. */
export class Revelado {
  mural: Mural | null = null;
  private indice = 0;
  private solo = 0;
  private gente: Persona[] = [];

  constructor(
    private tendedero: Tendedero, private bichos: Luciernagas,
    private avisar: (m: Mural) => void, private alCuadro: (hechos: number, total: number) => void, private alCompletar: () => void,
  ) {}

  /** Todavía queda niebla. */
  get pendiente() { return !!this.mural && this.mural.hechos.length < totalCuadros(this.mural.filas); }

  empezar(indice: number, gente: Persona[]) {
    const con = gente.filter((p) => p.conectada);
    this.gente = gente; this.indice = indice; this.solo = 0;
    const filas = con.length ? repartirFilas(con.length) : [3, 3, 3];
    this.mural = { numero: indice + 1, filas, quien: Object.fromEntries(con.map((p, i) => [p.id, i])), hechos: [] };
    this.tendedero.empanar(indice, Array.from({ length: totalCuadros(filas) }, (_, i) => this.pinta(i)));
    this.avisar(this.mural);
  }
  terminar() { this.mural = null; this.tendedero.despejar(); this.bichos.destino.clear(); }

  private pinta(i: number) {
    const p = this.gente.find((g) => this.mural!.quien[g.id] === i);
    return { r: cuadro(this.mural!.filas, i), color: p ? COLORES[p.color] : '#aab6f0', nombre: p?.nombre };
  }

  /** Quien llega tarde ayuda en un cuadrito; los de quien se fue pasan a alguien que ya terminó. */
  cambioGente(gente: Persona[]) {
    this.gente = gente;
    if (!this.mural || !this.pendiente) return;
    const m = this.mural, antes = JSON.stringify(m.quien), con = gente.filter((p) => p.conectada), ids = new Set(con.map((p) => p.id));
    const faltan = Array.from({ length: totalCuadros(m.filas) }, (_, i) => i).filter((i) => !m.hechos.includes(i));
    const manos = (i: number) => con.filter((p) => m.quien[p.id] === i).length;
    for (const p of con) if (m.quien[p.id] === undefined) m.quien[p.id] = [...faltan].sort((a, b) => manos(a) - manos(b))[0];
    for (const i of faltan) if (!manos(i)) {
      const libre = con.find((p) => m.hechos.includes(m.quien[p.id]));
      if (libre) m.quien[libre.id] = i;
    }
    for (const id of this.bichos.destino.keys()) if (!ids.has(id)) this.bichos.destino.delete(id);
    if (JSON.stringify(m.quien) !== antes) this.avisar(m);
  }

  trazo(id: string, pts: number[]) {
    const m = this.mural, i = m?.quien[id];
    if (!m || i === undefined || m.hechos.includes(i)) return;
    const r = cuadro(m.filas, i);
    this.tendedero.borrar(this.indice, r, pts);
    this.bichos.destino.set(id, this.tendedero.punto(this.indice, r.x + (pts[pts.length - 2] / 99) * r.w, r.y + (pts[pts.length - 1] / 99) * r.h));
  }

  listo(id: string, i: number) { if (this.mural?.quien[id] === i) this.marcar(i); }

  private marcar(i: number) {
    const m = this.mural!;
    if (m.hechos.includes(i)) return;
    m.hechos.push(i); this.tendedero.limpiar(this.indice, cuadro(m.filas, i));
    for (const [id, q] of Object.entries(m.quien)) if (q === i) this.bichos.destino.delete(id);
    this.alCuadro(m.hechos.length, totalCuadros(m.filas));
    this.cambioGente(this.gente);
    this.avisar(m);
    if (!this.pendiente) { this.bichos.destino.clear(); this.tendedero.despejar(); this.alCompletar(); }
  }

  /** Con → se termina lo que falte. */
  completar() { while (this.pendiente) this.marcar(this.siguienteLibre()); }
  private siguienteLibre() { let i = 0; while (this.mural!.hechos.includes(i)) i++; return i; }

  /** Sin nadie conectado, la foto se limpia sola. */
  actualizar(dt: number, hablando: boolean) {
    if (!this.pendiente || hablando || this.gente.some((p) => p.conectada)) return;
    this.solo += dt;
    if (this.solo > 0.45) { this.solo = 0; this.marcar(this.siguienteLibre()); }
  }
}
