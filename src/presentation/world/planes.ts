import { THREE, V, mesh, group, matte, box, sphere, canvas, write, randomizer, clamp, lerp, bounce, approach, smooth, segment } from './base';
import { Person } from './person';
import { flowers, island, grass } from './props';
import { timing } from './timing';
import { label } from './throwables';
import type { World } from './worlds';
import { MESSAGES, COUPLE } from '../../content/story';

/** Paper plane with its nose towards +z. */
export function planeGeometry() {
  const p = { n: [0, 0, 0.55], i: [-0.36, 0.1, -0.4], d: [0.36, 0.1, -0.4], ci: [-0.05, 0.03, -0.4], cd: [0.05, 0.03, -0.4], q: [0, -0.17, -0.36] };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([p.n, p.i, p.ci, p.n, p.cd, p.d, p.n, p.ci, p.q, p.n, p.q, p.cd].flat(), 3));
  g.computeVertexNormals();
  return g;
}

const SIDE = 5.1, ROOF = 2.75, BULBS = 25;
const string = (q: number) => V(lerp(-SIDE + 1.2, SIDE - 1.2, q), ROOF + 0.95 - Math.sin(q * Math.PI) * 1.25, 0.55);
/** Heart outline walked at an even pace, so the planes do not pile up at the tips. */
const HEART = (() => {
  const c = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, k) => { const a = (k / 90) * Math.PI * 2; return V(16 * Math.sin(a) ** 3 * 0.16, 6.1 + (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.14, 0); }), true);
  c.arcLengthDivisions = 400; return c;
})();
const heart = (q: number) => HEART.getPointAt(((q % 1) + 1) % 1);

interface Flight { m: THREE.Mesh; nameTag?: THREE.Sprite; a: THREE.Vector3; b: THREE.Vector3; height: number; background: number; q: number; duration: number }

/**
 * Two rooftops at night. Shots: 0 = the first messages go back and forth; 1 = the room throws planes
 * and lights the string of bulbs; 2 = all the planes draw a heart.
 */
export class Rooftops implements World {
  root = new THREE.Group();
  /** 0..1: bulbs lit by the phones. */
  amount = 0;
  private seen = 0;
  private he = new Person(COUPLE.he);
  private she = new Person(COUPLE.she);
  private geo = planeGeometry();
  private paper = this.material('#fff6e0', 0.5);
  private flights: Flight[] = [];
  private chorus: THREE.Mesh[] = [];
  private bulbs: THREE.MeshStandardMaterial[] = [];
  private balloons: { g: THREE.Group; t: number; i: number }[] = [];
  private texts: THREE.Texture[];
  private next = 0;
  private wait = 0;
  private previousTake = -1;

  constructor() {
    for (const l of [-1, 1]) this.root.add(this.tower(l));
    for (const [p, l] of [[this.he, -1], [this.she, 1]] as const) {
      p.root.position.set(l * (SIDE - 0.25), ROOF + 0.02, 0.35); p.root.rotation.y = -l * 0.75; this.root.add(p.root);
    }
    const pts = Array.from({ length: 40 }, (_, i) => string(i / 39));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.018, 5), matte('#4a4568'), this.root).castShadow = false;
    for (let i = 0; i < BULBS; i++) {
      const m = new THREE.MeshStandardMaterial({ color: '#6d6a8c', emissive: ['#ffb648', '#ff8a5c', '#7bd3e0'][i % 3], emissiveIntensity: 0 });
      const p = string((i + 0.5) / BULBS); mesh(sphere(0.1, 14), m, this.root, p.x, p.y - 0.13, p.z).castShadow = false; this.bulbs.push(m);
    }
    for (let i = 0; i < 24; i++) { const m = mesh(this.geo, this.paper, this.root); m.visible = false; this.chorus.push(m); }
    this.texts = MESSAGES.map((x) => canvas(760, 400, (c, w, h) => {
      c.fillStyle = x.from === 'he' ? '#d9f1f2' : '#ffe9c9';
      c.beginPath(); c.roundRect(12, 12, w - 24, h - 92, 74); c.fill();
      const px = x.from === 'he' ? w * 0.3 : w * 0.7;
      c.beginPath(); c.moveTo(px - 44, h - 90); c.lineTo(px + 44, h - 90); c.lineTo(px, h - 14); c.fill();
      c.fillStyle = '#2c2547'; write(c, x.text, w / 2, (h - 80) / 2 + 6, w * 0.8, 84, 3);
    }));
    for (const l of [-1, 1]) {
      const g = group(this.root, l * (SIDE - 0.55), ROOF + 2.85, 0.5);
      const m = mesh(new THREE.PlaneGeometry(3.05, 1.6), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false }), g); m.castShadow = m.receiveShadow = false;
      g.visible = false; this.balloons.push({ g, t: 99, i: -1 });
    }
  }

  private material(c: string, light = 0.28) { return matte(c, { side: THREE.DoubleSide, roughness: 0.75, emissive: c, emissiveIntensity: light }); }

  private tower(l: number) {
    const g = group(undefined, l * SIDE, 0, 0), wall = matte(l < 0 ? '#7f93c9' : '#d99a86'), rim = matte('#f6e6cc');
    const s = island(2.7, 60 + l, { grass: '#56836a', grass2: '#416b60', soil: '#5d4a68' }); g.add(s);
    grass(g, 2.7, 80, 61 + l, 0.35, [[0, 0, 1.4]], '#6a9a72'); flowers(g, 2.6, 18, 70 + l, ['#b9ccff', '#fff3d6', '#ffd166'], 0.35, [[0, 0, 1.5]]);
    mesh(box(2.5, 2.6, 2, 0.1), wall, g, 0, 1.4, 0);
    mesh(box(2.8, 0.16, 2.3, 0.05), rim, g, 0, ROOF - 0.07, 0);
    const light = new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffb648', emissiveIntensity: 1.1 });
    for (const x of [-0.62, 0.62]) { mesh(box(0.62, 0.72, 0.08, 0.04), rim, g, x, 1.75, 1); mesh(box(0.48, 0.58, 0.08, 0.03), light, g, x, 1.75, 1.03); mesh(box(0.04, 0.58, 0.1, 0.01), rim, g, x, 1.75, 1.04); }
    mesh(box(0.6, 0.95, 0.08, 0.05), matte(l < 0 ? '#f2b04c' : '#3f7f8c'), g, 0, 0.75, 1.02);
    // Railing at the back and the sides: leaves the front open
    for (const x of [-1.25, -0.42, 0.42, 1.25]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), rim, g, x, ROOF + 0.3, -0.98);
    mesh(box(2.6, 0.06, 0.07, 0.02), rim, g, 0, ROOF + 0.6, -0.98);
    // Plant pot and lamp
    mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 16), matte('#c9785a'), g, l * 1.0, ROOF + 0.16, 0.7);
    mesh(sphere(0.25, 18), matte('#5f9a68'), g, l * 1.0, ROOF + 0.46, 0.7);
    mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.0, 8), rim, g, -l * 1.2, ROOF + 0.5, 0.55);
    mesh(sphere(0.13, 16), light, g, l * 1.0, ROOF + 1.0, -0.98).castShadow = false;
    return g;
  }

  /** A plane crosses from one rooftop to the other. Called by the messages and by each phone. */
  throwIt(from: 'he' | 'she', color?: string, name?: string) {
    if (this.flights.length > 45) return;
    const l = from === 'he' ? -1 : 1, r = () => Math.random() - 0.5, m = mesh(this.geo, color ? this.material(color) : this.paper, this.root);
    m.castShadow = false; m.scale.setScalar(color ? 0.8 : 1.15);
    // With the name of the firefly that sent it
    const nameTag = color && name ? label(name, color) : undefined; if (nameTag) { nameTag.scale.set(2.6, 0.65, 1); nameTag.position.set(l * (SIDE - 0.8), ROOF + 0.7, 0.7); this.root.add(nameTag); }
    this.flights.push({ m, nameTag, a: V(l * (SIDE - 0.8), ROOF + 1.1, 0.7), b: V(-l * (SIDE - 0.7), ROOF + 1.0 + r() * 0.5, 0.6), height: color ? 0.3 + Math.random() * 1.3 : 1.2, background: color ? r() * 2.4 : 0.5, q: 0, duration: color ? 2 + Math.random() * 0.8 : 2.3 });
  }

  private say() {
    const i = this.next++ % MESSAGES.length, from = MESSAGES[i].from, b = this.balloons[from === 'he' ? 0 : 1];
    this.throwIt(from); b.i = i; b.t = 0;
    const mt = (b.g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial; mt.map = this.texts[i]; mt.needsUpdate = true;
  }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const at = scene === 'messages', take = at ? m : -1;
    if (take !== this.previousTake) {
      if (take === 0) { this.next = 0; this.wait = 0; }
      if (take < 1) this.seen = 0;
      this.previousTake = take;
    }
    // First shot: the messages are spread along the line. After that they go at their own pace.
    if (take === 0 && MESSAGES.length) {
      const n = Math.min(MESSAGES.length, Math.max(2, Math.floor(timing.duration / 2.6)));
      if (this.next < n ? tm > timing.at(0.2 + (0.8 * this.next) / n) : (this.wait += dt) > 4) { this.wait = 0; this.say(); }
    } else if (take === 1 && MESSAGES.length && (this.wait += dt) > 5) { this.wait = 0; this.say(); }

    for (const b of this.balloons) {
      b.t += dt;
      const s = take === 0 || take === 1 ? bounce(segment(b.t, 0, 0.45)) * (1 - smooth(segment(b.t, 6.5, 0.4))) : 0;
      b.g.visible = s > 0.01 && b.i >= 0; b.g.scale.setScalar(Math.max(0.001, s)); b.g.position.y = ROOF + 2.85 + Math.sin(t * 1.2 + b.i) * 0.05;
    }

    this.flights = this.flights.filter((v) => {
      v.q += dt / v.duration;
      if (v.q >= 1) { this.root.remove(v.m); if (v.nameTag) this.root.remove(v.nameTag); if (v.m.material !== this.paper) (v.m.material as THREE.Material).dispose(); return false; }
      const where = (q: number) => V().lerpVectors(v.a, v.b, q).add(V(0, Math.sin(q * Math.PI) * v.height + Math.sin(q * 9) * 0.1, Math.sin(q * Math.PI) * v.background));
      v.m.position.copy(where(v.q)); v.m.lookAt(this.root.localToWorld(where(v.q + 0.02))); v.m.rotateZ(Math.sin(v.q * 7) * 0.35);
      if (v.nameTag) { v.nameTag.position.copy(v.m.position); v.nameTag.position.y -= 0.5; }
      return true;
    });

    this.seen = approach(this.seen, take === 2 ? 1 : take === 1 ? this.amount : 0, 3, dt);
    this.bulbs.forEach((f, i) => { f.emissiveIntensity = clamp(this.seen * (BULBS + 0.5) - i) * (1.9 + Math.sin(t * 2.2 + i) * 0.35); });

    // Heart: they take off from both rooftops and settle before the line ends
    const duration = timing.part(0.6, 3, 7);
    this.chorus.forEach((a, i) => {
      const n = this.chorus.length, q = take === 2 ? smooth(segment(tm, 0.3 + (i / n) * duration * 0.5, duration * 0.5)) : 0;
      a.visible = q > 0; if (!a.visible) return;
      const f = (i / n + t * 0.025) % 1, l = f < 0.5 ? 1 : -1, d = V(l * (SIDE - 0.8), ROOF + 0.8, 0.5);
      const p = heart(f), upcoming = heart(f + 0.01);
      a.position.copy(d.lerp(p, q)); a.lookAt(this.root.localToWorld(upcoming.sub(p).add(a.position))); a.scale.setScalar(0.95 * Math.min(1, q * 4));
    });

    const launched = (i: number) => this.balloons[i].t < 0.9;
    this.he.pose = take === 2 ? 'celebrate' : launched(0) ? 'wave' : 'watch'; this.she.pose = take === 2 ? 'celebrate' : launched(1) ? 'wave' : 'watch';
    this.he.update(dt, t); this.she.update(dt, t + 0.6);
  }
}
