import type { DeServidor } from './protocolo';

/** WebSocket que se reconecta solo: el Wi-Fi de una pijamada no es de fiar. */
export class Conexion {
  private ws?: WebSocket;
  private espera = 500;
  private cerrada = false;
  private pulso?: number;
  private sinRespuesta = 0;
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
      this.sinRespuesta = 0;
      // Un Wi-Fi que se cuelga no avisa: si no contesta dos veces seguidas, se conecta de nuevo
      this.pulso = window.setInterval(() => {
        if (this.ws !== ws || ws.readyState !== WebSocket.OPEN) return;
        if (this.sinRespuesta >= 2) { this.soltar(ws); return; }
        this.sinRespuesta++; ws.send('ping');
      }, 3000);
    };
    ws.onmessage = (e) => { if (this.ws !== ws) return; this.sinRespuesta = 0; if (e.data !== 'pong') this.alRecibir(JSON.parse(e.data)); };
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

  /** Deja una conexión muerta sin esperar a que el sistema la dé por cerrada. */
  private soltar(ws: WebSocket) {
    this.ws = undefined; clearInterval(this.pulso); this.conectada = false; this.alCambiar(false);
    ws.close(); this.abrir();
  }

  enviar(m: object): boolean {
    if (this.ws?.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(m));
    return true;
  }

  cerrar() { this.cerrada = true; this.ws?.close(); }
}
