import { hangingGrid, type Stroke } from '../../shared/protocol';
import { PAPER, paintStroke } from '../../shared/strokes';
import { THREE, canvas, clamp, lerp, bounce, smooth } from './base';

interface Frame { strokes: Stroke[]; color: string; name: string; votes?: number; wins?: boolean }
const SIDE = 436; let sheet: HTMLCanvasElement | undefined;
function paintFrame(c: CanvasRenderingContext2D, { strokes, color, name, votes, wins }: Frame) {
  c.clearRect(0, 0, 512, 580); c.fillStyle = PAPER; c.beginPath(); c.roundRect(8, 8, 496, 564, 44); c.fill(); c.strokeStyle = wins ? '#ffd166' : color; c.lineWidth = wins ? 16 : 8; c.stroke();
  // Kept apart, so the eraser removes the ink and not the paper
  sheet ??= Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE }); const d = sheet.getContext('2d')!; d.clearRect(0, 0, SIDE, SIDE);
  for (const t of strokes) paintStroke(d, SIDE, t);
  c.drawImage(sheet, 38, 30);
  c.fillStyle = '#fff6e4'; c.font = '700 42px "Figtree Variable"'; c.textAlign = 'center'; c.fillText(name, 256, 536, votes || wins ? 270 : 450);
  if (votes) {
    c.fillStyle = '#ffd166'; c.beginPath(); c.arc(446, 516, 40, 0, 7); c.fill();
    c.fillStyle = '#2a1c3a'; c.font = '400 50px Caprasimo'; c.fillText(String(votes), 446, 534, 66);
  }
  if (wins) {
    c.fillStyle = '#ffd166'; c.strokeStyle = '#2a1c3a'; c.lineWidth = 5; c.lineJoin = 'round';
    c.beginPath(); for (const [x, y] of [[34, 548], [28, 492], [50, 514], [66, 482], [82, 514], [104, 492], [98, 548]]) c.lineTo(x, y); c.closePath(); c.fill(); c.stroke();
  }
}

/** Drawings from the phones: they come out of their author's firefly and hang on the screen for a while. */
const SPOTS: [number, number][] = [[-0.7, 0.42], [0.7, 0.36], [-0.34, 0.62], [0.36, 0.64], [-0.74, -0.18], [0.74, -0.22]];
/** When there are snapshots on the left, the drawings go on the other side. */
const WITH_PHOTOS: [number, number][] = [[0.14, 0.6], [0.45, 0.6], [0.16, -0.12], [0.47, -0.1], [0.78, -0.14], [0.32, 0.24]];
export class Drawings {
  withPhotos = false;
  root = new THREE.Group();
  private list: { s: THREE.Sprite; q: number; x0: number; y0: number; spot: number; g: number }[] = [];
  private turn = 0;
  /** The Herald's portraits: one per person, hung in a row. */
  private gallery = new Map<string, { s: THREE.Sprite; q: number; o: Frame }>();
  showGallery = false;
  /** At the end only the most voted remain, in the center, so the scoreboard does not cover them. */
  winnersOnly = false;
  /** While voting, the fireflies pass in front of the portraits. */
  behind = false;
  /** The rectangle taken up by all the portraits, on the plane of the drawings. */
  zone = { x: 0, y: 0, w: 1, h: 1 };
  /** The hung portraits, from left to right and top to bottom. */
  order() { return [...this.gallery.keys()]; }
  /** Center and half size of a portrait. */
  spot(id: string) { const s = this.gallery.get(id)?.s; return s && { x: s.position.x, y: s.position.y, w: s.scale.x / 2, h: s.scale.y / 2 }; }

  private makeSprite(o: Frame) {
    const map = canvas(512, 580, (c) => paintFrame(c, o));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); s.renderOrder = 20; this.root.add(s); return s;
  }
  /** Repaints on the same canvas: portraits arrive several times per second. */
  private repaint(v: { s: THREE.Sprite; o: Frame }) { const m = v.s.material.map as THREE.CanvasTexture; paintFrame((m.image as HTMLCanvasElement).getContext('2d')!, v.o); m.needsUpdate = true; }
  portray(id: string, strokes: Stroke[], color: string, name: string) {
    const v = this.gallery.get(id); if (v) { v.o = { ...v.o, strokes, color, name }; this.repaint(v); return; }
    const o = { strokes, color, name }; this.gallery.set(id, { s: this.makeSprite(o), q: 0, o });
  }
  /** Whoever erases their whole portrait takes it down. */
  takeDown(id: string) { const v = this.gallery.get(id); if (v) { this.remove(v.s); this.gallery.delete(id); } }
  /** The votes of each portrait; with `closed`, the most voted wear a crown. */
  count(votes: (id: string) => number, closed: boolean) {
    const max = Math.max(0, ...[...this.gallery.keys()].map(votes));
    for (const [id, v] of this.gallery) { const n = votes(id), wins = closed && max > 0 && n === max; if ((v.o.votes ?? 0) !== n || !!v.o.wins !== wins) { v.o = { ...v.o, votes: n, wins }; this.repaint(v); } }
  }
  empty() { for (const v of this.gallery.values()) this.remove(v.s); this.gallery.clear(); }
  private remove(s: THREE.Sprite) { this.root.remove(s); s.material.map?.dispose(); s.material.dispose(); }
  put(strokes: Stroke[], color: string, name: string, from: { x: number; y: number }) {
    const s = this.makeSprite({ strokes, color, name }), spot = this.turn++ % SPOTS.length;
    // If that spot was still taken, the previous one leaves now
    for (const o of this.list) if (o.spot === spot) o.q = Math.max(o.q, 8.4);
    this.list.push({ s, q: 0, x0: from.x, y0: from.y, spot, g: (Math.random() - 0.5) * 0.2 });
  }
  clear() { for (const o of this.list) o.q = Math.max(o.q, 8.4); }
  update(dt: number, t: number, width: number, height: number) {
    const prize = this.winnersOnly && [...this.gallery.values()].some((v) => v.o.wins), n = prize ? [...this.gallery.values()].filter((v) => v.o.wins).length : this.gallery.size, { col, rows } = hangingGrid(n), side = Math.min((width * 1.3) / Math.max(1, col), (height * (rows > 1 ? 0.8 : 1.15))) * (prize && n > 1 ? 0.7 : 1), center = prize && n > 1 ? -0.04 : 0.1; let i = 0;
    this.zone = { x: width * center, y: height * (rows > 1 ? 0.03 : 0.16), w: col * side, h: rows > 1 ? height * 1.64 : side * 0.98 };
    for (const v of this.gallery.values()) {
      if (prize && !v.o.wins) { v.s.visible = false; v.q = 0; continue; }
      const f = Math.floor(i / col), c = i % col, at = Math.min(col, n - f * col); v.q = clamp(v.q + dt * (this.showGallery ? 1.1 : -2)); const e = Math.max(0.001, bounce(v.q)) * side * 0.86;
      v.s.renderOrder = this.behind ? 12 : 20; v.s.material.depthTest = this.behind; v.s.visible = v.q > 0.01; v.s.position.set((c - (at - 1) / 2) * side + width * center, height * (rows > 1 ? (f ? -0.38 : 0.44) : 0.16), 0); v.s.scale.set(e, e * 1.133, 1); v.s.material.rotation = Math.sin(t * 0.8 + i * 2) * 0.025; i++;
    }
    this.list = this.list.filter((o) => {
      o.q += dt; const [x, y] = (this.withPhotos ? WITH_PHOTOS : SPOTS)[o.spot], v = smooth(o.q / 1.1), leaving = clamp((o.q - 8.4) / 1.2);
      if (leaving >= 1) { this.remove(o.s); return false; }
      o.s.position.set(lerp(o.x0, x, v) * width, (lerp(o.y0, y, v) + leaving * 0.7) * height + Math.sin(t * 1.1 + o.spot) * 0.04, 0);
      const e = Math.max(0.001, bounce(o.q / 0.9)) * height * 0.62; o.s.scale.set(e, e * 1.133, 1); o.s.material.rotation = o.g + Math.sin(t * 0.9 + o.spot) * 0.04; o.s.material.opacity = 1 - leaving;
      return true;
    });
  }
}
