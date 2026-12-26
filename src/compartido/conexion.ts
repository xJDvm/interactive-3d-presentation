import type { DeServidor } from './protocolo';

/** WebSocket que se reconecta solo: el Wi-Fi de una pijamada no es de fiar. */
export class Conexion {
  private ws?: WebSocket;
  private espera = 500;
  private cerrada = false;
  private pulso?: number;
  conectada = false;

  constructor(
    private sala: string,
    private saludo: () => object | null,
    private alRecibir: (m: DeServidor) => void,
    private alCambiar: (ok: boolean) => void = () => {},
  ) {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !this.conectada) { this.espera = 200; this.abrir(); }
    });
    this.abrir();
  }

  private abrir() {
    if (this.cerrada || (this.ws && this.ws.readyState <= WebSocket.OPEN)) return;
    const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.sala}`));
    ws.onopen = () => {
      this.espera = 500;
      this.conectada = true;
      const s = this.saludo();
      if (s) ws.send(JSON.stringify(s));
      this.alCambiar(true);
      clearInterval(this.pulso);
      this.pulso = window.setInterval(() => ws.readyState === WebSocket.OPEN && ws.send('ping'), 25000);
    };
    ws.onmessage = (e) => { if (e.data !== 'pong') this.alRecibir(JSON.parse(e.data)); };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      clearInterval(this.pulso);
      this.conectada = false;
      this.alCambiar(false);
      if (this.cerrada) return;
      setTimeout(() => this.abrir(), this.espera);
      this.espera = Math.min(this.espera * 1.7, 5000);
    };
  }

  enviar(m: object): boolean {
    if (this.ws?.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(m));
    return true;
  }

  cerrar() { this.cerrada = true; this.ws?.close(); }
}
