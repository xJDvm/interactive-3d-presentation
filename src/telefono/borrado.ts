/** Sonido de frotar un vidrio empañado: ruido filtrado que sigue la velocidad del dedo. */
export class SonidoBorrado {
  private vol?: GainNode;
  private filtro?: BiquadFilterNode;
  private fuente?: AudioBufferSourceNode;
  private chirrido?: OscillatorNode;
  private volCh?: GainNode;
  constructor(private c: AudioContext | undefined, salida: AudioNode | undefined) {
    if (!c || !salida) return;
    const b = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate), d = b.getChannelData(0);
    let u = 0; for (let i = 0; i < d.length; i++) { const r = Math.random() * 2 - 1; u = 0.75 * u + 0.25 * r; d[i] = (u * 1.6 + r * 0.25) * (0.75 + 0.25 * Math.sin(i / 260)); }
    this.fuente = c.createBufferSource(); this.fuente.buffer = b; this.fuente.loop = true;
    this.filtro = c.createBiquadFilter(); this.filtro.type = 'bandpass'; this.filtro.Q.value = 1.1; this.filtro.frequency.value = 900;
    this.vol = c.createGain(); this.vol.gain.value = 0;
    this.fuente.connect(this.filtro).connect(this.vol).connect(salida); this.fuente.start();
    this.chirrido = c.createOscillator(); this.chirrido.type = 'triangle';
    this.volCh = c.createGain(); this.volCh.gain.value = 0;
    this.chirrido.connect(this.volCh).connect(salida); this.chirrido.start();
  }
  /** `v` en píxeles por milisegundo. `avance` 0..1: mientras más limpio, más agudo. */
  frotar(v: number, avance: number) {
    if (!this.c || !this.vol) return;
    const t = this.c.currentTime, f = Math.min(1, v / 1.6);
    this.vol.gain.cancelScheduledValues(t); this.filtro!.frequency.setTargetAtTime(600 + f * 1700 + avance * 900, t, 0.03);
    this.vol.gain.setTargetAtTime(0.06 + f * 0.3, t, 0.02); this.vol.gain.setTargetAtTime(0, t + 0.07, 0.05);
    // El vidrio ya limpio rechina un poquito
    this.chirrido!.frequency.setTargetAtTime(760 + avance * 520 + f * 180, t, 0.04);
    this.volCh!.gain.cancelScheduledValues(t); this.volCh!.gain.setTargetAtTime(avance > 0.35 ? 0.018 * f : 0, t, 0.02); this.volCh!.gain.setTargetAtTime(0, t + 0.06, 0.04);
  }
  cerrar() { try { this.fuente?.stop(); this.chirrido?.stop(); } catch { /* ya estaba parado */ } }
}
