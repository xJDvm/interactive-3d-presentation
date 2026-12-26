import type { Marcador, Vista } from '../compartido/protocolo';

/** Lo que se espera de cada persona: es poco, pero tienen que ayudar todos. */
const CUOTA: Record<string, number> = { puente: 40, estrellas: 5, reflejos: 110 };

/** Lo que valen las dinámicas de la Luna: acertar una pregunta y, como mucho, participar en un momento. Una prueba del Heraldo vale hasta 100. */
const ACIERTO = 20, PARTICIPAR = 5;

/** Puntos de toda la función. En cada minijuego, quien queda primero gana 100 y los demás en proporción, para que todos los juegos valgan igual. */
export class Juegos {
  /** Lo hecho por cada quien en el juego de ahora: golpes, estrellas o puntos de reflejos. */
  ronda = new Map<string, number>();
  resta = 0;
  fase: Marcador['fase'] = 'cerrado';
  cual = '';
  /** Quienes están conectados ahora: si alguien se va, deja de hacer falta su parte. */
  gente: string[] = [];
  /** La parte de cada quien. El segundo intento pide la mitad y el tercero siempre pasa: el cuento nunca se queda trancado. */
  cuota = 0;
  /** Esta ronda se pierde pase lo que pase, para que la sala vea la escena de la derrota. */
  trampa = false;
  exito = true;
  private intentos: Record<string, number> = {};
  /** juego, pregunta o momento → persona → puntos. Repetirlo reemplaza su resultado, no lo suma dos veces. */
  private hechos: Record<string, Record<string, number>>;
  /** El juego que se pierde la primera vez, al azar; queda vacío en cuanto la sala pierde uno, por trampa o de verdad. */
  private trampera: string;
  constructor(private clave: string, private lista: string[]) {
    try { this.hechos = JSON.parse(localStorage.getItem(clave) ?? '{}'); } catch { this.hechos = {}; }
    this.trampera = localStorage.getItem(clave + '-trampa') ?? this.sortear();
  }
  private sortear() { const l = this.lista.filter((c) => CUOTA[c]); return this.guardarTrampa(l[Math.floor(Math.random() * l.length)] ?? ''); }
  private guardarTrampa(cual: string) { localStorage.setItem(this.clave + '-trampa', cual); return cual; }


  empezar(cual: string, segundos: number, gente: string[]) {
    // La galería sigue la misma ronda del retrato: quien dibujó ya tiene un punto
    if (cual !== 'galeria') { this.ronda.clear(); this.elegidos.clear(); }
    this.cual = cual; this.resta = segundos; this.fase = 'jugando'; this.exito = true;
    this.gente = gente; this.trampa = this.trampera === cual;
    const n = this.intentos[cual] ?? 0; this.cuota = n > 1 ? 0 : (CUOTA[cual] ?? 0) * (n ? 0.5 : 1);
  }
  /** Quiénes no han puesto ni la tercera parte de lo suyo. */
  faltan() { return this.cuota ? this.gente.filter((id) => (this.ronda.get(id) ?? 0) < this.cuota / 3) : []; }
  /** De 0 a 1. Quien va sobrado cubre hasta una parte de otro, pero sin ayuda de todos no se llega. */
  avance() {
    if (!this.gente.length || (!this.cuota && !this.trampa)) return 1;
    const a = Math.min(1, this.gente.reduce((s, id) => s + Math.min(2, (this.ronda.get(id) ?? 0) / this.cuota), 0) / this.gente.length);
    return this.trampa ? 0.92 * (1 - Math.exp(-1.8 * a)) : this.faltan().length ? Math.min(0.9, a) : a;
  }
  private elegidos = new Map<string, string>();
  elegir(id: string, quien: string) { if (this.fase === 'jugando' && this.cual === 'galeria' && (id !== quien || this.gente.length === 1) && this.ronda.has(quien)) this.elegidos.set(id, quien);
    else if (this.fase === 'jugando' && !quien) this.elegidos.delete(id); }
  /** El retrato que eligió, si su voto cuenta. */
  eleccion(id: string) { const q = this.elegidos.get(id); return q !== id || this.gente.length === 1 ? q : undefined; }
  /** Cuántos tienen por quién votar: el autor del único retrato no, salvo que esté a solas. */
  electores() { return this.gente.filter((id) => [...this.ronda.keys()].some((q) => q !== id || this.gente.length === 1)).length; }
  /** Cuántos de los que siguen conectados ya votaron. */
  votaron() { return this.gente.filter((id) => this.elegidos.has(id) && (this.gente.length === 1 || this.elegidos.get(id) !== id)).length; }
  votos(id: string) { let n = 0; for (const [de, q] of this.elegidos) if (q === id && (de !== id || this.gente.length === 1)) n++; return n; }
  tabla() { this.fase = 'cerrado'; }
  sumar(id: string, n: number) { if (this.fase === 'jugando') this.ronda.set(id, (this.ronda.get(id) ?? 0) + n); }
  poner(id: string, n: number) { if (this.fase === 'jugando') this.ronda.set(id, n); }
  /** Lo que se muestra mientras se juega: cinco golpes hacen una tabla. */
  visible(id: string) { const n = this.ronda.get(id) ?? 0; return this.cual === 'puente' ? Math.floor(n / 5) : n; }
  mejor() { return Math.max(1, ...this.ronda.values()); }
  total(id: string) { return Object.values(this.hechos).reduce((a, r) => a + (r[id] ?? 0), 0); }

  /** Devuelve true en el instante en que se acaba el tiempo. */
  actualizar(dt: number) {
    if (this.fase !== 'jugando') return false;
    this.resta -= dt; if (this.resta > 0) return false;
    // Sin nadie conectado no hay a quién hacer perder
    this.exito = !this.gente.length || this.avance() >= 1;
    // La derrota por trampa no cuenta como intento: la repetición es una ronda normal
    this.intentos[this.cual] = this.exito || this.trampa ? 0 : (this.intentos[this.cual] ?? 0) + 1;
    if (!this.exito) this.trampera = this.guardarTrampa('');
    this.cerrar(); return true;
  }
  cerrar() {
    if (this.fase !== 'jugando') return;
    this.fase = 'cerrado'; this.resta = 0;
    if (this.cual === 'retrato' || !this.exito) return;
    if (this.cual === 'galeria') for (const id of this.ronda.keys()) this.ronda.set(id, 1 + this.votos(id) * 2);
    // Volver a pasar por una prueba sin jugarla no borra lo ganado
    if (![...this.ronda.values()].some((n) => n > 0)) return;
    const max = this.mejor();
    this.hechos[this.cual] = Object.fromEntries([...this.ronda].map(([id, n]) => [id, Math.round((n / max) * 100)]));
    this.guardar();
  }
  private guardar() { localStorage.setItem(this.clave, JSON.stringify(this.hechos)); }
  /** Las respuestas de todos a una pregunta de la Luna. Llegan completas cada vez: quien cambia de opinión, cambia sus puntos. */
  responder(pregunta: string, quienes: Record<string, number>, correcta: number) {
    this.hechos['pregunta:' + pregunta] = Object.fromEntries(Object.entries(quienes).filter(([, o]) => o === correcta).map(([id]) => [id, ACIERTO])); this.guardar();
  }
  /** Un toque o un lanzamiento es un punto y un dibujo los da todos. El tope hace que tocar sin parar no decida quién gana. */
  participar(momento: string, id: string, entero = false) {
    const h = (this.hechos['momento:' + momento] ??= {}), antes = h[id] ?? 0; if (antes >= PARTICIPAR) return;
    h[id] = entero ? PARTICIPAR : antes + 1; this.guardar();
  }
  borrar() { this.hechos = {}; this.intentos = {}; this.trampera = this.sortear(); this.ronda.clear(); this.fase = 'cerrado'; localStorage.removeItem(this.clave); }

  filas(ids: string[]) {
    return ids.map((id) => ({ id, ronda: this.fase === 'jugando' ? this.visible(id) : this.hechos[this.cual]?.[id] ?? 0, puntos: this.total(id) }))
      .sort((a, b) => (this.fase === 'jugando' ? b.ronda - a.ronda : b.puntos - a.puntos));
  }
  /** Quién gana. En un empate hay varias coronas; sin puntos, ninguna. */
  ganan(ids: string[]) { const max = Math.max(0, ...ids.map((id) => this.total(id))); return max ? ids.filter((id) => this.total(id) === max) : []; }
}
export const segundosDe = (v: Vista) => (v.tipo === 'puente' || v.tipo === 'estrellas' || v.tipo === 'reflejos' || v.tipo === 'retrato' || v.tipo === 'galeria' ? v.juego : undefined);
