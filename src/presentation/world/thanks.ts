import { pendingTextures } from '../../shared/assets';
import { THREE, V, mesh, group, matte, sphere, box, canvas, write, randomizer, approach, smooth, segment } from './base';
import { Person } from './person';
import { Cat } from './cat';
import { Burst, flowers, island, grass, rainTree } from './props';
import { garland, furniture, Sign } from './extras';
import { timing } from './timing';
import type { World } from './worlds';
import { CATS, MATCHMAKERS, TEXTS } from '../../content/story';
import { squarePhoto } from '../../shared/mural';

const LIGHTS = 56, SPOTS: [number, number, number][] = [[-2.5, 0.85, -0.07], [2.45, 0.95, 0.06], [-2.35, -0.85, 0.05], [2.4, -0.8, -0.05]];

/** Special mention to the people who introduced them. Shots: 0 the board, 1 the golden thread, 2 the armchairs turn, 3 thanks, 4 taps that draw two rings, 5 the wish. */
export class Thanks implements World {
  root = new THREE.Group();
  amount = 0;
  private corkboard = group(this.root, 0, 3.05, -2.9);
  private threads: THREE.Mesh[] = [];
  private doubt = new Sign(1.3, 1.5, '#ffd98a');
  private ceilingLamp = group(this.root, 0, 7.4, -1.6);
  private chairs: THREE.Group[] = [];
  private people = [new Person(MATCHMAKERS.he), new Person(MATCHMAKERS.she)];
  private cats = CATS.map((g) => new Cat(g));
  private loose = false;
  private garden = group(this.root);
  private garlands: THREE.MeshStandardMaterial[] = [];
  private lights: { m: THREE.Mesh; from: THREE.Vector3; a: THREE.Vector3; q: number }[] = [];
  private tints: string[] = [];
  private burst = new Burst(22);

  constructor() {
    const s = island(6, 101, { grass: '#4f6fa4', grass2: '#3b5688', soil: '#3f4880', hill: 0.15 }); s.scale.x = 1.15; this.root.add(s);
    // Cork board
    const p = this.corkboard; furniture(7.6, 3.9, 0.16, '#6b4636', p, 0, 0, -0.1, 0.08);
    const r = randomizer(6); mesh(new THREE.PlaneGeometry(7.2, 3.5), new THREE.MeshStandardMaterial({ roughness: 1, map: canvas(1440, 700, (c, w, h) => { c.fillStyle = '#c49363'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { c.fillStyle = r() < 0.5 ? 'rgb(120 76 44 / .35)' : 'rgb(236 196 146 / .4)'; c.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); } }) }), p, 0, 0, -0.01).castShadow = false;
    for (const x of [-3, 3]) furniture(0.16, 2.6, 0.16, '#6b4636', p, x, -2.6, -0.15);
    TEXTS.clues.slice(0, 4).forEach((t, i) => {
      const [x, y, g] = SPOTS[i], f = group(p, x, y, 0.05); f.rotation.z = g; mesh(box(1.55, 1.35, 0.03, 0.015), matte('#fffaf0'), f);
      const l = mesh(new THREE.PlaneGeometry(1.42, 1.22), new THREE.MeshBasicMaterial({ transparent: true, map: canvas(710, 610, (c, w, h) => {
        c.fillStyle = '#26306b'; c.fillRect(0, 0, w, h * 0.62); drawing(c, i, w / 2, h * 0.31, h * 0.24); c.fillStyle = '#26306b'; write(c, t, w / 2, h * 0.82, w * 0.94, 92, 2); }) }), f, 0, 0, 0.022); l.castShadow = false;
      mesh(sphere(0.07, 14), matte('#ffcf6b', { roughness: 0.3 }), f, 0, 0.6, 0.07);
    });
    const center = group(p, 0, 0, 0.06); mesh(box(1.75, 2.1, 0.03, 0.015), matte('#fffaf0'), center);
    const photo = new THREE.MeshBasicMaterial({ map: canvas(64, 64, (c) => { c.fillStyle = '#1b2458'; c.fillRect(0, 0, 64, 64); }), toneMapped: false });
    this.photo = mesh(new THREE.PlaneGeometry(1.55, 1.55), photo, center, 0, 0.16, 0.022); this.photo.castShadow = false;
    if (TEXTS.thanksPhoto) pendingTextures.push(squarePhoto(TEXTS.thanksPhoto, 0, 768).then((cv) => { photo.map!.dispose(); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; photo.map = tx; photo.needsUpdate = true; }));
    this.cover = mesh(new THREE.PlaneGeometry(1.56, 1.56), new THREE.MeshBasicMaterial({ color: '#141b48' }), center, 0, 0.16, 0.026); this.cover.castShadow = false;
    this.doubt.put('★'); this.doubt.mesh.position.set(0, 0.16, 0.03); center.add(this.doubt.mesh); mesh(sphere(0.07, 14), matte('#ffcf6b', { roughness: 0.3 }), center, 0, 0.98, 0.07);
    const gold = matte('#ffcf6b', { emissive: '#ffb648', emissiveIntensity: 0.7 });
    // The thread goes through every clue and ends in the center
    const knots = [...[0, 2, 3, 1].map((i) => { const [x, y, g] = SPOTS[i]; return V(x - Math.sin(g) * 0.6, y + 0.6, 0.15); }), V(0, 0.98, 0.17)];
    for (let i = 0; i < 4; i++) { const a = knots[i], b = knots[i + 1]; this.threads.push(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).add(V(0, -0.14, 0.05)), b), 40, 0.022, 6), gold, p)); }
    // Swinging lamp
    mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.9, 6), matte('#1b2458'), this.ceilingLamp, 0, -0.9, 0); mesh(new THREE.ConeGeometry(0.5, 0.45, 28, 1, true), matte('#3f8f9c', { side: THREE.DoubleSide }), this.ceilingLamp, 0, -1.9, 0); mesh(sphere(0.13, 16), new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffc766', emissiveIntensity: 3 }), this.ceilingLamp, 0, -2.02, 0).castShadow = false;
    // Turning armchairs
    this.people.forEach((q, i) => {
      const g = group(this.root, i ? 1.35 : -1.35, 0.14, 0.9), c = i ? '#8c3f4d' : '#2f6f7c'; this.chairs.push(g);
      mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.1, 28), matte('#1b2458'), g, 0, 0.06, 0); mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 14), matte('#cfd6e2'), g, 0, 0.28, 0);
      furniture(1.25, 0.26, 1.05, c, g, 0, 0.56, 0, 0.12); furniture(1.35, 1.75, 0.3, c, g, 0, 1.4, -0.48, 0.15); for (const l of [-1, 1]) { furniture(0.22, 0.5, 1.0, c, g, l * 0.64, 0.86, 0, 0.1); furniture(0.24, 0.62, 0.42, c, g, l * 0.62, 1.88, -0.36, 0.1); }
      q.root.position.set(0, 0.28, 0.02); q.pose = 'sitting'; g.add(q.root); const cat = this.cats[i]; cat.root.scale.setScalar(0.8); cat.root.position.set(0, 0.98, 0.42); g.add(cat.root);
    });
    // Garden that appears when saying thanks
    grass(this.garden, 6, 150, 102, 0.15, [[0, 0.8, 2.4]], '#6f9ad0'); flowers(this.garden, 5.8, 60, 103, ['#ffd166', '#fff3d6', '#9fc4ff', '#ffb45c', '#c3a8f5'], 0.15, [[0, 0.9, 2.4]]);
    for (const l of [-1, 1]) { const a = rainTree(105 + l, 4.6, 2.4, ['#4d70a4', '#5f86b8', '#7199c8']); a.position.set(l * 5.3, 0.05, -1.9); this.garden.add(a); }
    this.garlands = [garland(this.root, V(-5.2, 5.1, -1.7), V(0, 5.7, -1.9), 11, 0.4), garland(this.root, V(0, 5.7, -1.9), V(5.2, 5.1, -1.7), 11, 0.4)];
    // Two interlocked rings
    const geo = sphere(0.12, 14);
    for (let i = 0; i < LIGHTS; i++) {
      const l = i % 2 ? 1 : -1, a = ((i >> 1) / (LIGHTS / 2)) * Math.PI * 2 + (l > 0 ? Math.PI : 0), m = mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }), this.root); m.castShadow = false; m.scale.setScalar(0.001);
      this.lights.push({ m, from: V(0, 0, 0), a: V(l * 1.02 + Math.cos(a) * 1.6, 5.3 + Math.sin(a) * 1.6, -0.6 + Math.sin(a) * 0.25 * l), q: 0 });
    }
    this.root.add(this.burst.root); this.burst.root.position.set(0, 1.4, 0.6);
  }
  private photo: THREE.Mesh;
  private cover: THREE.Mesh;

  /** A good wish: the next light takes the color of whoever sent it. */
  sendWish(color: string) { this.tints.push(color); }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const k = scene === 'thanks' ? m : 0, reveal = k === 2 ? smooth(segment(tm, 0.5, timing.part(0.3, 2.2, 3.2))) : k > 2 ? 1 : 0, warm = k >= 3 ? 1 : 0;
    if (k < 4) { this.tints.length = 0; this.amount = 0; }
    this.chairs.forEach((s, i) => { s.visible = k >= 2; s.rotation.y = (i ? -1 : 1) * Math.PI * (1 - reveal) + (i ? -0.12 : 0.12); });
    this.ceilingLamp.rotation.z = Math.sin(t * 1.7) * (k < 2 ? 0.16 : 0.04); this.ceilingLamp.position.y = approach(this.ceilingLamp.position.y, warm ? 13 : 7.4, 1.5, dt);
    this.corkboard.position.y = approach(this.corkboard.position.y, warm ? -5 : 3.05, 1.6, dt); this.corkboard.visible = this.corkboard.position.y > -4;
    // The thread is laid along with the line
    const weave = k === 0 ? 0 : k === 1 ? segment(tm, 0.6, timing.part(0.85, 6, 12)) : 1;
    this.threads.forEach((h, i) => { const n = h.geometry.index!.count, q = Math.min(1, Math.max(0, weave * 4 - i)); h.geometry.setDrawRange(0, Math.floor((n * q) / 36) * 36); h.visible = q > 0.01; });
    this.doubt.mesh.scale.setScalar(1 + Math.sin(t * 3) * 0.07); this.doubt.mesh.visible = this.cover.visible = reveal < 0.4;
    const j = approach(this.garden.scale.y, warm || 0.001, 2.4, dt); this.garden.scale.set(1, Math.max(0.001, j), 1); this.garden.visible = j > 0.02;
    for (const g of this.garlands) g.emissiveIntensity = approach(g.emissiveIntensity, warm * 2.4, 2, dt);

    // The cats jump to chase lights when the game starts
    const free = k >= 4 && tm > (k === 4 ? timing.at(0.35) : 0);
    if (free !== this.loose) { this.loose = free; this.cats.forEach((g, i) => { if (free) this.root.attach(g.root); else { this.chairs[i].add(g.root); g.root.position.set(0, 0.98, 0.42); g.root.rotation.set(0, 0, 0); g.root.scale.setScalar(0.8); } }); }
    this.cats.forEach((g, i) => {
      g.happy = free; g.headTurn = free ? Math.sin(t * 1.5 + i) * 0.6 : 0;
      if (free) { const p = g.root.position, mx = (i ? 1 : -1) * (0.35 + Math.abs(Math.sin(t * 0.5 + i)) * 0.5), q = 1 - Math.exp(-2.5 * dt); p.x += (mx - p.x) * q; p.z += (2.35 + Math.sin(t * 0.7 + i * 2) * 0.35 - p.z) * q; p.y = approach(p.y, 0.18, 5, dt); g.root.rotation.y = approach(g.root.rotation.y, 0, 4, dt); }
      g.update(dt, t + i);
    });
    this.people.forEach((p, i) => { p.pose = 'sitting'; p.headTurn = k === 3 && tm > timing.at(0.4) || k === 5 ? (i ? -0.6 : 0.6) : k >= 4 ? Math.sin(t + i) * 0.2 : 0; p.update(dt, t + i * 0.6); });

    const n = Math.round((k === 5 ? 1 : k === 4 ? this.amount : 0) * LIGHTS);
    this.lights.forEach((l, i) => {
      if (i < n && l.q === 0) { l.from.set(l.a.x * 1.4 + Math.sin(i * 7) * 1.5, -0.4, 3.4); (l.m.material as THREE.MeshBasicMaterial).color.set(this.tints[i % Math.max(1, this.tints.length)] ?? '#ffd98a').multiplyScalar(1.7); }
      l.q = i < n ? Math.min(1, l.q + dt * 0.75) : 0; const e = smooth(l.q);
      l.m.position.lerpVectors(l.from, l.a, e); l.m.position.x += Math.sin(e * Math.PI) * Math.sin(i * 3) * 0.8; l.m.visible = l.q > 0; l.m.scale.setScalar(Math.max(0.001, Math.min(1, l.q * 4)) * (1 + Math.sin(t * 3 + i) * 0.14));
    });
    this.burst.active = approach(this.burst.active, k === 5 || (k === 4 && this.amount >= 1) ? 1 : 0, 2, dt); this.burst.update(t);
  }
}

/** Little drawings of the clues: briefcase, envelope, racket and two figures. */
function drawing(c: CanvasRenderingContext2D, i: number, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s / 60, s / 60); c.lineWidth = 7; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#ffd98a'; c.fillStyle = '#ffd98a'; c.beginPath();
  if (i === 0) { c.roundRect(-60, -28, 120, 78, 12); c.moveTo(-22, -28); c.lineTo(-22, -48); c.lineTo(22, -48); c.lineTo(22, -28); c.moveTo(-60, 8); c.lineTo(60, 8); c.stroke(); }
  else if (i === 1) { c.roundRect(-62, -42, 124, 84, 10); c.moveTo(-58, -36); c.lineTo(0, 12); c.lineTo(58, -36); c.stroke(); }
  else if (i === 2) { c.ellipse(-8, -14, 34, 42, 0.35, 0, 7); c.moveTo(-24, 24); c.lineTo(-38, 58); c.stroke(); c.beginPath(); c.arc(50, 34, 13, 0, 7); c.fill(); }
  else { for (const l of [-1, 1]) { c.moveTo(l * 32 + 17, -28); c.arc(l * 32, -28, 17, 0, 7); c.moveTo(l * 32 - 27, 48); c.quadraticCurveTo(l * 32 - 27, 0, l * 32, 0); c.quadraticCurveTo(l * 32 + 27, 0, l * 32 + 27, 48); } c.stroke(); }
  c.restore();
}
