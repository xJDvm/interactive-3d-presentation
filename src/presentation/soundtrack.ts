import type { SceneId } from '../content/types';

/**
 * The soundtrack: it composes itself while playing, with no files or copyrighted songs.
 * A single melody (MOTIF) returns in disguise in almost every scene, as in the movies: a music
 * box at the start, padel with drums, jazz at the pool table, sad in the fake ending and grand at the close.
 * `themeFor` says what plays in each moment; the single hits (record scratch, drumroll…) are at the end.
 */
export type Theme = 'lullaby' | 'stroll' | 'love' | 'party' | 'action' | 'slow' | 'sad' | 'doubt' | 'suspense' | 'mystery' | 'jazz' | 'workout' | 'journey' | 'big';
export type Sting = 'whoosh' | 'impact' | 'record' | 'drumroll' | 'revelation' | 'trombone' | 'applause' | 'clapper' | 'riser';

/** `i` is the shot of the scene, the same one the camera uses. `gala`: the costume poll. */
export function themeFor(e: SceneId, i: number, pollTheme?: 'iceCream' | 'message' | 'gala'): Theme {
  switch (e) {
    case 'notice': return 'mystery';
    case 'cover': return 'lullaby';
    case 'worlds': return i < 2 ? 'stroll' : 'love';
    case 'qr': return 'party';
    case 'bridge': return i < 2 ? 'action' : 'love';
    case 'court': return (['action', 'action', 'slow', 'stroll', 'sad', 'party', 'action'] as Theme[])[i] ?? 'action';
    case 'poll': return ([pollTheme === 'message' ? 'suspense' : pollTheme === 'gala' ? 'jazz' : 'stroll', pollTheme === 'gala' ? 'jazz' : 'doubt', 'suspense', 'stroll'] as Theme[])[i % 4];
    case 'messages': case 'memories': return 'love';
    case 'pool': return 'jazz';
    case 'family': return i < 2 ? 'suspense' : 'stroll';
    case 'gym': return 'workout';
    case 'journey': return 'journey';
    case 'thanks': return (['suspense', 'mystery', 'party', 'love', 'journey', 'love'] as Theme[])[i] ?? 'love';
    case 'game': return (['action', 'stroll', 'suspense', 'stroll', 'suspense', 'party'] as Theme[])[i] ?? 'action';
    case 'final': return (['lullaby', 'love', 'big', 'big', 'party', 'mystery'] as Theme[])[i] ?? 'love';
  }
}

/** The hit that opens a moment, right before the Moon speaks. */
export function stingFor(e: SceneId, i: number): Sting | undefined {
  if (e === 'notice' && i > 0) return 'impact';
  if (e === 'cover' && i === 1) return 'record';
  if (e === 'court') return ({ 2: 'riser', 3: 'trombone', 5: 'record' } as Record<number, Sting>)[i];
  if (e === 'poll') return ({ 2: 'drumroll', 3: 'revelation' } as Record<number, Sting>)[i % 4];
  if (e === 'thanks' && i === 0) return 'impact';
  if (e === 'game') return i === 4 ? 'drumroll' : i % 2 ? undefined : 'impact';
  if (e === 'final' && i === 2) return 'riser';
}

const _ = null;
/** Eight bars of eighth notes, in semitones from middle C. */
const MOTIF = [
  4, _, 7, _, 12, _, 11, 7, 9, _, _, _, 4, _, _, _, 5, _, 9, _, 12, _, 14, 12, 11, _, _, _, 7, _, _, _,
  16, _, 14, _, 12, _, 11, 12, 9, _, _, _, 12, _, _, _, 17, _, 16, _, 14, _, 12, 14, 12, _, _, _, _, _, _, _,
];
const CHORDS = [[0, 4, 7], [-3, 0, 4], [-7, 0, 5], [-5, -1, 2], [0, 4, 7], [-3, 0, 4], [-7, -3, 2], [0, 4, 7]];
const MINOR = [[0, 3, 7], [-4, 0, 3], [-7, 0, 5], [-5, -1, 2]];
/** The same melody, sad. */
const minor = (s: number) => s + ({ 4: -1, 9: -1, 11: -1 }[((s % 12) + 12) % 12] ?? 0);
const hz = (s: number) => 261.63 * 2 ** (s / 12);

interface Track { m: AudioNode; p: AudioNode }
interface Score { bpm: number; /** Eighth notes per bar. */ bar: number; play(b: Soundtrack, k: Track, n: number, t: number, c: number): void; swing?: number; /** Evens out the volume between themes. */ vol: number }

const mel = (n: number) => MOTIF[n % 64], chord = (n: number, per = 8) => CHORDS[Math.floor(n / per) % 8];

const THEMES: Record<Theme, Score> = {
  /** Music box and a distant pad. */
  lullaby: { vol: 1.13, bpm: 80, bar: 8, play(b, k, n, t, c) {
    const a = chord(n), s = mel(n);
    if (n % 8 === 0) b.strings(k.m, a, t, c * 8, 0.035);
    if (s !== _) b.box(k.m, s + 12, t, 1.8, 0.13);
    b.box(k.m, a[[0, 1, 2, 1][n % 4]] + 12, t, 1.1, 0.035);
  } },
  /** A calm, humorous stroll: marimba, bass and finger snaps. */
  stroll: { vol: 1.95, bpm: 104, bar: 8, swing: 0.16, play(b, k, n, t, c) {
    const a = chord(n), s = mel(n);
    if (n % 4 === 0) b.bass(k.m, a[n % 8 ? 2 : 0] - 12, t, c * 1.6, 0.2);
    if (n % 4 === 2) for (const x of a) b.pizzicato(k.m, x + 12, t, 0.05);
    if (s !== _ && Math.floor(n / 32) % 2 === 0) b.marimba(k.m, s + 12, t, 0.15);
    if (Math.floor(n / 32) % 2 && n % 8 === 6) b.marimba(k.m, a[2] + 12, t, 0.12);
    if (n % 8 === 4) b.palm(k.p, t, 0.07); b.cymbal(k.p, t, 0.012, 0.03);
  } },
  /** Piano and strings: the couple's theme. */
  love: { vol: 0.75, bpm: 72, bar: 8, play(b, k, n, t, c) {
    const a = chord(n), s = mel(n);
    if (n % 8 === 0) { b.strings(k.m, [a[0] - 12, ...a], t, c * 8, 0.06); b.piano(k.m, a[0] - 12, t, 2.6, 0.13); }
    if (n % 2 && n % 8 !== 7) b.piano(k.m, a[[0, 1, 2, 1][(n >> 1) % 4]], t, 1.4, 0.05);
    if (s !== _) b.piano(k.m, s + 12, t, 2.2, 0.15);
    if (s !== _ && Math.floor(n / 64) % 2) b.violin(k.m, s, t, c * 1.9, 0.05);
  } },
  /** For waiting, celebrating and the credits. */
  party: { vol: 1.5, bpm: 118, bar: 8, play(b, k, n, t, c) {
    const a = chord(n), s = mel(n), v = n % 8;
    if (v % 2 === 0) b.kick(k.p, t, v % 4 ? 0.12 : 0.28); if (v % 4 === 2) b.palm(k.p, t, 0.14); b.cymbal(k.p, t, v % 2 ? 0.04 : 0.018, 0.04);
    if ([0, 3, 6].includes(v)) b.bass(k.m, a[0] - 12, t, c * 1.4, 0.2);
    if ([1, 3, 4, 6].includes(v)) for (const x of a) b.pizzicato(k.m, x + 12, t, 0.055);
    if (s !== _) b.box(k.m, s + 12, t, 0.8, 0.12);
    if (s !== _ && Math.floor(n / 64) % 2) b.metal(k.m, s, t, c * 1.6, 0.06);
  } },
  /** Movie chase: staccato strings and drums. */
  action: { vol: 1.64, bpm: 138, bar: 8, play(b, k, n, t, c) {
    const a = MINOR[Math.floor(n / 8) % 4], v = n % 8, s = MOTIF[Math.floor(n / 2) % 64], layer = Math.floor(n / 32);
    b.arc(k.m, a[0] - 12 + (v % 4 === 3 ? 7 : 0), t, c * 0.55, v % 4 ? 0.07 : 0.12);
    if (v === 0 || v === 3 || v === 6) b.timpani(k.p, a[0] - 24, t, v ? 0.2 : 0.34);
    if (layer > 0) { b.cymbal(k.p, t, 0.03, 0.03); if (v === 4) b.snare(k.p, t, 0.15); }
    if (n % 2 === 0 && s !== _ && layer % 4 > 0) b.metal(k.m, minor(s), t, c * 1.8, 0.075);
    if (n % 32 === 31) b.sweep(k.p, t - c * 3, c * 4, 0.08);
  } },
  /** Slow motion: a heartbeat, an unresolved chord and sparkles. */
  slow: { vol: 0.68, bpm: 54, bar: 4, play(b, k, n, t, c) {
    if (n % 2 === 0) { b.heartbeat(k.p, t, 0.5); b.heartbeat(k.p, t + 0.2, 0.32); }
    if (n % 8 === 0) b.strings(k.m, [-15, -8, -1, 4 + (Math.floor(n / 8) % 3)], t, c * 8.5, 0.075);
    if (n % 4 === 1) b.box(k.m, [16, 23, 19, 28][Math.floor(n / 4) % 4], t, 3, 0.07);
  } },
  /** The fake ending: too sad to be true. */
  sad: { vol: 0.83, bpm: 60, bar: 8, play(b, k, n, t, c) {
    const a = MINOR[Math.floor(n / 8) % 4], s = mel(n);
    if (n % 8 === 0) { b.strings(k.m, [a[0] - 12, ...a], t, c * 8, 0.05); b.piano(k.m, a[0] - 12, t, 3, 0.13); }
    if (n % 8 === 4) b.piano(k.m, a[1], t, 2, 0.06);
    if (s !== _) b.violin(k.m, minor(s) + 12, t, c * (n % 8 === 0 ? 2.2 : 1.8), 0.09);
  } },
  /** Quiz show: pizzicato and a clock that fills up with instruments. */
  doubt: { vol: 2.4, bpm: 112, bar: 8, play(b, k, n, t, c) {
    const v = n % 8, layer = Math.floor(n / 16), r = [0, 0, -4, -5][Math.floor(n / 16) % 4];
    if (v % 2 === 0) b.clock(k.p, t, v % 4 === 0, 0.13);
    const f = [0, _, 3, _, 7, 6, 3, _][v]; if (f !== _) b.pizzicato(k.m, f + r + 12, t, 0.13);
    if (v === 0 || v === 5) b.bass(k.m, r - 12, t, c * 1.3, 0.2);
    if (layer > 1 && v % 2) b.cymbal(k.p, t, 0.03, 0.03);
    if (layer > 2 && n % 16 === 0) b.tremolo(k.m, [r, r + 3, r + 7], t, c * 15, 0.03);
    if (layer > 1 && n % 32 === 30) b.marimba(k.m, 23, t, 0.1);
  } },
  /** Heartbeats, trembling strings and a hum that cannot decide. */
  suspense: { vol: 0.65, bpm: 66, bar: 8, play(b, k, n, t, c) {
    const comp = Math.floor(n / 8), v = n % 8;
    if (v === 0) { b.buzz(k.m, -24, t, c * 8.4, 0.12); b.tremolo(k.m, comp % 2 ? [12, 13, 18] : [12, 15, 18], t, c * 7.6, 0.028 + Math.min(4, comp) * 0.004); }
    if (v % 4 === 0) { b.heartbeat(k.p, t, 0.42); b.heartbeat(k.p, t + 0.24, 0.26); }
    if (comp % 2 && v === 5) b.piano(k.m, [23, 18][(comp >> 1) % 2], t, 3.2, 0.06);
  } },
  /** Detective on tiptoe. */
  mystery: { vol: 2.1, bpm: 88, bar: 8, swing: 0.22, play(b, k, n, t, c) {
    const v = n % 8, r = [0, 0, 5, -5][Math.floor(n / 16) % 4], f = [0, _, 3, _, 6, _, 7, 6][v];
    if (f !== _ && !(n % 16 > 12)) b.pizzicato(k.m, f + r, t, 0.13);
    if (v === 0) b.bass(k.m, r - 12, t, c * 2, 0.2);
    if (v === 2 || v === 6) b.palm(k.p, t, 0.05);
    if (n % 32 === 16) b.violin(k.m, 15, t, c * 6, 0.035);
    if (n % 32 === 30) b.box(k.m, 18, t, 2, 0.06);
  } },
  /** Night club: double bass, brushes and piano. */
  jazz: { vol: 1.46, bpm: 126, bar: 8, swing: 0.32, play(b, k, n, t, c) {
    const v = n % 8, q = Math.floor(n / 8) % 4, A = [[-3, 0, 4, 7], [-10, 0, 5, 9], [-5, -1, 5, 9], [0, 4, 7, 11]][q], walk = [[-15, -12, -8, -9], [-10, -7, -3, -4], [-5, -8, -10, -11], [-12, -8, -5, -13]][q];
    if (v % 2 === 0) b.bass(k.m, walk[v >> 1], t, c * 1.7, 0.26);
    if (v % 4 === 2) b.brush(k.p, t, 0.1); if (v % 2 === 0 || v % 4 === 3) b.cymbal(k.p, t, 0.035, 0.09);
    if (v === 1 || v === 6 && q % 2) for (const x of A.slice(1)) b.piano(k.m, x, t, 0.5, 0.045);
    const s = MOTIF[n % 64]; if (s !== _ && Math.floor(n / 32) % 4 !== 3) b.metal(k.m, s, t, c * 1.3, 0.055, true);
  } },
  /** Gym: electronic bass and kick drum. */
  workout: { vol: 1.5, bpm: 128, bar: 8, play(b, k, n, t, c) {
    const a = MINOR[Math.floor(n / 16) % 4], v = n % 8, s = MOTIF[Math.floor(n / 2) % 64], layer = Math.floor(n / 32);
    if (v % 2 === 0) b.kick(k.p, t, 0.34); else b.cymbal(k.p, t, 0.05, 0.05); if (v % 4 === 2) b.palm(k.p, t, 0.13);
    b.arc(k.m, a[0] - 24 + (v % 2 ? 12 : 0), t, c * 0.6, v % 2 ? 0.13 : 0.07);
    if (v === 0 || v === 3) b.metal(k.m, a[1], t, c, 0.05), b.metal(k.m, a[2], t, c, 0.05);
    if (layer % 2 && n % 2 === 0 && s !== _) b.metal(k.m, minor(s), t, c * 1.7, 0.07);
  } },
  /** A waltz for flying. */
  journey: { vol: 1.29, bpm: 138, bar: 6, play(b, k, n, t, c) {
    const comp = Math.floor(n / 6), a = CHORDS[(comp >> 1) % 8], v = n % 6, s = MOTIF[(comp * 4 + [0, _, 1, _, 2, 3][v]!) % 64];
    if (v === 0) { b.bass(k.m, a[0] - 12, t, c * 3, 0.17); b.strings(k.m, a, t, c * 6.3, 0.045); }
    if (v === 2 || v === 4) for (const x of a) b.pizzicato(k.m, x + 12, t, 0.04);
    if ((v !== 1 && v !== 3) && s !== _) { b.box(k.m, s + 12, t, 1.4, 0.1); if (comp >= 16) b.violin(k.m, s + 12, t, c * 2, 0.045); }
  } },
  /** The whole orchestra, growing bar by bar. */
  big: { vol: 0.78, bpm: 76, bar: 8, play(b, k, n, t, c) {
    const a = chord(n), s = mel(n), x = Math.min(1, 0.45 + n / 90), v = n % 8;
    if (v === 0) { b.strings(k.m, [a[0] - 12, ...a, a[1] + 12], t, c * 8.2, 0.07 * x); b.timpani(k.p, a[0] - 24, t, 0.34 * x); b.piano(k.m, a[0] - 12, t, 2.6, 0.12); }
    b.box(k.m, a[n % 3] + 24, t, 0.9, 0.022 * x);
    if (s !== _) { b.violin(k.m, s + 12, t, c * 2, 0.08 * x); b.piano(k.m, s + 12, t, 2, 0.1); if (n >= 64) b.metal(k.m, s, t, c * 2, 0.07); }
    if (n % 32 === 28) b.sweep(k.p, t, c * 4, 0.09 * x); if (n % 32 === 0 && n) b.crash(k.p, t, 0.12);
  } },
};

export class Soundtrack {
  readonly music: GainNode;
  readonly stings: GainNode;
  private mix: GainNode;
  private echo: ConvolverNode;
  private breath: AudioBuffer;
  private wave: PeriodicWave;
  private current?: { theme: Theme; track: GainNode; dry: GainNode; n: number; upcoming: number };

  constructor(private c: BaseAudioContext, destination: AudioNode = c.destination) {
    this.music = c.createGain(); this.stings = c.createGain(); this.stings.gain.value = 0.55;
    // The compressor goes before the volume: this way, lowering the music for the Moon to speak really lowers it
    const [cm, cg] = [0, 1].map(() => { const x = c.createDynamicsCompressor(); x.threshold.value = -16; x.ratio.value = 4; x.attack.value = 0.006; x.release.value = 0.2; return x; });
    this.mix = c.createGain(); this.mix.connect(cm).connect(this.music).connect(destination); this.stings.connect(cg).connect(destination);
    this.breath = this.whiteNoise(2, 1);
    // Movie theater: two seconds of fading echo
    const echo = this.whiteNoise(2.2, 2); for (let ch = 0; ch < 2; ch++) { const d = echo.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= (1 - i / d.length) ** 3.2; }
    this.echo = c.createConvolver(); this.echo.buffer = echo;
    const h = c.createGain(); h.gain.value = 0.5; this.echo.connect(h).connect(this.mix);
    this.wave = c.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.42, 0.24, 0.1, 0.06, 0.03]));
  }
  private whiteNoise(s: number, channels: number) {
    const b = this.c.createBuffer(channels, this.c.sampleRate * s, this.c.sampleRate);
    for (let ch = 0; ch < channels; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    return b;
  }

  /** Changes theme: the previous one fades out and the new one starts from its first bar. */
  put(theme: Theme, t = this.c.currentTime, wait = 0.35) {
    if (this.current?.theme === theme) return;
    this.remove(t);
    const track = this.c.createGain(), dry = this.c.createGain();
    for (const g of [track, dry]) { g.gain.value = THEMES[theme].vol; g.connect(this.mix); }
    track.connect(this.echo);
    this.current = { theme, track, dry, n: 0, upcoming: t + wait };
  }
  private remove(t: number) {
    const a = this.current; if (!a) return; this.current = undefined;
    for (const g of [a.track, a.dry]) { g.gain.setValueAtTime(THEMES[a.theme].vol, t); g.gain.linearRampToValueAtTime(0, t + 0.7); }
    if ('close' in this.c) setTimeout(() => { a.track.disconnect(); a.dry.disconnect(); }, 1500);
  }
  /** Writes the missing notes up to that second. */
  schedule(until: number, now = this.c.currentTime) {
    const a = this.current; if (!a) return;
    if (a.upcoming < now) a.upcoming = now + 0.05; // the tab was asleep
    const p = THEMES[a.theme], c = 30 / p.bpm;
    while (a.upcoming < until) { p.play(this, { m: a.track, p: a.dry }, a.n, a.upcoming + (a.n % 2 ? (p.swing ?? 0) * c : 0), c); a.n++; a.upcoming += c; }
  }

  // ───────── Instruments: destination, semitone, when, duration, volume ─────────
  private env(a: AudioNode, t: number, dur: number, vol: number, attack = 0.005, sustain = false) {
    const g = this.c.createGain(); g.connect(a);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack);
    if (sustain) { g.gain.setValueAtTime(vol, t + Math.max(attack, dur * 0.75)); g.gain.linearRampToValueAtTime(0.0001, t + dur * 1.15); }
    else g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.02));
    return g;
  }
  private osc(a: AudioNode, f: number, t: number, dur: number, kind: OscillatorType | PeriodicWave = 'sine', until = f, detuned = 0) {
    const o = this.c.createOscillator(); if (typeof kind === 'string') o.type = kind as OscillatorType; else o.setPeriodicWave(kind as PeriodicWave);
    o.frequency.setValueAtTime(f, t); if (until !== f) o.frequency.exponentialRampToValueAtTime(until, t + dur); o.detune.value = detuned;
    o.connect(a); o.start(t); o.stop(t + dur * 1.15 + 0.05); return o;
  }
  private filter(a: AudioNode, kind: BiquadFilterType, f: number, q = 0.7) { const b = this.c.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; b.connect(a); return b; }
  private noise(a: AudioNode, t: number, dur: number, vol: number, kind: BiquadFilterType, f: number, q = 0.8, attack = 0.002, until = f) {
    const s = this.c.createBufferSource(), b = this.filter(this.env(a, t, dur, vol, attack), kind, f, q);
    if (until !== f) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(until, t + dur); }
    s.buffer = this.breath; s.loop = true; s.connect(b); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  box(a: AudioNode, s: number, t: number, dur: number, vol: number) { const f = hz(s); this.osc(this.env(a, t, dur, vol), f, t, dur); this.osc(this.env(a, t, dur * 0.4, vol * 0.2), f * 3.01, t, dur * 0.4); this.osc(this.env(a, t, dur * 0.15, vol * 0.08), f * 5.4, t, dur * 0.15); }
  marimba(a: AudioNode, s: number, t: number, vol: number) { const f = hz(s); this.osc(this.env(a, t, 0.4, vol), f, t, 0.4); this.osc(this.env(a, t, 0.09, vol * 0.4), f * 3.95, t, 0.09); }
  piano(a: AudioNode, s: number, t: number, dur: number, vol: number) { const f = hz(s), g = this.env(this.filter(a, 'lowpass', Math.min(5200, f * 6)), t, dur, vol, 0.006); this.osc(g, f, t, dur, this.wave, f, -3); this.osc(g, f, t, dur, this.wave, f, 3); }
  pizzicato(a: AudioNode, s: number, t: number, vol: number) { const f = hz(s); this.osc(this.env(this.filter(a, 'lowpass', f * 4), t, 0.22, vol, 0.003), f, t, 0.22, 'triangle'); this.osc(this.env(a, t, 0.05, vol * 0.3, 0.002), f * 2, t, 0.05); }
  bass(a: AudioNode, s: number, t: number, dur: number, vol: number) { const f = hz(s); this.osc(this.env(a, t, dur, vol, 0.008), f, t, dur, 'triangle'); this.osc(this.env(a, t, dur * 0.5, vol * 0.35, 0.005), f * 2, t, dur * 0.5); }
  strings(a: AudioNode, notes: number[], t: number, dur: number, vol: number) {
    const g = this.env(this.filter(a, 'lowpass', 1500), t, dur, vol, Math.min(0.9, dur * 0.3), true);
    for (const s of notes) for (const d of [-7, 6]) this.osc(g, hz(s), t, dur, 'sawtooth', undefined, d);
  }
  violin(a: AudioNode, s: number, t: number, dur: number, vol: number) {
    const f = hz(s), g = this.env(this.filter(a, 'lowpass', 2600), t, dur, vol, 0.09, true), v = this.c.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(f * 0.009, t + 0.35);
    this.osc(v, 5.6, t, dur); for (const d of [-4, 4]) v.connect(this.osc(g, f, t, dur, 'sawtooth', undefined, d).frequency);
  }
  arc(a: AudioNode, s: number, t: number, dur: number, vol: number) { const g = this.env(this.filter(a, 'lowpass', 1100, 1.5), t, dur, vol, 0.008); this.osc(g, hz(s), t, dur, 'sawtooth', undefined, -6); this.osc(g, hz(s), t, dur, 'sawtooth', undefined, 6); }
  metal(a: AudioNode, s: number, t: number, dur: number, vol: number, muted = false) {
    const b = this.filter(this.env(a, t, dur, vol, 0.025, true), 'lowpass', 500, 1); b.frequency.setValueAtTime(500, t); b.frequency.linearRampToValueAtTime(muted ? 1300 : 2300, t + 0.07); b.frequency.linearRampToValueAtTime(900, t + dur);
    this.osc(b, hz(s), t, dur, 'sawtooth', undefined, -5); this.osc(b, hz(s), t, dur, 'sawtooth', undefined, 5);
  }
  tremolo(a: AudioNode, notes: number[], t: number, dur: number, vol: number) {
    const v = this.c.createGain(); v.gain.value = 0.6; v.connect(this.env(this.filter(a, 'lowpass', 2400), t, dur, vol, dur * 0.45, true));
    const m = this.c.createGain(); m.gain.value = 0.4; m.connect(v.gain); this.osc(m, 11, t, dur); for (const s of notes) this.osc(v, hz(s), t, dur, 'sawtooth', undefined, Math.random() * 10 - 5);
  }
  buzz(a: AudioNode, s: number, t: number, dur: number, vol: number) { const g = this.env(this.filter(a, 'lowpass', 340, 2), t, dur, vol, dur * 0.25, true); for (const d of [-9, 0, 8]) this.osc(g, hz(s + 12), t, dur, 'sawtooth', undefined, d); this.osc(g, hz(s), t, dur); }
  heartbeat(a: AudioNode, t: number, vol: number) { this.osc(this.env(a, t, 0.2, vol, 0.012), 118, t, 0.2, 'sine', 48); this.osc(this.env(a, t, 0.09, vol * 0.25), 210, t, 0.09, 'triangle', 90); }
  kick(a: AudioNode, t: number, vol: number) { this.osc(this.env(a, t, 0.2, vol, 0.002), 150, t, 0.2, 'sine', 46); }
  timpani(a: AudioNode, s: number, t: number, vol: number) { const f = hz(s); this.osc(this.env(a, t, 0.6, vol, 0.004), f * 1.15, t, 0.6, 'sine', f); this.osc(this.env(a, t, 0.25, vol * 0.35), f * 1.5, t, 0.25); this.noise(a, t, 0.05, vol * 0.3, 'lowpass', 900); }
  snare(a: AudioNode, t: number, vol: number) { this.noise(a, t, 0.14, vol, 'highpass', 1400); this.osc(this.env(a, t, 0.09, vol * 0.7), 230, t, 0.09, 'triangle', 160); }
  cymbal(a: AudioNode, t: number, vol: number, dur: number) { this.noise(a, t, dur, vol, 'highpass', 7500); }
  brush(a: AudioNode, t: number, vol: number) { this.noise(a, t, 0.17, vol, 'bandpass', 3200, 0.5, 0.03); }
  palm(a: AudioNode, t: number, vol: number) { for (const d of [0, 0.011, 0.023]) this.noise(a, t + d, d ? 0.09 : 0.02, vol, 'bandpass', 1500, 1.1); }
  clock(a: AudioNode, t: number, tick: boolean, vol: number) { this.noise(a, t, 0.025, vol, 'bandpass', tick ? 3400 : 2500, 5); this.osc(this.env(a, t, 0.04, vol * 0.5), tick ? 1850 : 1400, t, 0.04); }
  sweep(a: AudioNode, t: number, dur: number, vol: number) { this.noise(a, Math.max(0, t), dur, vol, 'highpass', 2500, 0.7, dur * 0.92, 7000); }
  crash(a: AudioNode, t: number, vol: number) { this.noise(a, t, 1.8, vol, 'highpass', 4200, 0.5); }

  // ───────── Single hits ─────────
  sting(which: Sting, t = this.c.currentTime + 0.02) {
    const g = this.stings;
    switch (which) {
      case 'whoosh': this.noise(g, t, 1.1, 0.9, 'bandpass', 300, 1.2, 0.45, 1500); break;
      case 'impact': this.osc(this.env(g, t, 1.5, 0.75, 0.004), 92, t, 1.5, 'sine', 30); this.osc(this.env(g, t, 0.3, 0.35), 180, t, 0.3, 'triangle', 60); this.noise(g, t, 0.5, 0.22, 'lowpass', 700, 0.7, 0.002, 120); break;
      case 'record': // the needle slips away and comes back
        for (const [d, a, b, l] of [[0, 700, 3600, 0.13], [0.15, 3300, 500, 0.2], [0.37, 900, 2600, 0.09]]) { this.noise(g, t + d, l, 2, 'bandpass', a, 3, 0.02, b); this.osc(this.env(g, t + d, l, 0.3, 0.01), a / 3, t + d, l, 'sawtooth', b / 3); } break;
      case 'drumroll': for (let i = 0; i < 46; i++) { const u = i / 46; this.snare(g, t + u * 1.5 + Math.random() * 0.006, 0.09 + u * u * 0.32); } this.crash(g, t + 1.53, 0.22); break;
      case 'revelation': this.crash(g, t, 0.18); this.timpani(g, -24, t, 0.5); [0, 4, 7, 12, 16].forEach((s, i) => { this.metal(g, s, t, 0.9, 0.075); this.box(g, s + 24, t + 0.05 + i * 0.05, 1.2, 0.07); }); break;
      case 'trombone': [[0, 5], [0.32, 4], [0.64, 3], [0.96, 2]].forEach(([d, s], i) => { const l = i === 3 ? 1 : 0.27, b = this.filter(this.env(g, t + d, l, 0.24, 0.03, true), 'lowpass', 1100, 2), v = this.c.createGain(); v.gain.value = i === 3 ? 7 : 0; this.osc(v, 6, t + d, l); v.connect(this.osc(b, hz(s - 5), t + d, l, 'sawtooth', hz(s - (i === 3 ? 6 : 5.2))).frequency); }); break;
      case 'applause': for (let i = 0; i < 230; i++) { const u = Math.random(), x = Math.min(1, u * 6) * (1 - u) ** 0.8; this.noise(g, t + u * 3.6, 0.03 + Math.random() * 0.03, 0.15 + x * 0.9, 'bandpass', 900 + Math.random() * 1500, 1.6); } break;
      case 'clapper': this.noise(g, t, 0.05, 1.8, 'bandpass', 1900, 0.8); this.osc(this.env(g, t, 0.07, 0.5), 760, t, 0.07, 'square', 420); break;
      case 'riser': this.sweep(g, t, 1.7, 0.14); this.osc(this.env(this.filter(g, 'lowpass', 1400), t, 1.75, 0.13, 1.6), 110, t, 1.7, 'sawtooth', 440); this.osc(this.env(g, t + 1.72, 1.2, 0.6, 0.004), 85, t + 1.72, 1.2, 'sine', 32); break;
    }
  }
}
