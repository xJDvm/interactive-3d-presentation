import type { IdEscena } from '../contenido/tipos';

/**
 * La banda sonora: se compone sola mientras suena, sin archivos ni canciones con derechos.
 * Una misma melodía (MOTIVO) vuelve disfrazada en casi todas las escenas, como en el cine: cajita
 * de música al comienzo, pádel con batería, jazz en el pool, triste en el falso final y grande al cierre.
 * `temaDe` dice qué suena en cada momento; los golpes sueltos (disco rayado, redoble…) están al final.
 */
export type Tema = 'cuna' | 'paseo' | 'amor' | 'fiesta' | 'accion' | 'lenta' | 'triste' | 'duda' | 'suspenso' | 'misterio' | 'jazz' | 'entreno' | 'viaje' | 'grande';
export type Golpe = 'viento' | 'impacto' | 'disco' | 'redoble' | 'revelacion' | 'trombon' | 'aplauso' | 'claqueta' | 'subida';

/** `i` es el plano de la escena, el mismo que usa la cámara. `gala`: la pregunta de los disfraces. */
export function temaDe(e: IdEscena, i: number, clase?: 'helado' | 'mensaje' | 'gala'): Tema {
  switch (e) {
    case 'aviso': return 'misterio';
    case 'portada': return 'cuna';
    case 'mundos': return i < 2 ? 'paseo' : 'amor';
    case 'qr': return 'fiesta';
    case 'puente': return i < 2 ? 'accion' : 'amor';
    case 'cancha': return (['accion', 'accion', 'lenta', 'paseo', 'triste', 'fiesta', 'accion'] as Tema[])[i] ?? 'accion';
    case 'encuesta': return ([clase === 'mensaje' ? 'suspenso' : clase === 'gala' ? 'jazz' : 'paseo', clase === 'gala' ? 'jazz' : 'duda', 'suspenso', 'paseo'] as Tema[])[i % 4];
    case 'mensajes': case 'recuerdos': return 'amor';
    case 'pool': return 'jazz';
    case 'familia': return i < 2 ? 'suspenso' : 'paseo';
    case 'gimnasio': return 'entreno';
    case 'viaje': return 'viaje';
    case 'gracias': return (['suspenso', 'misterio', 'fiesta', 'amor', 'viaje', 'amor'] as Tema[])[i] ?? 'amor';
    case 'juego': return (['accion', 'paseo', 'suspenso', 'paseo', 'suspenso', 'fiesta'] as Tema[])[i] ?? 'accion';
    case 'final': return (['cuna', 'amor', 'grande', 'grande', 'fiesta', 'misterio'] as Tema[])[i] ?? 'amor';
  }
}

/** El golpe que abre un momento, justo antes de que hable la Luna. */
export function golpeDe(e: IdEscena, i: number): Golpe | undefined {
  if (e === 'aviso' && i > 0) return 'impacto';
  if (e === 'portada' && i === 1) return 'disco';
  if (e === 'cancha') return ({ 2: 'subida', 3: 'trombon', 5: 'disco' } as Record<number, Golpe>)[i];
  if (e === 'encuesta') return ({ 2: 'redoble', 3: 'revelacion' } as Record<number, Golpe>)[i % 4];
  if (e === 'gracias' && i === 0) return 'impacto';
  if (e === 'juego') return i === 4 ? 'redoble' : i % 2 ? undefined : 'impacto';
  if (e === 'final' && i === 2) return 'subida';
}

const _ = null;
/** Ocho compases en corcheas, en semitonos desde do central. */
const MOTIVO = [
  4, _, 7, _, 12, _, 11, 7, 9, _, _, _, 4, _, _, _, 5, _, 9, _, 12, _, 14, 12, 11, _, _, _, 7, _, _, _,
  16, _, 14, _, 12, _, 11, 12, 9, _, _, _, 12, _, _, _, 17, _, 16, _, 14, _, 12, 14, 12, _, _, _, _, _, _, _,
];
const ACORDES = [[0, 4, 7], [-3, 0, 4], [-7, 0, 5], [-5, -1, 2], [0, 4, 7], [-3, 0, 4], [-7, -3, 2], [0, 4, 7]];
const MENOR = [[0, 3, 7], [-4, 0, 3], [-7, 0, 5], [-5, -1, 2]];
/** La misma melodía, triste. */
const menor = (s: number) => s + ({ 4: -1, 9: -1, 11: -1 }[((s % 12) + 12) % 12] ?? 0);
const hz = (s: number) => 261.63 * 2 ** (s / 12);

interface Pista { m: AudioNode; p: AudioNode }
interface Partitura { bpm: number; /** Corcheas por compás. */ compas: number; toca(b: Banda, k: Pista, n: number, t: number, c: number): void; swing?: number; /** Iguala el volumen entre temas. */ vol: number }

const mel = (n: number) => MOTIVO[n % 64], acorde = (n: number, por = 8) => ACORDES[Math.floor(n / por) % 8];

const TEMAS: Record<Tema, Partitura> = {
  /** Cajita de música y un colchón lejano. */
  cuna: { vol: 1.13, bpm: 80, compas: 8, toca(b, k, n, t, c) {
    const a = acorde(n), s = mel(n);
    if (n % 8 === 0) b.cuerdas(k.m, a, t, c * 8, 0.035);
    if (s !== _) b.caja(k.m, s + 12, t, 1.8, 0.13);
    b.caja(k.m, a[[0, 1, 2, 1][n % 4]] + 12, t, 1.1, 0.035);
  } },
  /** Caminata tranquila y con humor: marimba, bajo y chasquidos. */
  paseo: { vol: 1.95, bpm: 104, compas: 8, swing: 0.16, toca(b, k, n, t, c) {
    const a = acorde(n), s = mel(n);
    if (n % 4 === 0) b.bajo(k.m, a[n % 8 ? 2 : 0] - 12, t, c * 1.6, 0.2);
    if (n % 4 === 2) for (const x of a) b.pizzi(k.m, x + 12, t, 0.05);
    if (s !== _ && Math.floor(n / 32) % 2 === 0) b.marimba(k.m, s + 12, t, 0.15);
    if (Math.floor(n / 32) % 2 && n % 8 === 6) b.marimba(k.m, a[2] + 12, t, 0.12);
    if (n % 8 === 4) b.palma(k.p, t, 0.07); b.plato(k.p, t, 0.012, 0.03);
  } },
  /** Piano y cuerdas: el tema de los dos. */
  amor: { vol: 0.75, bpm: 72, compas: 8, toca(b, k, n, t, c) {
    const a = acorde(n), s = mel(n);
    if (n % 8 === 0) { b.cuerdas(k.m, [a[0] - 12, ...a], t, c * 8, 0.06); b.piano(k.m, a[0] - 12, t, 2.6, 0.13); }
    if (n % 2 && n % 8 !== 7) b.piano(k.m, a[[0, 1, 2, 1][(n >> 1) % 4]], t, 1.4, 0.05);
    if (s !== _) b.piano(k.m, s + 12, t, 2.2, 0.15);
    if (s !== _ && Math.floor(n / 64) % 2) b.violin(k.m, s, t, c * 1.9, 0.05);
  } },
  /** Para esperar, celebrar y los créditos. */
  fiesta: { vol: 1.5, bpm: 118, compas: 8, toca(b, k, n, t, c) {
    const a = acorde(n), s = mel(n), v = n % 8;
    if (v % 2 === 0) b.bombo(k.p, t, v % 4 ? 0.12 : 0.28); if (v % 4 === 2) b.palma(k.p, t, 0.14); b.plato(k.p, t, v % 2 ? 0.04 : 0.018, 0.04);
    if ([0, 3, 6].includes(v)) b.bajo(k.m, a[0] - 12, t, c * 1.4, 0.2);
    if ([1, 3, 4, 6].includes(v)) for (const x of a) b.pizzi(k.m, x + 12, t, 0.055);
    if (s !== _) b.caja(k.m, s + 12, t, 0.8, 0.12);
    if (s !== _ && Math.floor(n / 64) % 2) b.metal(k.m, s, t, c * 1.6, 0.06);
  } },
  /** Persecución de película: cuerdas picadas y tambores. */
  accion: { vol: 1.64, bpm: 138, compas: 8, toca(b, k, n, t, c) {
    const a = MENOR[Math.floor(n / 8) % 4], v = n % 8, s = MOTIVO[Math.floor(n / 2) % 64], capa = Math.floor(n / 32);
    b.arco(k.m, a[0] - 12 + (v % 4 === 3 ? 7 : 0), t, c * 0.55, v % 4 ? 0.07 : 0.12);
    if (v === 0 || v === 3 || v === 6) b.timbal(k.p, a[0] - 24, t, v ? 0.2 : 0.34);
    if (capa > 0) { b.plato(k.p, t, 0.03, 0.03); if (v === 4) b.caja2(k.p, t, 0.15); }
    if (n % 2 === 0 && s !== _ && capa % 4 > 0) b.metal(k.m, menor(s), t, c * 1.8, 0.075);
    if (n % 32 === 31) b.barrido(k.p, t - c * 3, c * 4, 0.08);
  } },
  /** Cámara lenta: corazón, un acorde que no resuelve y brillos. */
  lenta: { vol: 0.68, bpm: 54, compas: 4, toca(b, k, n, t, c) {
    if (n % 2 === 0) { b.latido(k.p, t, 0.5); b.latido(k.p, t + 0.2, 0.32); }
    if (n % 8 === 0) b.cuerdas(k.m, [-15, -8, -1, 4 + (Math.floor(n / 8) % 3)], t, c * 8.5, 0.075);
    if (n % 4 === 1) b.caja(k.m, [16, 23, 19, 28][Math.floor(n / 4) % 4], t, 3, 0.07);
  } },
  /** El falso final: demasiado triste para ser verdad. */
  triste: { vol: 0.83, bpm: 60, compas: 8, toca(b, k, n, t, c) {
    const a = MENOR[Math.floor(n / 8) % 4], s = mel(n);
    if (n % 8 === 0) { b.cuerdas(k.m, [a[0] - 12, ...a], t, c * 8, 0.05); b.piano(k.m, a[0] - 12, t, 3, 0.13); }
    if (n % 8 === 4) b.piano(k.m, a[1], t, 2, 0.06);
    if (s !== _) b.violin(k.m, menor(s) + 12, t, c * (n % 8 === 0 ? 2.2 : 1.8), 0.09);
  } },
  /** Concurso: pizzicato y un reloj que se va llenando de instrumentos. */
  duda: { vol: 2.4, bpm: 112, compas: 8, toca(b, k, n, t, c) {
    const v = n % 8, capa = Math.floor(n / 16), r = [0, 0, -4, -5][Math.floor(n / 16) % 4];
    if (v % 2 === 0) b.reloj(k.p, t, v % 4 === 0, 0.13);
    const f = [0, _, 3, _, 7, 6, 3, _][v]; if (f !== _) b.pizzi(k.m, f + r + 12, t, 0.13);
    if (v === 0 || v === 5) b.bajo(k.m, r - 12, t, c * 1.3, 0.2);
    if (capa > 1 && v % 2) b.plato(k.p, t, 0.03, 0.03);
    if (capa > 2 && n % 16 === 0) b.tremolo(k.m, [r, r + 3, r + 7], t, c * 15, 0.03);
    if (capa > 1 && n % 32 === 30) b.marimba(k.m, 23, t, 0.1);
  } },
  /** Latidos, cuerdas que tiemblan y un zumbido que no se decide. */
  suspenso: { vol: 0.65, bpm: 66, compas: 8, toca(b, k, n, t, c) {
    const comp = Math.floor(n / 8), v = n % 8;
    if (v === 0) { b.zumbido(k.m, -24, t, c * 8.4, 0.12); b.tremolo(k.m, comp % 2 ? [12, 13, 18] : [12, 15, 18], t, c * 7.6, 0.028 + Math.min(4, comp) * 0.004); }
    if (v % 4 === 0) { b.latido(k.p, t, 0.42); b.latido(k.p, t + 0.24, 0.26); }
    if (comp % 2 && v === 5) b.piano(k.m, [23, 18][(comp >> 1) % 2], t, 3.2, 0.06);
  } },
  /** Detective de puntillas. */
  misterio: { vol: 2.1, bpm: 88, compas: 8, swing: 0.22, toca(b, k, n, t, c) {
    const v = n % 8, r = [0, 0, 5, -5][Math.floor(n / 16) % 4], f = [0, _, 3, _, 6, _, 7, 6][v];
    if (f !== _ && !(n % 16 > 12)) b.pizzi(k.m, f + r, t, 0.13);
    if (v === 0) b.bajo(k.m, r - 12, t, c * 2, 0.2);
    if (v === 2 || v === 6) b.palma(k.p, t, 0.05);
    if (n % 32 === 16) b.violin(k.m, 15, t, c * 6, 0.035);
    if (n % 32 === 30) b.caja(k.m, 18, t, 2, 0.06);
  } },
  /** Club nocturno: contrabajo, escobillas y piano. */
  jazz: { vol: 1.46, bpm: 126, compas: 8, swing: 0.32, toca(b, k, n, t, c) {
    const v = n % 8, q = Math.floor(n / 8) % 4, A = [[-3, 0, 4, 7], [-10, 0, 5, 9], [-5, -1, 5, 9], [0, 4, 7, 11]][q], camina = [[-15, -12, -8, -9], [-10, -7, -3, -4], [-5, -8, -10, -11], [-12, -8, -5, -13]][q];
    if (v % 2 === 0) b.bajo(k.m, camina[v >> 1], t, c * 1.7, 0.26);
    if (v % 4 === 2) b.escobilla(k.p, t, 0.1); if (v % 2 === 0 || v % 4 === 3) b.plato(k.p, t, 0.035, 0.09);
    if (v === 1 || v === 6 && q % 2) for (const x of A.slice(1)) b.piano(k.m, x, t, 0.5, 0.045);
    const s = MOTIVO[n % 64]; if (s !== _ && Math.floor(n / 32) % 4 !== 3) b.metal(k.m, s, t, c * 1.3, 0.055, true);
  } },
  /** Gimnasio: bajo electrónico y bombo. */
  entreno: { vol: 1.5, bpm: 128, compas: 8, toca(b, k, n, t, c) {
    const a = MENOR[Math.floor(n / 16) % 4], v = n % 8, s = MOTIVO[Math.floor(n / 2) % 64], capa = Math.floor(n / 32);
    if (v % 2 === 0) b.bombo(k.p, t, 0.34); else b.plato(k.p, t, 0.05, 0.05); if (v % 4 === 2) b.palma(k.p, t, 0.13);
    b.arco(k.m, a[0] - 24 + (v % 2 ? 12 : 0), t, c * 0.6, v % 2 ? 0.13 : 0.07);
    if (v === 0 || v === 3) b.metal(k.m, a[1], t, c, 0.05), b.metal(k.m, a[2], t, c, 0.05);
    if (capa % 2 && n % 2 === 0 && s !== _) b.metal(k.m, menor(s), t, c * 1.7, 0.07);
  } },
  /** Vals para volar. */
  viaje: { vol: 1.29, bpm: 138, compas: 6, toca(b, k, n, t, c) {
    const comp = Math.floor(n / 6), a = ACORDES[(comp >> 1) % 8], v = n % 6, s = MOTIVO[(comp * 4 + [0, _, 1, _, 2, 3][v]!) % 64];
    if (v === 0) { b.bajo(k.m, a[0] - 12, t, c * 3, 0.17); b.cuerdas(k.m, a, t, c * 6.3, 0.045); }
    if (v === 2 || v === 4) for (const x of a) b.pizzi(k.m, x + 12, t, 0.04);
    if ((v !== 1 && v !== 3) && s !== _) { b.caja(k.m, s + 12, t, 1.4, 0.1); if (comp >= 16) b.violin(k.m, s + 12, t, c * 2, 0.045); }
  } },
  /** Toda la orquesta, creciendo compás a compás. */
  grande: { vol: 0.78, bpm: 76, compas: 8, toca(b, k, n, t, c) {
    const a = acorde(n), s = mel(n), x = Math.min(1, 0.45 + n / 90), v = n % 8;
    if (v === 0) { b.cuerdas(k.m, [a[0] - 12, ...a, a[1] + 12], t, c * 8.2, 0.07 * x); b.timbal(k.p, a[0] - 24, t, 0.34 * x); b.piano(k.m, a[0] - 12, t, 2.6, 0.12); }
    b.caja(k.m, a[n % 3] + 24, t, 0.9, 0.022 * x);
    if (s !== _) { b.violin(k.m, s + 12, t, c * 2, 0.08 * x); b.piano(k.m, s + 12, t, 2, 0.1); if (n >= 64) b.metal(k.m, s, t, c * 2, 0.07); }
    if (n % 32 === 28) b.barrido(k.p, t, c * 4, 0.09 * x); if (n % 32 === 0 && n) b.crash(k.p, t, 0.12);
  } },
};

export class Banda {
  readonly musica: GainNode;
  readonly golpes: GainNode;
  private mezcla: GainNode;
  private eco: ConvolverNode;
  private soplo: AudioBuffer;
  private onda: PeriodicWave;
  private actual?: { tema: Tema; pista: GainNode; seco: GainNode; n: number; sig: number };

  constructor(private c: BaseAudioContext, destino: AudioNode = c.destination) {
    this.musica = c.createGain(); this.golpes = c.createGain(); this.golpes.gain.value = 0.55;
    // El compresor va antes del volumen: así, al bajar la música para que hable la Luna, baja de verdad
    const [cm, cg] = [0, 1].map(() => { const x = c.createDynamicsCompressor(); x.threshold.value = -16; x.ratio.value = 4; x.attack.value = 0.006; x.release.value = 0.2; return x; });
    this.mezcla = c.createGain(); this.mezcla.connect(cm).connect(this.musica).connect(destino); this.golpes.connect(cg).connect(destino);
    this.soplo = this.ruidoBlanco(2, 1);
    // Sala de cine: dos segundos de eco que se apagan
    const eco = this.ruidoBlanco(2.2, 2); for (let ch = 0; ch < 2; ch++) { const d = eco.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= (1 - i / d.length) ** 3.2; }
    this.eco = c.createConvolver(); this.eco.buffer = eco;
    const h = c.createGain(); h.gain.value = 0.5; this.eco.connect(h).connect(this.mezcla);
    this.onda = c.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.42, 0.24, 0.1, 0.06, 0.03]));
  }
  private ruidoBlanco(s: number, canales: number) {
    const b = this.c.createBuffer(canales, this.c.sampleRate * s, this.c.sampleRate);
    for (let ch = 0; ch < canales; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return b;
  }

  /** Cambia de tema: el anterior se desvanece y el nuevo entra desde su primer compás. */
  poner(tema: Tema, t = this.c.currentTime, espera = 0.35) {
    if (this.actual?.tema === tema) return;
    this.quitar(t);
    const pista = this.c.createGain(), seco = this.c.createGain();
    for (const g of [pista, seco]) { g.gain.value = TEMAS[tema].vol; g.connect(this.mezcla); }
    pista.connect(this.eco);
    this.actual = { tema, pista, seco, n: 0, sig: t + espera };
  }
  private quitar(t: number) {
    const a = this.actual; if (!a) return; this.actual = undefined;
    for (const g of [a.pista, a.seco]) { g.gain.setValueAtTime(TEMAS[a.tema].vol, t); g.gain.linearRampToValueAtTime(0, t + 0.7); }
    if ('close' in this.c) setTimeout(() => { a.pista.disconnect(); a.seco.disconnect(); }, 1500);
  }
  /** Escribe las notas que faltan hasta ese segundo. */
  programar(hasta: number, ahora = this.c.currentTime) {
    const a = this.actual; if (!a) return;
    if (a.sig < ahora) a.sig = ahora + 0.05; // la pestaña estuvo dormida
    const p = TEMAS[a.tema], c = 30 / p.bpm;
    while (a.sig < hasta) { p.toca(this, { m: a.pista, p: a.seco }, a.n, a.sig + (a.n % 2 ? (p.swing ?? 0) * c : 0), c); a.n++; a.sig += c; }
  }

  // ───────── Instrumentos: destino, semitono, cuándo, duración, volumen ─────────
  private env(a: AudioNode, t: number, dur: number, vol: number, ataque = 0.005, sostiene = false) {
    const g = this.c.createGain(); g.connect(a);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + ataque);
    if (sostiene) { g.gain.setValueAtTime(vol, t + Math.max(ataque, dur * 0.75)); g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.15); }
    else g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, ataque + 0.02));
    return g;
  }
  private osc(a: AudioNode, f: number, t: number, dur: number, tipo: OscillatorType | PeriodicWave = 'sine', hasta = f, desafina = 0) {
    const o = this.c.createOscillator(); if (typeof tipo === 'string') o.type = tipo as OscillatorType; else o.setPeriodicWave(tipo as PeriodicWave);
    o.frequency.setValueAtTime(f, t); if (hasta !== f) o.frequency.exponentialRampToValueAtTime(hasta, t + dur); o.detune.value = desafina;
    o.connect(a); o.start(t); o.stop(t + dur * 1.15 + 0.05); return o;
  }
  private filtro(a: AudioNode, tipo: BiquadFilterType, f: number, q = 0.7) { const b = this.c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.connect(a); return b; }
  private ruido(a: AudioNode, t: number, dur: number, vol: number, tipo: BiquadFilterType, f: number, q = 0.8, ataque = 0.002, hasta = f) {
    const s = this.c.createBufferSource(), b = this.filtro(this.env(a, t, dur, vol, ataque), tipo, f, q);
    if (hasta !== f) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(hasta, t + dur); }
    s.buffer = this.soplo; s.loop = true; s.connect(b); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  caja(a: AudioNode, s: number, t: number, dur: number, vol: number) { const f = hz(s); this.osc(this.env(a, t, dur, vol), f, t, dur); this.osc(this.env(a, t, dur * 0.4, vol * 0.2), f * 3.01, t, dur * 0.4); this.osc(this.env(a, t, dur * 0.15, vol * 0.08), f * 5.4, t, dur * 0.15); }
  marimba(a: AudioNode, s: number, t: number, vol: number) { const f = hz(s); this.osc(this.env(a, t, 0.4, vol), f, t, 0.4); this.osc(this.env(a, t, 0.09, vol * 0.4), f * 3.95, t, 0.09); }
  piano(a: AudioNode, s: number, t: number, dur: number, vol: number) { const f = hz(s), g = this.env(this.filtro(a, 'lowpass', Math.min(5200, f * 6)), t, dur, vol, 0.006); this.osc(g, f, t, dur, this.onda, f, -3); this.osc(g, f, t, dur, this.onda, f, 3); }
  pizzi(a: AudioNode, s: number, t: number, vol: number) { const f = hz(s); this.osc(this.env(this.filtro(a, 'lowpass', f * 4), t, 0.22, vol, 0.003), f, t, 0.22, 'triangle'); this.osc(this.env(a, t, 0.05, vol * 0.3, 0.002), f * 2, t, 0.05); }
  bajo(a: AudioNode, s: number, t: number, dur: number, vol: number) { const f = hz(s); this.osc(this.env(a, t, dur, vol, 0.008), f, t, dur, 'triangle'); this.osc(this.env(a, t, dur * 0.5, vol * 0.35, 0.005), f * 2, t, dur * 0.5); }
  cuerdas(a: AudioNode, notas: number[], t: number, dur: number, vol: number) {
    const g = this.env(this.filtro(a, 'lowpass', 1500), t, dur, vol, Math.min(0.9, dur * 0.3), true);
    for (const s of notas) for (const d of [-7, 6]) this.osc(g, hz(s), t, dur, 'sawtooth', undefined, d);
  }
  violin(a: AudioNode, s: number, t: number, dur: number, vol: number) {
    const f = hz(s), g = this.env(this.filtro(a, 'lowpass', 2600), t, dur, vol, 0.09, true), v = this.c.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(f * 0.009, t + 0.35);
    this.osc(v, 5.6, t, dur); for (const d of [-4, 4]) v.connect(this.osc(g, f, t, dur, 'sawtooth', undefined, d).frequency);
  }
  arco(a: AudioNode, s: number, t: number, dur: number, vol: number) { const g = this.env(this.filtro(a, 'lowpass', 1100, 1.5), t, dur, vol, 0.008); this.osc(g, hz(s), t, dur, 'sawtooth', undefined, -6); this.osc(g, hz(s), t, dur, 'sawtooth', undefined, 6); }
  metal(a: AudioNode, s: number, t: number, dur: number, vol: number, sordina = false) {
    const b = this.filtro(this.env(a, t, dur, vol, 0.025, true), 'lowpass', 500, 1); b.frequency.setValueAtTime(500, t); b.frequency.linearRampToValueAtTime(sordina ? 1300 : 2300, t + 0.07); b.frequency.linearRampToValueAtTime(900, t + dur);
    this.osc(b, hz(s), t, dur, 'sawtooth', undefined, -5); this.osc(b, hz(s), t, dur, 'sawtooth', undefined, 5);
  }
  tremolo(a: AudioNode, notas: number[], t: number, dur: number, vol: number) {
    const v = this.c.createGain(); v.gain.value = 0.6; v.connect(this.env(this.filtro(a, 'lowpass', 2400), t, dur, vol, dur * 0.45, true));
    const m = this.c.createGain(); m.gain.value = 0.4; m.connect(v.gain); this.osc(m, 11, t, dur); for (const s of notas) this.osc(v, hz(s), t, dur, 'sawtooth', undefined, Math.random() * 10 - 5);
  }
  zumbido(a: AudioNode, s: number, t: number, dur: number, vol: number) { const g = this.env(this.filtro(a, 'lowpass', 340, 2), t, dur, vol, dur * 0.25, true); for (const d of [-9, 0, 8]) this.osc(g, hz(s + 12), t, dur, 'sawtooth', undefined, d); this.osc(g, hz(s), t, dur); }
  latido(a: AudioNode, t: number, vol: number) { this.osc(this.env(a, t, 0.2, vol, 0.012), 118, t, 0.2, 'sine', 48); this.osc(this.env(a, t, 0.09, vol * 0.25), 210, t, 0.09, 'triangle', 90); }
  bombo(a: AudioNode, t: number, vol: number) { this.osc(this.env(a, t, 0.2, vol, 0.002), 150, t, 0.2, 'sine', 46); }
  timbal(a: AudioNode, s: number, t: number, vol: number) { const f = hz(s); this.osc(this.env(a, t, 0.6, vol, 0.004), f * 1.15, t, 0.6, 'sine', f); this.osc(this.env(a, t, 0.25, vol * 0.35), f * 1.5, t, 0.25); this.ruido(a, t, 0.05, vol * 0.3, 'lowpass', 900); }
  caja2(a: AudioNode, t: number, vol: number) { this.ruido(a, t, 0.14, vol, 'highpass', 1400); this.osc(this.env(a, t, 0.09, vol * 0.7), 230, t, 0.09, 'triangle', 160); }
  plato(a: AudioNode, t: number, vol: number, dur: number) { this.ruido(a, t, dur, vol, 'highpass', 7500); }
  escobilla(a: AudioNode, t: number, vol: number) { this.ruido(a, t, 0.17, vol, 'bandpass', 3200, 0.5, 0.03); }
  palma(a: AudioNode, t: number, vol: number) { for (const d of [0, 0.011, 0.023]) this.ruido(a, t + d, d ? 0.09 : 0.02, vol, 'bandpass', 1500, 1.1); }
  reloj(a: AudioNode, t: number, tic: boolean, vol: number) { this.ruido(a, t, 0.025, vol, 'bandpass', tic ? 3400 : 2500, 5); this.osc(this.env(a, t, 0.04, vol * 0.5), tic ? 1850 : 1400, t, 0.04); }
  barrido(a: AudioNode, t: number, dur: number, vol: number) { this.ruido(a, Math.max(0, t), dur, vol, 'highpass', 2500, 0.7, dur * 0.92, 7000); }
  crash(a: AudioNode, t: number, vol: number) { this.ruido(a, t, 1.8, vol, 'highpass', 4200, 0.5); }

  // ───────── Golpes sueltos ─────────
  golpe(cual: Golpe, t = this.c.currentTime + 0.02) {
    const g = this.golpes;
    switch (cual) {
      case 'viento': this.ruido(g, t, 1.1, 0.9, 'bandpass', 300, 1.2, 0.45, 1500); break;
      case 'impacto': this.osc(this.env(g, t, 1.5, 0.75, 0.004), 92, t, 1.5, 'sine', 30); this.osc(this.env(g, t, 0.3, 0.35), 180, t, 0.3, 'triangle', 60); this.ruido(g, t, 0.5, 0.22, 'lowpass', 700, 0.7, 0.002, 120); break;
      case 'disco': // la aguja se va y vuelve
        for (const [d, a, b, l] of [[0, 700, 3600, 0.13], [0.15, 3300, 500, 0.2], [0.37, 900, 2600, 0.09]]) { this.ruido(g, t + d, l, 2, 'bandpass', a, 3, 0.02, b); this.osc(this.env(g, t + d, l, 0.3, 0.01), a / 3, t + d, l, 'sawtooth', b / 3); } break;
      case 'redoble': for (let i = 0; i < 46; i++) { const u = i / 46; this.caja2(g, t + u * 1.5 + Math.random() * 0.006, 0.09 + u * u * 0.32); } this.crash(g, t + 1.53, 0.22); break;
      case 'revelacion': this.crash(g, t, 0.18); this.timbal(g, -24, t, 0.5); [0, 4, 7, 12, 16].forEach((s, i) => { this.metal(g, s, t, 0.9, 0.075); this.caja(g, s + 24, t + 0.05 + i * 0.05, 1.2, 0.07); }); break;
      case 'trombon': [[0, 5], [0.32, 4], [0.64, 3], [0.96, 2]].forEach(([d, s], i) => { const l = i === 3 ? 1 : 0.27, b = this.filtro(this.env(g, t + d, l, 0.24, 0.03, true), 'lowpass', 1100, 2), v = this.c.createGain(); v.gain.value = i === 3 ? 7 : 0; this.osc(v, 6, t + d, l); v.connect(this.osc(b, hz(s - 5), t + d, l, 'sawtooth', hz(s - (i === 3 ? 6 : 5.2))).frequency); }); break;
      case 'aplauso': for (let i = 0; i < 230; i++) { const u = Math.random(), x = Math.min(1, u * 6) * (1 - u) ** 0.8; this.ruido(g, t + u * 3.6, 0.03 + Math.random() * 0.03, 0.15 + x * 0.9, 'bandpass', 900 + Math.random() * 1500, 1.6); } break;
      case 'claqueta': this.ruido(g, t, 0.05, 1.8, 'bandpass', 1900, 0.8); this.osc(this.env(g, t, 0.07, 0.5), 760, t, 0.07, 'square', 420); break;
      case 'subida': this.barrido(g, t, 1.7, 0.14); this.osc(this.env(this.filtro(g, 'lowpass', 1400), t, 1.75, 0.13, 1.6), 110, t, 1.7, 'sawtooth', 440); this.osc(this.env(g, t + 1.72, 1.2, 0.6, 0.004), 85, t + 1.72, 1.2, 'sine', 32); break;
    }
  }
}
