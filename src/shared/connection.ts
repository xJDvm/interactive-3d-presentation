import type { FromServer } from './protocol';

/** WebSocket that reconnects by itself: the Wi-Fi at a sleepover cannot be trusted. */
export class Connection {
  private ws?: WebSocket;
  private wait = 500;
  private closed = false;
  private heartbeat?: number;
  private unanswered = 0;
  connected = false;

  constructor(
    private room: string,
    private wave: () => object | null,
    private onMessage: (m: FromServer) => void,
    private onChange: (ok: boolean) => void = () => {},
  ) {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !this.connected) { this.wait = 200; this.open(); }
    });
    this.open();
  }

  private open() {
    if (this.closed || (this.ws && this.ws.readyState <= WebSocket.OPEN)) return;
    const ws = (this.ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${this.room}`));
    ws.onopen = () => {
      this.wait = 500;
      this.connected = true;
      const s = this.wave();
      if (s) ws.send(JSON.stringify(s));
      this.onChange(true);
      clearInterval(this.heartbeat);
      this.unanswered = 0;
      // A hung Wi-Fi gives no warning: if there is no answer twice in a row, it connects again
      this.heartbeat = window.setInterval(() => {
        if (this.ws !== ws || ws.readyState !== WebSocket.OPEN) return;
        if (this.unanswered >= 2) { this.release(ws); return; }
        this.unanswered++; ws.send('ping');
      }, 3000);
    };
    ws.onmessage = (e) => { if (this.ws !== ws) return; this.unanswered = 0; if (e.data !== 'pong') this.onMessage(JSON.parse(e.data)); };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      clearInterval(this.heartbeat);
      this.connected = false;
      this.onChange(false);
      if (this.closed) return;
      setTimeout(() => this.open(), this.wait);
      this.wait = Math.min(this.wait * 1.7, 5000);
    };
  }

  /** Drops a dead connection without waiting for the system to consider it closed. */
  private release(ws: WebSocket) {
    this.ws = undefined; clearInterval(this.heartbeat); this.connected = false; this.onChange(false);
    ws.close(); this.open();
  }

  send(m: object): boolean {
    if (this.ws?.readyState !== WebSocket.OPEN) return false;
    this.ws.send(JSON.stringify(m));
    return true;
  }

  close() { this.closed = true; this.ws?.close(); }
}
