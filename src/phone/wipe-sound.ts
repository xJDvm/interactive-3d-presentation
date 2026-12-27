/** The sound of rubbing a foggy glass: filtered noise that follows the finger's speed. */
export class WipeSound {
  private vol?: GainNode;
  private filter?: BiquadFilterNode;
  private source?: AudioBufferSourceNode;
  private squeal?: OscillatorNode;
  private squealVolume?: GainNode;
  constructor(private c: AudioContext | undefined, output: AudioNode | undefined) {
    if (!c || !output) return;
    const b = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate), d = b.getChannelData(0);
    let u = 0; for (let i = 0; i < d.length; i++) { const r = Math.random() * 2 - 1; u = 0.75 * u + 0.25 * r; d[i] = (u * 1.6 + r * 0.25) * (0.75 + 0.25 * Math.sin(i / 260)); }
    this.source = c.createBufferSource(); this.source.buffer = b; this.source.loop = true;
    this.filter = c.createBiquadFilter(); this.filter.type = 'bandpass'; this.filter.Q.value = 1.1; this.filter.frequency.value = 900;
    this.vol = c.createGain(); this.vol.gain.value = 0;
    this.source.connect(this.filter).connect(this.vol).connect(output); this.source.start();
    this.squeal = c.createOscillator(); this.squeal.type = 'triangle';
    this.squealVolume = c.createGain(); this.squealVolume.gain.value = 0;
    this.squeal.connect(this.squealVolume).connect(output); this.squeal.start();
  }
  /** `v` in pixels per millisecond. `progress` 0..1: the cleaner it is, the higher the pitch. */
  rub(v: number, progress: number) {
    if (!this.c || !this.vol) return;
    const t = this.c.currentTime, f = Math.min(1, v / 1.6);
    this.vol.gain.cancelScheduledValues(t); this.filter!.frequency.setTargetAtTime(600 + f * 1700 + progress * 900, t, 0.03);
    this.vol.gain.setTargetAtTime(0.06 + f * 0.3, t, 0.02); this.vol.gain.setTargetAtTime(0, t + 0.07, 0.05);
    // Clean glass squeaks a little
    this.squeal!.frequency.setTargetAtTime(760 + progress * 520 + f * 180, t, 0.04);
    this.squealVolume!.gain.cancelScheduledValues(t); this.squealVolume!.gain.setTargetAtTime(progress > 0.35 ? 0.018 * f : 0, t, 0.02); this.squealVolume!.gain.setTargetAtTime(0, t + 0.06, 0.04);
  }
  close() { try { this.source?.stop(); this.squeal?.stop(); } catch { /* already stopped */ } }
}
