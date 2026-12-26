import { colgados, type Trazo } from '../../compartido/protocolo';
import { PAPEL, pintarTrazo } from '../../compartido/trazos';
import { THREE, lienzo, limitar, mezclar, rebote, suave } from './base';

interface Marco { trazos: Trazo[]; color: string; nombre: string; votos?: number; gana?: boolean }
const LADO = 436; let hoja: HTMLCanvasElement | undefined;
function pintarMarco(c: CanvasRenderingContext2D, { trazos, color, nombre, votos, gana }: Marco) {
  c.clearRect(0, 0, 512, 580); c.fillStyle = PAPEL; c.beginPath(); c.roundRect(8, 8, 496, 564, 44); c.fill(); c.strokeStyle = gana ? '#ffd166' : color; c.lineWidth = gana ? 16 : 8; c.stroke();
  // Aparte, para que el borrador quite la tinta y no el papel
  hoja ??= Object.assign(document.createElement('canvas'), { width: LADO, height: LADO }); const d = hoja.getContext('2d')!; d.clearRect(0, 0, LADO, LADO);
  for (const t of trazos) pintarTrazo(d, LADO, t);
  c.drawImage(hoja, 38, 30);
  c.fillStyle = '#fff6e4'; c.font = '700 42px "Figtree Variable"'; c.textAlign = 'center'; c.fillText(nombre, 256, 536, votos || gana ? 270 : 450);
  if (votos) {
    c.fillStyle = '#ffd166'; c.beginPath(); c.arc(446, 516, 40, 0, 7); c.fill();
    c.fillStyle = '#2a1c3a'; c.font = '400 50px Caprasimo'; c.fillText(String(votos), 446, 534, 66);
  }
  if (gana) {
    c.fillStyle = '#ffd166'; c.strokeStyle = '#2a1c3a'; c.lineWidth = 5; c.lineJoin = 'round';
    c.beginPath(); for (const [x, y] of [[34, 548], [28, 492], [50, 514], [66, 482], [82, 514], [104, 492], [98, 548]]) c.lineTo(x, y); c.closePath(); c.fill(); c.stroke();
  }
}

/** Los dibujos de los teléfonos: salen de la luciérnaga de quien lo hizo y se cuelgan un rato en la pantalla. */
const SITIOS: [number, number][] = [[-0.7, 0.42], [0.7, 0.36], [-0.34, 0.62], [0.36, 0.64], [-0.74, -0.18], [0.74, -0.22]];
/** Cuando hay instantáneas a la izquierda, los dibujos van del otro lado. */
const CON_FOTOS: [number, number][] = [[0.14, 0.6], [0.45, 0.6], [0.16, -0.12], [0.47, -0.1], [0.78, -0.14], [0.32, 0.24]];
export class Dibujos {
  conFotos = false;
  raiz = new THREE.Group();
  private lista: { s: THREE.Sprite; q: number; x0: number; y0: number; sitio: number; g: number }[] = [];
  private turno = 0;
  /** Los retratos del Heraldo: uno por persona, colgados en fila. */
  private galeria = new Map<string, { s: THREE.Sprite; q: number; o: Marco }>();
  verGaleria = false;
  /** Al final quedan solo los más votados, en el centro, para que el marcador no los tape. */
  soloGanan = false;
  /** Mientras se vota, las luciérnagas pasan por delante de los retratos. */
  detras = false;
  /** El rectángulo que ocupan todos los retratos, en el plano de los dibujos. */
  zona = { x: 0, y: 0, w: 1, h: 1 };
  /** Los retratos colgados, en orden de izquierda a derecha y de arriba abajo. */
  orden() { return [...this.galeria.keys()]; }
  /** Centro y medio tamaño de un retrato. */
  sitio(id: string) { const s = this.galeria.get(id)?.s; return s && { x: s.position.x, y: s.position.y, w: s.scale.x / 2, h: s.scale.y / 2 }; }

  private cuadro(o: Marco) {
    const map = lienzo(512, 580, (c) => pintarMarco(c, o));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); s.renderOrder = 20; this.raiz.add(s); return s;
  }
  /** Repinta sobre el mismo lienzo: los retratos llegan varias veces por segundo. */
  private repintar(v: { s: THREE.Sprite; o: Marco }) { const m = v.s.material.map as THREE.CanvasTexture; pintarMarco((m.image as HTMLCanvasElement).getContext('2d')!, v.o); m.needsUpdate = true; }
  retratar(id: string, trazos: Trazo[], color: string, nombre: string) {
    const v = this.galeria.get(id); if (v) { v.o = { ...v.o, trazos, color, nombre }; this.repintar(v); return; }
    const o = { trazos, color, nombre }; this.galeria.set(id, { s: this.cuadro(o), q: 0, o });
  }
  /** Quien borra todo su retrato lo descuelga. */
  descolgar(id: string) { const v = this.galeria.get(id); if (v) { this.quitar(v.s); this.galeria.delete(id); } }
  /** Los votos de cada retrato; con `cerrado`, los más votados llevan corona. */
  contar(votos: (id: string) => number, cerrado: boolean) {
    const max = Math.max(0, ...[...this.galeria.keys()].map(votos));
    for (const [id, v] of this.galeria) { const n = votos(id), gana = cerrado && max > 0 && n === max; if ((v.o.votos ?? 0) !== n || !!v.o.gana !== gana) { v.o = { ...v.o, votos: n, gana }; this.repintar(v); } }
  }
  vaciar() { for (const v of this.galeria.values()) this.quitar(v.s); this.galeria.clear(); }
  private quitar(s: THREE.Sprite) { this.raiz.remove(s); s.material.map?.dispose(); s.material.dispose(); }
  poner(trazos: Trazo[], color: string, nombre: string, desde: { x: number; y: number }) {
    const s = this.cuadro({ trazos, color, nombre }), sitio = this.turno++ % SITIOS.length;
    // Si ese sitio seguía ocupado, el anterior se despide ya
    for (const o of this.lista) if (o.sitio === sitio) o.q = Math.max(o.q, 8.4);
    this.lista.push({ s, q: 0, x0: desde.x, y0: desde.y, sitio, g: (Math.random() - 0.5) * 0.2 });
  }
  limpiar() { for (const o of this.lista) o.q = Math.max(o.q, 8.4); }
  actualizar(dt: number, t: number, ancho: number, alto: number) {
    const premio = this.soloGanan && [...this.galeria.values()].some((v) => v.o.gana), n = premio ? [...this.galeria.values()].filter((v) => v.o.gana).length : this.galeria.size, { col, filas } = colgados(n), lado = Math.min((ancho * 1.3) / Math.max(1, col), (alto * (filas > 1 ? 0.8 : 1.15))) * (premio && n > 1 ? 0.7 : 1), centro = premio && n > 1 ? -0.04 : 0.1; let i = 0;
    this.zona = { x: ancho * centro, y: alto * (filas > 1 ? 0.03 : 0.16), w: col * lado, h: filas > 1 ? alto * 1.64 : lado * 0.98 };
    for (const v of this.galeria.values()) {
      if (premio && !v.o.gana) { v.s.visible = false; v.q = 0; continue; }
      const f = Math.floor(i / col), c = i % col, en = Math.min(col, n - f * col); v.q = limitar(v.q + dt * (this.verGaleria ? 1.1 : -2)); const e = Math.max(0.001, rebote(v.q)) * lado * 0.86;
      v.s.renderOrder = this.detras ? 12 : 20; v.s.material.depthTest = this.detras; v.s.visible = v.q > 0.01; v.s.position.set((c - (en - 1) / 2) * lado + ancho * centro, alto * (filas > 1 ? (f ? -0.38 : 0.44) : 0.16), 0); v.s.scale.set(e, e * 1.133, 1); v.s.material.rotation = Math.sin(t * 0.8 + i * 2) * 0.025; i++;
    }
    this.lista = this.lista.filter((o) => {
      o.q += dt; const [x, y] = (this.conFotos ? CON_FOTOS : SITIOS)[o.sitio], v = suave(o.q / 1.1), va = limitar((o.q - 8.4) / 1.2);
      if (va >= 1) { this.quitar(o.s); return false; }
      o.s.position.set(mezclar(o.x0, x, v) * ancho, (mezclar(o.y0, y, v) + va * 0.7) * alto + Math.sin(t * 1.1 + o.sitio) * 0.04, 0);
      const e = Math.max(0.001, rebote(o.q / 0.9)) * alto * 0.62; o.s.scale.set(e, e * 1.133, 1); o.s.material.rotation = o.g + Math.sin(t * 0.9 + o.sitio) * 0.04; o.s.material.opacity = 1 - va;
      return true;
    });
  }
}
