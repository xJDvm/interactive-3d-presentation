/** The Moon's voice and background music. Everything plays from the presenting computer. */

import { Effects } from '../shared/effects';
import { Soundtrack, type Sting, type Theme } from './soundtrack';
import { download } from '../shared/assets';
import { pronounce } from '../content/story';

/** `words`: the second at which each word starts, if it was measured. */
type Manifest = Record<string, { file: string; text: string; words?: number[] }>;

export class Sound {
  private ctx?: AudioContext;
  private analyser?: AnalyserNode;
  private data = new Float32Array(1024);
  private voiceBus?: GainNode;
  private manifest: Manifest = {};
  private files = new Map<string, ArrayBuffer>();
  private buffers = new Map<string, AudioBuffer>();
  private source?: AudioBufferSourceNode;
  private turn = 0;
  private syntheticSince = 0;
  private soundtrack?: Soundtrack;
  private currentTheme: Theme = 'lullaby';
  private effects?: Effects;
  private last = new Map<string, number>();
  private voiceStart = 0;
  talking = false;
  /** Cuts the music dead, for the interruptions. */
  silence = false;
  music = true;
  get active() { return !!this.ctx; }

  /** One task per voice: downloads it and leaves it decoded, ready to play instantly. */
  async voices(): Promise<(() => Promise<void>)[]> {
    const b = await download('/voices/manifest.json');
    try { this.manifest = b ? JSON.parse(await b.text()) : {}; } catch { this.manifest = {}; }
    // Before the first key nothing can play, but it can be decoded, at the same rate the computer will use
    const c = new AudioContext(), decoder = new OfflineAudioContext(1, 1, c.sampleRate); void c.close();
    return Object.entries(this.manifest).map(([id, v]) => async () => {
      const a = await (await download('/voices/' + v.file))?.arrayBuffer(); if (!a) return;
      this.files.set(id, a);
      await decoder.decodeAudioData(a.slice(0)).then((x) => { this.buffers.set(id, x); }, () => { /* the browser's voice will be used */ });
    });
  }

  /** The browser requires a key or a click before anything can play. */
  activate() {
    if (this.ctx) { if (this.ctx.state !== 'running') void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext());
    this.voiceBus = c.createGain();
    this.analyser = c.createAnalyser(); this.analyser.fftSize = 1024;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
    this.voiceBus.gain.value = 1.35;
    this.voiceBus.connect(this.analyser).connect(comp).connect(c.destination);
    this.soundtrack = new Soundtrack(c); this.soundtrack.music.gain.value = 0; this.soundtrack.put(this.currentTheme);
    this.effects = new Effects(c, c.destination, 0.5);
    setInterval(() => this.tap(), 200);
  }

  /** `mute`: without recorded audio it does not use the browser's voice, it only waits as long as reading would take. */
  async talk(id: string, text: string, onDone: () => void, mute = false) {
    this.hush();
    if (!this.ctx) return;
    const turn = ++this.turn;
    this.talking = true;
    const end = () => { if (turn === this.turn) { this.talking = false; onDone(); } };
    const saved = this.manifest[id];
    // If the script changed and the audio was not regenerated, never say something different from what is written
    if (saved?.text === text && this.files.has(id)) {
      const b = this.buffers.get(id) ?? await this.ctx.decodeAudioData(this.files.get(id)!.slice(0)).catch(() => null);
      if (turn !== this.turn) return;
      if (b) {
        const f = (this.source = this.ctx.createBufferSource());
        f.buffer = b; f.connect(this.voiceBus!); f.onended = end; this.voiceStart = this.ctx.currentTime + 0.12; f.start(this.voiceStart);
        return;
      }
    }
    const durationOf = 900 + text.length * 68;
    const voice = 'speechSynthesis' in window ? speechSynthesis.getVoices().filter((v) => v.lang.startsWith('es')).sort((a, b) => score(b) - score(a))[0] : undefined;
    this.syntheticSince = performance.now();
    if (!voice || mute) { setTimeout(end, durationOf); return; }
    const u = new SpeechSynthesisUtterance(pronounce(text));
    u.voice = voice; u.lang = voice.lang; u.rate = 0.98; u.pitch = 1.12;
    u.onend = end; u.onerror = end;
    speechSynthesis.speak(u);
  }

  /** Seconds a line lasts: the audio's if it is ready, or an estimate from the text. */
  durationOf(id: string, text: string) {
    const b = this.manifest[id]?.text === text ? this.buffers.get(id) : undefined;
    return b?.duration ?? 0.9 + text.length * 0.068;
  }

  /** Seconds the line has been playing; -1 if nobody is speaking. */
  second() {
    if (!this.talking) return -1;
    return this.source ? this.ctx!.currentTime - this.voiceStart : this.syntheticSince ? (performance.now() - this.syntheticSince) / 1000 : -1;
  }
  /** When each word starts, measured on the recording. */
  words(id: string, text: string) { const v = this.manifest[id]; return v?.text === text && v.words?.length === text.split(/\s+/).length ? v.words : undefined; }

  hush() {
    this.turn++; this.talking = false; this.syntheticSince = 0;
    if (this.source) { this.source.onended = null; try { this.source.stop(); } catch { /* it had not started */ } this.source = undefined; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  /** Current volume of the voice (0..1): moves the mouth. */
  level(): number {
    if (!this.talking) return 0;
    if (this.source && this.analyser) {
      this.analyser.getFloatTimeDomainData(this.data);
      let s = 0; for (const v of this.data) s += v * v;
      return Math.min(1, Math.max(0, Math.sqrt(s / this.data.length) * 4.6 - 0.05));
    }
    if (!this.syntheticSince) return 0;
    const t = (performance.now() - this.syntheticSince) / 1000;
    return Math.max(0, 0.45 + 0.4 * Math.sin(t * 17) * Math.sin(t * 5.3) + 0.15 * Math.sin(t * 29));
  }

  /**
   * Effect of what the guests do. It plays softer than on their phones, almost nothing while the Moon
   * speaks, and never more often than every `each` ms: twelve people hammering would be a racket.
   */
  effect(key: string, each: number, fn: (e: Effects) => void) {
    const t = performance.now();
    if (!this.effects || this.ctx!.state !== 'running' || t - (this.last.get(key) ?? -1e9) < each) return;
    this.last.set(key, t); this.effects.duck(this.talking ? 0.3 : 1); fn(this.effects);
  }

  /** Short little bell: someone joined, a plank was placed… */
  bell(degree = 0, vol = 0.12) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.note(523.25 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][degree % 11] / 12), this.ctx.currentTime, 0.9, vol, this.ctx.destination);
  }

  private note(f: number, t: number, dur: number, vol: number, a: AudioNode) {
    const c = this.ctx!;
    for (const [m, v] of [[1, 1], [3.01, 0.18], [5.4, 0.05]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = f * m; o.type = 'sine';
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / m ** 0.5);
      o.connect(g).connect(a); o.start(t); o.stop(t + dur + 0.05);
    }
  }

  /** Celebration arpeggio. */
  fanfare() { [0, 2, 4, 5, 7, 10].forEach((g, i) => setTimeout(() => this.bell(g, 0.17), i * 95)); }

  /** Leaves this moment's theme playing. If there is no audio yet, it starts once it is enabled. */
  theme(t: Theme) { this.currentTheme = t; this.soundtrack?.put(t); }
  /** Single hit: impact, drumroll, record scratch… */
  sting(g: Sting) { if (this.ctx?.state === 'running') this.soundtrack!.sting(g); }

  private tap() {
    const c = this.ctx!, b = this.soundtrack!;
    b.music.gain.setTargetAtTime(this.music && !this.silence ? (this.talking ? 0.25 : 0.9) : 0, c.currentTime, this.silence ? 0.05 : this.talking ? 0.2 : 0.6);
    if (c.state === 'running') b.schedule(c.currentTime + 0.7);
  }
}

function score(v: SpeechSynthesisVoice) {
  let n = 0;
  if (/es[-_](VE|CO|MX|US|419)/i.test(v.lang)) n += 3;
  if (/premium|enhanced|mejorada|natural|neural/i.test(v.name)) n += 4;
  if (/paulina|paola|ang[eé]lica|soledad|m[oó]nica|female|mujer/i.test(v.name)) n += 2;
  return n;
}
