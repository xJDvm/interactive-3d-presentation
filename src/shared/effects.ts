import type { Reaction } from './protocol';

/**
 * All the interaction effects, generated on the fly: no files and no copyrights.
 * Used by the phones and the computer. Every note comes from the same scale as the music
 * box, so many phones playing at once never sound out of tune.
 */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const hz = (degree: number, base = 523.25) => base * 2 ** (SCALE[Math.max(0, Math.min(SCALE.length - 1, Math.round(degree)))] / 12);
const randomizer = (a: number, b: number) => a + Math.random() * (b - a);

interface Tone { a?: number; dur?: number; vol?: number; kind?: OscillatorType; at?: number; attack?: number }
interface Noise { a?: number; dur?: number; vol?: number; q?: number; at?: number; attack?: number; filter?: BiquadFilterType }

/** Sound that lasts as long as the gesture. */
export interface Continuous { move(altitude: number, speed: number): void; release(): void }

export class Effects {
  readonly output: GainNode;
  private breath: AudioBuffer;

  constructor(private c: BaseAudioContext, destination: AudioNode = c.destination, private volume = 1) {
    this.output = c.createGain(); this.output.gain.value = volume;
    // With many taps in a row, the compressor prevents clipping
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.002; comp.release.value = 0.12;
    this.output.connect(comp).connect(destination);
    this.breath = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.breath.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  /** 1 = normal. Lowered while the Moon speaks. */
  duck(x: number) { this.output.gain.setTargetAtTime(this.volume * x, this.c.currentTime, 0.08); }

  // ───────── Building blocks ─────────
  private envelope(vol: number, t: number, dur: number, attack: number) {
    const g = this.c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, attack + 0.01));
    g.connect(this.output); return g;
  }
  private tone(f: number, { a = f, dur = 0.2, vol = 0.3, kind = 'sine', at = 0, attack = 0.004 }: Tone = {}) {
    const t = this.c.currentTime + at, o = this.c.createOscillator();
    o.type = kind; o.frequency.setValueAtTime(f, t); if (a !== f) o.frequency.exponentialRampToValueAtTime(a, t + dur);
    o.connect(this.envelope(vol, t, dur, attack)); o.start(t); o.stop(t + dur + 0.03);
  }
  private noise(f: number, { a = f, dur = 0.1, vol = 0.3, q = 1, at = 0, attack = 0.002, filter = 'bandpass' }: Noise = {}) {
    const t = this.c.currentTime + at, s = this.c.createBufferSource(), b = this.c.createBiquadFilter();
    s.buffer = this.breath; s.loop = true; b.type = filter; b.Q.value = q;
    b.frequency.setValueAtTime(f, t); if (a !== f) b.frequency.exponentialRampToValueAtTime(a, t + dur);
    s.connect(b).connect(this.envelope(vol, t, dur, attack)); s.start(t, Math.random() * 0.9); s.stop(t + dur + 0.03);
  }
  private chime(f: number, vol = 0.2, at = 0, dur = 0.7) {
    this.tone(f, { vol, at, dur }); this.tone(f * 2.76, { vol: vol * 0.22, at, dur: dur * 0.4 }); this.tone(f * 5.4, { vol: vol * 0.08, at, dur: dur * 0.2 });
  }

  // ───────── Firefly: each color has its own note ─────────
  hop(color: number) { const f = hz(color); this.tone(f * 0.7, { a: f * 1.5, dur: 0.14, vol: 0.28, kind: 'triangle' }); this.chime(f * 1.5, 0.16, 0.12, 0.5); }
  join(color: number) { [0, 2, 4].forEach((g, i) => this.chime(hz(Math.min(10, color + g)), 0.2, i * 0.09, 0.9)); this.noise(3000, { a: 9000, dur: 0.5, vol: 0.05, attack: 0.2 }); }
  /** Buzz that goes up and down with the height of the finger and grows with speed. */
  fly(color: number): Continuous {
    const c = this.c, f = hz(color) / 2, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), tremble = c.createOscillator(), depth = c.createGain();
    o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.01; tremble.frequency.value = 24; depth.gain.value = f * 0.02; g.gain.value = 0;
    tremble.connect(depth); depth.connect(o.frequency); depth.connect(o2.frequency); o.connect(g); o2.connect(g); g.connect(this.output);
    for (const x of [o, o2, tremble]) x.start();
    return {
      move: (altitude, speed) => {
        const t = c.currentTime, n = f * 2 ** (Math.max(-1, Math.min(1, altitude)) * 0.6);
        o.frequency.setTargetAtTime(n, t, 0.05); o2.frequency.setTargetAtTime(n * 2.01, t, 0.05);
        g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(Math.min(0.08, 0.02 + speed * 0.045), t, 0.04); g.gain.setTargetAtTime(0, t + 0.12, 0.12); // if the finger stops, it goes quiet
      },
      release: () => { const t = c.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.05); for (const x of [o, o2, tremble]) x.stop(t + 0.4); },
    };
  }

  // ───────── The bridge ─────────
  /** The deeper the nail (0..1), the higher it sounds. No two hits are the same. */
  hammer(sunk = 0.5, vol = 1) {
    const k = randomizer(0.96, 1.04) * (1 + sunk * 0.55);
    this.noise(1900 * k, { dur: 0.035, vol: 0.55 * vol, q: 0.8 });
    this.tone(330 * k, { a: 210 * k, dur: 0.09, vol: 0.5 * vol, kind: 'triangle' });
    this.tone(2350 * k, { dur: 0.16, vol: 0.09 * vol }); this.tone(3710 * k, { dur: 0.09, vol: 0.05 * vol });
  }
  /** The finished plank flies off. */
  plank(vol = 1) { this.noise(500, { a: 3800, dur: 0.42, vol: 0.22 * vol, q: 1.4, attack: 0.12 }); [2, 4, 5].forEach((g, i) => this.chime(hz(g), 0.15 * vol, 0.06 + i * 0.06, 0.45)); }
  /** Footstep on wood; sometimes the plank creaks. */
  step(left: boolean, vol = 1) {
    const k = (left ? 1 : 1.16) * randomizer(0.96, 1.04);
    this.tone(260 * k, { a: 130 * k, dur: 0.11, vol: 0.55 * vol, kind: 'triangle' }); this.noise(750 * k, { dur: 0.06, vol: 0.4 * vol, q: 1.2 });
    if (Math.random() < 0.22) this.tone(randomizer(420, 520), { a: randomizer(560, 680), dur: 0.16, vol: 0.05 * vol, kind: 'sawtooth', at: 0.05, attack: 0.05 });
  }
  /** They all made it together. */
  /** A paper plane flying off. */
  plane(vol = 1) { this.noise(900, { a: 5200, dur: 0.45, vol: 0.2 * vol, q: 1.1, attack: 0.05 }); this.chime(hz(6), 0.1 * vol, 0.22, 0.6); }
  /** Something flies through the air. */
  throwIt(vol = 1) { this.noise(500, { a: 1900, dur: 0.28, vol: 0.3 * vol, q: 1.2, attack: 0.06 }); }
  /** Blow of the burner; repeats every quarter of a second while the finger stays. */
  flame(heat: number) { this.noise(240 + heat * 260, { a: 420 + heat * 500, dur: 0.42, vol: 0.12 + heat * 0.16, q: 0.6, attack: 0.12 }); }
  /** Whistle for the games. */
  whistle(length = false, vol = 1) { for (let i = 0; i < (length ? 12 : 5); i++) { this.tone(2350, { a: 2480, dur: 0.05, vol: 0.13 * vol, kind: 'square', at: i * 0.045 }); this.noise(2600, { dur: 0.05, vol: 0.12 * vol, q: 6, at: i * 0.045 }); } }
  /** A mistake: catching the red star or jumping the gun. */
  wrong() { this.tone(190, { a: 95, dur: 0.24, vol: 0.4, kind: 'sawtooth' }); }
  achievement() { [0, 2, 3, 5].forEach((g, i) => this.chime(hz(g), 0.22, i * 0.1, 0.8)); [0, 2, 3].forEach((g) => this.chime(hz(g + 5), 0.13, 0.46, 1.4)); }

  // ───────── Court, pool, gym ─────────
  racket(vol = 1) { const k = randomizer(0.92, 1.1); this.tone(420 * k, { a: 170 * k, dur: 0.1, vol: 0.55 * vol, kind: 'triangle' }); this.noise(1500 * k, { dur: 0.05, vol: 0.5 * vol, q: 0.9 }); this.chime(hz(Math.floor(randomizer(3, 7))), 0.06 * vol, 0.03, 0.3); }
  poolBall(vol = 1) { const k = randomizer(0.9, 1.15); this.tone(1900 * k, { a: 1500 * k, dur: 0.05, vol: 0.35 * vol }); this.noise(3200 * k, { dur: 0.025, vol: 0.3 * vol }); }
  dumbbell(vol = 1) { const k = randomizer(0.95, 1.05); this.tone(150 * k, { a: 90 * k, dur: 0.14, vol: 0.6 * vol, kind: 'triangle' }); this.tone(1240 * k, { dur: 0.22, vol: 0.09 * vol }); this.tone(1870 * k, { dur: 0.16, vol: 0.06 * vol }); }
  thunder(vol = 1) { this.noise(420, { a: 60, dur: 2.4, vol: 0.9 * vol, q: 0.4, attack: 0.03, filter: 'lowpass' }); this.noise(180, { a: 50, dur: 3, vol: 0.7 * vol, q: 0.5, at: 0.25, attack: 0.2, filter: 'lowpass' }); }
  wish(color: number) { const f = hz(color); this.chime(f, 0.18, 0, 0.6); this.chime(f * 1.5, 0.1, 0.07, 0.8); }

  // ───────── Reactions ─────────
  reaction(r: Reaction, vol = 1) {
    if (r === 'heart') { // ba-dum and a bell kiss
      for (const [at, f] of [[0, 190], [0.15, 165]]) { this.tone(f * 1.7, { a: f, dur: 0.13, vol: 0.5 * vol, kind: 'triangle', at }); }
      this.chime(hz(Math.floor(randomizer(2, 6))), 0.15 * vol, 0.24, 0.7);
    } else if (r === 'star') { // rising sparkle
      const d = Math.floor(randomizer(3, 6)); for (let i = 0; i < 5; i++) this.chime(hz(d + i) * 1.5, 0.11 * vol, i * 0.05, 0.4);
      this.noise(6000, { a: 11000, dur: 0.35, vol: 0.05 * vol, attack: 0.05 });
    } else if (r === 'applause') { for (let i = 0; i < 7; i++) this.noise(randomizer(1100, 2100), { dur: 0.045, vol: 0.34 * vol, q: 0.8, at: i * 0.07 + randomizer(0, 0.03) });
    } else if (r === 'ball' || r === 'soccerBall') this.racket(vol);
    else if (r === 'poolBall') { this.poolBall(vol); }
    else if (r === 'dumbbell') this.dumbbell(vol);
    else if (r === 'note') { const d = Math.floor(randomizer(0, 5)); [0, 2, 1, 3].forEach((g, i) => this.tone(hz(d + g), { dur: 0.16, vol: 0.2 * vol, kind: 'triangle', at: i * 0.12 }));
    } else if (r === 'cat') { const f = randomizer(560, 700); this.tone(f, { a: f * 1.5, dur: 0.16, vol: 0.2 * vol, kind: 'triangle', attack: 0.04 }); this.tone(f * 1.5, { a: f * 0.8, dur: 0.34, vol: 0.2 * vol, kind: 'triangle', at: 0.15, attack: 0.02 });
    } else if (r === 'tomato') { this.noise(700, { a: 160, dur: 0.2, vol: 0.6 * vol, q: 0.7 }); this.tone(180, { a: 70, dur: 0.16, vol: 0.5 * vol });
    } else if (r === 'broken') { // beats once, breaks and falls
      this.tone(320, { a: 190, dur: 0.12, vol: 0.45 * vol, kind: 'triangle' }); this.noise(3400, { a: 1500, dur: 0.07, vol: 0.4 * vol, q: 0.8, at: 0.2 });
      [4, 2, 0].forEach((g, i) => this.chime(hz(g), 0.13 * vol, 0.26 + i * 0.13, 0.5));
    } else if (r === 'iceCream') { [5, 7].forEach((g, i) => this.chime(hz(g), 0.17 * vol, i * 0.09, 0.4));
    } else { // a toy "ha, ha, ha"
      const f = randomizer(480, 640); for (let i = 0; i < 4; i++) { const n = f * (1 - i * 0.07); this.tone(n * 1.35, { a: n * 0.85, dur: 0.1, vol: 0.3 * vol, kind: 'triangle', at: i * 0.115, attack: 0.012 }); this.noise(1500, { dur: 0.05, vol: 0.09 * vol, at: i * 0.115 }); }
    }
  }

  // ───────── Voting ─────────
  vote(option: number, vol = 1) { this.noise(1300, { dur: 0.03, vol: 0.4 * vol }); this.tone(300, { a: 190, dur: 0.07, vol: 0.4 * vol, kind: 'triangle' }); this.chime(hz(option * 2 + 1), 0.2 * vol, 0.05, 0.5); }
  correct() { [2, 4, 5, 7].forEach((g, i) => this.chime(hz(g), 0.2, i * 0.08, 0.7)); }
  /** An affectionate "oops", not a punishment. */
  almost() { this.tone(520, { a: 390, dur: 0.22, vol: 0.24, kind: 'triangle', attack: 0.02 }); this.tone(420, { a: 300, dur: 0.34, vol: 0.24, kind: 'triangle', at: 0.24, attack: 0.02 }); }

  // ───────── The lantern ─────────
  /** A puff of hot air and notes drifting away. */
  lantern(vol = 1) { this.noise(260, { a: 1500, dur: 1.5, vol: 0.3 * vol, q: 0.7, attack: 0.35 }); [0, 1, 2, 3, 5, 7].forEach((g, i) => this.chime(hz(g), (0.18 - i * 0.02) * vol, 0.15 + i * 0.19, 0.9)); }

  // ───────── Notices ─────────
  button() { this.tone(420, { a: 620, dur: 0.08, vol: 0.3, kind: 'triangle' }); }
  ready(on: boolean) { this.chime(hz(on ? 2 : 4), 0.2, 0, 0.35); this.chime(hz(on ? 4 : 2), 0.2, 0.1, 0.6); }
  /** The Moon finished speaking: your turn. */
  wakeUp() { this.chime(hz(3), 0.13, 0, 0.6); this.chime(hz(5), 0.15, 0.13, 0.9); }
}
