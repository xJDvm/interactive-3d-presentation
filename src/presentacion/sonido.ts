/** Voz de la Luna y música de fondo. Todo suena desde la computadora que presenta. */

import { Efectos } from '../compartido/efectos';

type Manifiesto = Record<string, { archivo: string; texto: string }>;

export class Sonido {
  private ctx?: AudioContext;
  private analizador?: AnalyserNode;
  private datos = new Float32Array(1024);
  private busVoz?: GainNode;
  private busMusica?: GainNode;
  private manifiesto: Manifiesto = {};
  private archivos = new Map<string, ArrayBuffer>();
  private buffers = new Map<string, AudioBuffer>();
  private fuente?: AudioBufferSourceNode;
  private turno = 0;
  private sinteticaDesde = 0;
  private sig = 0;
  private compas = 0;
  private efectos?: Efectos;
  private ultimo = new Map<string, number>();
  hablando = false;
  musica = true;
  get activo() { return !!this.ctx; }

  async cargar() {
    try { this.manifiesto = await (await fetch('/voces/manifiesto.json')).json(); } catch { return; }
    await Promise.all(Object.entries(this.manifiesto).map(async ([id, v]) => {
      try { const r = await fetch('/voces/' + v.archivo); if (r.ok) this.archivos.set(id, await r.arrayBuffer()); } catch { /* se usará la voz del navegador */ }
    }));
  }

  /** El navegador exige una tecla o clic antes de dejar sonar algo. */
  activar() {
    if (this.ctx) { if (this.ctx.state !== 'running') void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext());
    this.busVoz = c.createGain();
    this.analizador = c.createAnalyser(); this.analizador.fftSize = 1024;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
    this.busVoz.gain.value = 1.35;
    this.busVoz.connect(this.analizador).connect(comp).connect(c.destination);
    this.busMusica = c.createGain(); this.busMusica.gain.value = 0;
    this.busMusica.connect(c.destination);
    for (const [id, a] of this.archivos) c.decodeAudioData(a.slice(0)).then((b) => this.buffers.set(id, b)).catch(() => {});
    this.efectos = new Efectos(c, c.destination, 0.5);
    this.sig = c.currentTime + 0.3;
    setInterval(() => this.tocar(), 200);
  }

  async hablar(id: string, texto: string, alTerminar: () => void) {
    this.callar();
    if (!this.ctx) return;
    const turno = ++this.turno;
    this.hablando = true;
    const fin = () => { if (turno === this.turno) { this.hablando = false; alTerminar(); } };
    const guardada = this.manifiesto[id];
    // Si el guion cambió y no se regeneró el audio, no decimos algo distinto a lo escrito
    if (guardada?.texto === texto && this.archivos.has(id)) {
      const b = this.buffers.get(id) ?? await this.ctx.decodeAudioData(this.archivos.get(id)!.slice(0)).catch(() => null);
      if (turno !== this.turno) return;
      if (b) {
        const f = (this.fuente = this.ctx.createBufferSource());
        f.buffer = b; f.connect(this.busVoz!); f.onended = fin; f.start(this.ctx.currentTime + 0.12);
        return;
      }
    }
    const duracion = 900 + texto.length * 68;
    const voz = 'speechSynthesis' in window ? speechSynthesis.getVoices().filter((v) => v.lang.startsWith('es')).sort((a, b) => nota(b) - nota(a))[0] : undefined;
    this.sinteticaDesde = performance.now();
    if (!voz) { setTimeout(fin, duracion); return; }
    const u = new SpeechSynthesisUtterance(texto);
    u.voice = voz; u.lang = voz.lang; u.rate = 0.98; u.pitch = 1.12;
    u.onend = fin; u.onerror = fin;
    speechSynthesis.speak(u);
  }

  /** Segundos que dura una frase: la del audio si ya está listo, o la estimada por el texto. */
  duracion(id: string, texto: string) {
    const b = this.manifiesto[id]?.texto === texto ? this.buffers.get(id) : undefined;
    return b?.duration ?? 0.9 + texto.length * 0.068;
  }

  callar() {
    this.turno++; this.hablando = false; this.sinteticaDesde = 0;
    if (this.fuente) { this.fuente.onended = null; try { this.fuente.stop(); } catch { /* no había empezado */ } this.fuente = undefined; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  /** Volumen actual de la voz (0..1): mueve la boca. */
  nivel(): number {
    if (!this.hablando) return 0;
    if (this.fuente && this.analizador) {
      this.analizador.getFloatTimeDomainData(this.datos);
      let s = 0; for (const v of this.datos) s += v * v;
      return Math.min(1, Math.max(0, Math.sqrt(s / this.datos.length) * 4.6 - 0.05));
    }
    if (!this.sinteticaDesde) return 0;
    const t = (performance.now() - this.sinteticaDesde) / 1000;
    return Math.max(0, 0.45 + 0.4 * Math.sin(t * 17) * Math.sin(t * 5.3) + 0.15 * Math.sin(t * 29));
  }

  /**
   * Efecto de lo que hacen los invitados. Suena más bajo que en su teléfono, casi nada si la Luna
   * habla, y nunca más seguido que `cada` ms: con doce personas martillando sería un ruido.
   */
  efecto(clave: string, cada: number, fn: (e: Efectos) => void) {
    const t = performance.now();
    if (!this.efectos || this.ctx!.state !== 'running' || t - (this.ultimo.get(clave) ?? -1e9) < cada) return;
    this.ultimo.set(clave, t); this.efectos.atenuar(this.hablando ? 0.3 : 1); fn(this.efectos);
  }

  /** Campanita corta: alguien entró, se puso una tabla… */
  campana(grado = 0, vol = 0.12) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.nota(523.25 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][grado % 11] / 12), this.ctx.currentTime, 0.9, vol, this.ctx.destination);
  }

  private nota(f: number, t: number, dur: number, vol: number, a: AudioNode) {
    const c = this.ctx!;
    for (const [m, v] of [[1, 1], [3.01, 0.18], [5.4, 0.05]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = f * m; o.type = 'sine';
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.5);
      o.connect(g).connect(a); o.start(t); o.stop(t + dur + 0.05);
    }
  }

  /** Arpegio de celebración. */
  fanfarria() { [0, 2, 4, 5, 7, 10].forEach((g, i) => setTimeout(() => this.campana(g, 0.17), i * 95)); }

  /** Cajita de música generada al vuelo, así no hay canciones con derechos. */
  private tocar() {
    const c = this.ctx!, bus = this.busMusica!;
    bus.gain.setTargetAtTime(this.musica ? (this.hablando ? 0.16 : 0.42) : 0, c.currentTime, 0.5);
    if (c.state !== 'running') return;
    if (this.sig < c.currentTime) this.sig = c.currentTime + 0.1;
    const ACORDES = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], DIBUJO = [0, 2, 1, 3, 2, 1], paso = 0.36;
    while (this.sig < c.currentTime + 0.7) {
      const i = this.compas % 6, ac = ACORDES[Math.floor(this.compas / 12) % 4];
      const hz = (s: number) => 261.63 * 2 ** (s / 12);
      if (i !== 4 || this.compas % 12 < 6) this.nota(hz(ac[DIBUJO[i]] + 12), this.sig, 1.6, 0.1, bus);
      if (i === 0) { this.nota(hz(ac[0] - 12), this.sig, 2.4, 0.16, bus); if (this.compas % 24 === 12) this.nota(hz(ac[2] + 24), this.sig, 2.2, 0.06, bus); }
      this.sig += paso; this.compas++;
    }
  }
}

function nota(v: SpeechSynthesisVoice) {
  let n = 0;
  if (/es[-_](VE|CO|MX|US|419)/i.test(v.lang)) n += 3;
  if (/premium|enhanced|mejorada|natural|neural/i.test(v.name)) n += 4;
  if (/paulina|paola|ang[eé]lica|soledad|m[oó]nica|female|mujer/i.test(v.name)) n += 2;
  return n;
}
