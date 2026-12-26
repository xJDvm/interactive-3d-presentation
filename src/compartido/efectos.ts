import type { Reaccion } from './protocolo';

/**
 * Todos los efectos de las interacciones, generados al vuelo: sin archivos ni derechos.
 * Los usan los teléfonos y la computadora. Todas las notas salen de la misma escala que la
 * cajita de música, así que muchos teléfonos sonando a la vez no desafinan.
 */
const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = (grado: number, base = 523.25) => base * 2 ** (ESCALA[Math.max(0, Math.min(ESCALA.length - 1, Math.round(grado)))] / 12);
const azar = (a: number, b: number) => a + Math.random() * (b - a);

interface Tono { a?: number; dur?: number; vol?: number; tipo?: OscillatorType; en?: number; ataque?: number }
interface Ruido { a?: number; dur?: number; vol?: number; q?: number; en?: number; ataque?: number; filtro?: BiquadFilterType }

/** Sonido que dura lo que dura el gesto. */
export interface Continuo { mover(altura: number, velocidad: number): void; soltar(): void }

export class Efectos {
  readonly salida: GainNode;
  private soplo: AudioBuffer;

  constructor(private c: BaseAudioContext, destino: AudioNode = c.destination, private volumen = 1) {
    this.salida = c.createGain(); this.salida.gain.value = volumen;
    // Con muchos toques seguidos, el compresor evita que sature
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.12;
    this.salida.connect(comp).connect(destino);
    this.soplo = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.soplo.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  /** 1 = normal. Se baja mientras la Luna habla. */
  atenuar(x: number) { this.salida.gain.setTargetAtTime(this.volumen * x, this.c.currentTime, 0.08); }

  // ───────── Piezas ─────────
  private envolvente(vol: number, t: number, dur: number, ataque: number) {
    const g = this.c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, ataque + 0.01));
    g.connect(this.salida); return g;
  }
  private tono(f: number, { a = f, dur = 0.2, vol = 0.3, tipo = 'sine', en = 0, ataque = 0.004 }: Tono = {}) {
    const t = this.c.currentTime + en, o = this.c.createOscillator();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (a !== f) o.frequency.exponentialRampToValueAtTime(a, t + dur);
    o.connect(this.envolvente(vol, t, dur, ataque)); o.start(t); o.stop(t + dur + 0.03);
  }
  private ruido(f: number, { a = f, dur = 0.1, vol = 0.3, q = 1, en = 0, ataque = 0.002, filtro = 'bandpass' }: Ruido = {}) {
    const t = this.c.currentTime + en, s = this.c.createBufferSource(), b = this.c.createBiquadFilter();
    s.buffer = this.soplo; s.loop = true; b.type = filtro; b.Q.value = q;
    b.frequency.setValueAtTime(f, t); if (a !== f) b.frequency.exponentialRampToValueAtTime(a, t + dur);
    s.connect(b).connect(this.envolvente(vol, t, dur, ataque)); s.start(t, Math.random() * 0.9); s.stop(t + dur + 0.03);
  }
  private campanita(f: number, vol = 0.2, en = 0, dur = 0.7) {
    this.tono(f, { vol, en, dur }); this.tono(f * 2.76, { vol: vol * 0.22, en, dur: dur * 0.4 }); this.tono(f * 5.4, { vol: vol * 0.08, en, dur: dur * 0.2 });
  }

  // ───────── Luciérnaga: cada color tiene su propia nota ─────────
  brincar(color: number) { const f = hz(color); this.tono(f * 0.7, { a: f * 1.5, dur: 0.14, vol: 0.28, tipo: 'triangle' }); this.campanita(f * 1.5, 0.16, 0.12, 0.5); }
  entrar(color: number) { [0, 2, 4].forEach((g, i) => this.campanita(hz(Math.min(10, color + g)), 0.2, i * 0.09, 0.9)); this.ruido(3000, { a: 9000, dur: 0.5, vol: 0.05, ataque: 0.2 }); }
  /** Zumbido que sube y baja con la altura del dedo y crece con la velocidad. */
  volar(color: number): Continuo {
    const c = this.c, f = hz(color) / 2, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), temblor = c.createOscillator(), hondo = c.createGain();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.01; temblor.frequency.value = 24; hondo.gain.value = f * 0.02; g.gain.value = 0;
    temblor.connect(hondo); hondo.connect(o.frequency); hondo.connect(o2.frequency); o.connect(g); o2.connect(g); g.connect(this.salida);
    for (const x of [o, o2, temblor]) x.start();
    return {
      mover: (altura, velocidad) => {
        const t = c.currentTime, n = f * 2 ** (Math.max(-1, Math.min(1, altura)) * 0.6);
        o.frequency.setTargetAtTime(n, t, 0.05); o2.frequency.setTargetAtTime(n * 2.01, t, 0.05);
        g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(Math.min(0.08, 0.02 + velocidad * 0.045), t, 0.04); g.gain.setTargetAtTime(0, t + 0.12, 0.12); // si el dedo se detiene, se calla
      },
      soltar: () => { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.05); for (const x of [o, o2, temblor]) x.stop(t + 0.4); },
    };
  }

  // ───────── El puente ─────────
  /** Cuanto más hundido el clavo (0..1), más agudo suena. Ningún golpe es igual a otro. */
  martillo(hundido = 0.5, vol = 1) {
    const k = azar(0.96, 1.04) * (1 + hundido * 0.55);
    this.ruido(1900 * k, { dur: 0.035, vol: 0.55 * vol, q: 0.8 });
    this.tono(330 * k, { a: 210 * k, dur: 0.09, vol: 0.5 * vol, tipo: 'triangle' });
    this.tono(2350 * k, { dur: 0.16, vol: 0.09 * vol }); this.tono(3710 * k, { dur: 0.09, vol: 0.05 * vol });
  }
  /** La tabla terminada sale volando. */
  tabla(vol = 1) { this.ruido(500, { a: 3800, dur: 0.42, vol: 0.22 * vol, q: 1.4, ataque: 0.12 }); [2, 4, 5].forEach((g, i) => this.campanita(hz(g), 0.15 * vol, 0.06 + i * 0.06, 0.45)); }
  /** Pisada en madera; a veces la tabla cruje. */
  paso(izquierdo: boolean, vol = 1) {
    const k = (izquierdo ? 1 : 1.16) * azar(0.96, 1.04);
    this.tono(260 * k, { a: 130 * k, dur: 0.11, vol: 0.55 * vol, tipo: 'triangle' }); this.ruido(750 * k, { dur: 0.06, vol: 0.4 * vol, q: 1.2 });
    if (Math.random() < 0.22) this.tono(azar(420, 520), { a: azar(560, 680), dur: 0.16, vol: 0.05 * vol, tipo: 'sawtooth', en: 0.05, ataque: 0.05 });
  }
  /** Entre todos lo lograron. */
  /** Avioncito de papel que sale volando. */
  avion(vol = 1) { this.ruido(900, { a: 5200, dur: 0.45, vol: 0.2 * vol, q: 1.1, ataque: 0.05 }); this.campanita(hz(6), 0.1 * vol, 0.22, 0.6); }
  /** Algo sale volando por el aire. */
  lanzar(vol = 1) { this.ruido(500, { a: 1900, dur: 0.28, vol: 0.3 * vol, q: 1.2, ataque: 0.06 }); }
  /** Soplo del quemador; se repite cada cuarto de segundo mientras dura el dedo. */
  llama(calor: number) { this.ruido(240 + calor * 260, { a: 420 + calor * 500, dur: 0.42, vol: 0.12 + calor * 0.16, q: 0.6, ataque: 0.12 }); }
  /** Silbato de los juegos. */
  silbato(largo = false, vol = 1) { for (let i = 0; i < (largo ? 12 : 5); i++) { this.tono(2350, { a: 2480, dur: 0.05, vol: 0.13 * vol, tipo: 'square', en: i * 0.045 }); this.ruido(2600, { dur: 0.05, vol: 0.12 * vol, q: 6, en: i * 0.045 }); } }
  /** Un error: atrapar la estrella roja o adelantarse. */
  mal() { this.tono(190, { a: 95, dur: 0.24, vol: 0.4, tipo: 'sawtooth' }); }
  logro() { [0, 2, 3, 5].forEach((g, i) => this.campanita(hz(g), 0.22, i * 0.1, 0.8)); [0, 2, 3].forEach((g) => this.campanita(hz(g + 5), 0.13, 0.46, 1.4)); }

  // ───────── Cancha, pool, gimnasio ─────────
  raqueta(vol = 1) { const k = azar(0.92, 1.1); this.tono(420 * k, { a: 170 * k, dur: 0.1, vol: 0.55 * vol, tipo: 'triangle' }); this.ruido(1500 * k, { dur: 0.05, vol: 0.5 * vol, q: 0.9 }); this.campanita(hz(Math.floor(azar(3, 7))), 0.06 * vol, 0.03, 0.3); }
  bola(vol = 1) { const k = azar(0.9, 1.15); this.tono(1900 * k, { a: 1500 * k, dur: 0.05, vol: 0.35 * vol }); this.ruido(3200 * k, { dur: 0.025, vol: 0.3 * vol }); }
  pesa(vol = 1) { const k = azar(0.95, 1.05); this.tono(150 * k, { a: 90 * k, dur: 0.14, vol: 0.6 * vol, tipo: 'triangle' }); this.tono(1240 * k, { dur: 0.22, vol: 0.09 * vol }); this.tono(1870 * k, { dur: 0.16, vol: 0.06 * vol }); }
  trueno(vol = 1) { this.ruido(420, { a: 60, dur: 2.4, vol: 0.9 * vol, q: 0.4, ataque: 0.03, filtro: 'lowpass' }); this.ruido(180, { a: 50, dur: 3, vol: 0.7 * vol, q: 0.5, en: 0.25, ataque: 0.2, filtro: 'lowpass' }); }
  deseo(color: number) { const f = hz(color); this.campanita(f, 0.18, 0, 0.6); this.campanita(f * 1.5, 0.1, 0.07, 0.8); }

  // ───────── Reacciones ─────────
  reaccion(r: Reaccion, vol = 1) {
    if (r === 'corazon') { // tu-tum y un beso de campana
      for (const [en, f] of [[0, 190], [0.15, 165]]) { this.tono(f * 1.7, { a: f, dur: 0.13, vol: 0.5 * vol, tipo: 'triangle', en }); }
      this.campanita(hz(Math.floor(azar(2, 6))), 0.15 * vol, 0.24, 0.7);
    } else if (r === 'estrella') { // brillo que sube
      const d = Math.floor(azar(3, 6)); for (let i = 0; i < 5; i++) this.campanita(hz(d + i) * 1.5, 0.11 * vol, i * 0.05, 0.4);
      this.ruido(6000, { a: 11000, dur: 0.35, vol: 0.05 * vol, ataque: 0.05 });
    } else if (r === 'aplauso') { for (let i = 0; i < 7; i++) this.ruido(azar(1100, 2100), { dur: 0.045, vol: 0.34 * vol, q: 0.8, en: i * 0.07 + azar(0, 0.03) });
    } else if (r === 'pelota' || r === 'balon') this.raqueta(vol);
    else if (r === 'bola') { this.bola(vol); }
    else if (r === 'pesa') this.pesa(vol);
    else if (r === 'nota') { const d = Math.floor(azar(0, 5)); [0, 2, 1, 3].forEach((g, i) => this.tono(hz(d + g), { dur: 0.16, vol: 0.2 * vol, tipo: 'triangle', en: i * 0.12 }));
    } else if (r === 'gato') { const f = azar(560, 700); this.tono(f, { a: f * 1.5, dur: 0.16, vol: 0.2 * vol, tipo: 'triangle', ataque: 0.04 }); this.tono(f * 1.5, { a: f * 0.8, dur: 0.34, vol: 0.2 * vol, tipo: 'triangle', en: 0.15, ataque: 0.02 });
    } else if (r === 'tomate') { this.ruido(700, { a: 160, dur: 0.2, vol: 0.6 * vol, q: 0.7 }); this.tono(180, { a: 70, dur: 0.16, vol: 0.5 * vol });
    } else if (r === 'roto') { // late una vez, se quiebra y cae
      this.tono(320, { a: 190, dur: 0.12, vol: 0.45 * vol, tipo: 'triangle' }); this.ruido(3400, { a: 1500, dur: 0.07, vol: 0.4 * vol, q: 0.8, en: 0.2 });
      [4, 2, 0].forEach((g, i) => this.campanita(hz(g), 0.13 * vol, 0.26 + i * 0.13, 0.5));
    } else if (r === 'helado') { [5, 7].forEach((g, i) => this.campanita(hz(g), 0.17 * vol, i * 0.09, 0.4));
    } else { // "ja, ja, ja" de juguete
      const f = azar(480, 640); for (let i = 0; i < 4; i++) { const n = f * (1 - i * 0.07); this.tono(n * 1.35, { a: n * 0.85, dur: 0.1, vol: 0.3 * vol, tipo: 'triangle', en: i * 0.115, ataque: 0.012 }); this.ruido(1500, { dur: 0.05, vol: 0.09 * vol, en: i * 0.115 }); }
    }
  }

  // ───────── Votación ─────────
  votar(opcion: number, vol = 1) { this.ruido(1300, { dur: 0.03, vol: 0.4 * vol }); this.tono(300, { a: 190, dur: 0.07, vol: 0.4 * vol, tipo: 'triangle' }); this.campanita(hz(opcion * 2 + 1), 0.2 * vol, 0.05, 0.5); }
  acierto() { [2, 4, 5, 7].forEach((g, i) => this.campanita(hz(g), 0.2, i * 0.08, 0.7)); }
  /** Un "uy" cariñoso, no un castigo. */
  casi() { this.tono(520, { a: 390, dur: 0.22, vol: 0.24, tipo: 'triangle', ataque: 0.02 }); this.tono(420, { a: 300, dur: 0.34, vol: 0.24, tipo: 'triangle', en: 0.24, ataque: 0.02 }); }

  // ───────── La linterna ─────────
  /** Soplo de aire caliente y notas que se alejan. */
  linterna(vol = 1) { this.ruido(260, { a: 1500, dur: 1.5, vol: 0.3 * vol, q: 0.7, ataque: 0.35 }); [0, 1, 2, 3, 5, 7].forEach((g, i) => this.campanita(hz(g), (0.18 - i * 0.02) * vol, 0.15 + i * 0.19, 0.9)); }

  // ───────── Avisos ─────────
  boton() { this.tono(420, { a: 620, dur: 0.08, vol: 0.3, tipo: 'triangle' }); }
  listo(si: boolean) { this.campanita(hz(si ? 2 : 4), 0.2, 0, 0.35); this.campanita(hz(si ? 4 : 2), 0.2, 0.1, 0.6); }
  /** La Luna terminó de hablar: te toca. */
  despertar() { this.campanita(hz(3), 0.13, 0, 0.6); this.campanita(hz(5), 0.15, 0.13, 0.9); }
}
