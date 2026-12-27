import { THREE, V, mesh, group, matte, sphere, blob, cloud, box, canvas, write, extrude, heartShape, starShape, clamp, lerp, bounce, approach, smooth, segment, randomizer } from './base';
import { Person } from './person';
import { islandHeight, Burst, house, heart3d, flowers, island, grass, rainTree } from './props';
import { timing } from './timing';
import { PHOTOS, COUPLE, TITLE } from '../../content/story';
import type { Wish } from '../../shared/protocol';
import { pendingTextures, asset } from '../../shared/assets';
import { wipeStroke, squarePhoto, illustration, clearTile, paintFog, type Rect } from '../../shared/mural';
import { STAGE_TEXT } from '../../content/ui-text';

/** `m` = moment within the scene (from 0); `tm` = seconds since that moment started. */
export interface World { root: THREE.Group; update(dt: number, t: number, scene: string, m: number, tm: number): void }

// ───────────────────────── Cover: a book that opens ─────────────────────────

export class Book implements World {
  root = new THREE.Group();
  private cover: THREE.Group;
  private sheets: THREE.Group[] = [];
  private drawings: { g: THREE.Group; d: number }[] = [];
  private opening = 0;
  private cloud: THREE.Group;

  constructor() {
    const L = (this.cloud = group(this.root));
    const fogMaterial = matte('#c3cffa', { rim: 0.5 });
    [[0, -1.5, 0, 4.2], [-4.2, -1.7, 0.4, 2.7], [4.3, -1.7, 0.2, 2.8], [-2, -1.6, 2.1, 2.4], [2.4, -1.65, 2, 2.5], [-6.3, -1.9, -0.6, 1.6], [6.5, -1.9, -0.4, 1.7]]
      .forEach(([x, y, z, r], i) => { mesh(cloud(i * 4 + 2, 10), fogMaterial, L, x, y, z).scale.set(r * 1.08, r * 0.62, r * 1.08); });

    const W = 4, H = 5, leather = matte('#2c3c8f', { roughness: 0.6 }), paper = matte('#fff4dd'), edge = matte('#ecd6ae');
    const book = group(L, 0, 0.28, 0);
    mesh(box(W + 0.2, 0.12, H + 0.3, 0.05), leather, book, W / 2 + 0.05, 0, 0);
    mesh(box(W, 0.34, H, 0.05), edge, book, W / 2, 0.22, 0);
    const spine = mesh(new THREE.CylinderGeometry(0.3, 0.3, H + 0.3, 24), leather, book, 0, 0.2, 0);
    spine.rotation.x = Math.PI / 2; spine.scale.x = 0.45;

    this.cover = group(book, 0, 0.42, 0);
    mesh(box(W + 0.2, 0.12, H + 0.3, 0.05), leather, this.cover, W / 2 + 0.05, 0.08, 0);
    mesh(box(W, 0.05, H, 0.02), paper, this.cover, W / 2, 0.0, 0);
    const face = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({
      roughness: 0.6, transparent: true,
      map: canvas(1024, 1280, (c, w, h) => {
        c.strokeStyle = c.fillStyle = '#ffd98a'; c.lineWidth = 9; c.lineJoin = 'round';
        const frame = (m: number, r: number) => { c.beginPath(); c.roundRect(m, m, w - 2 * m, h - 2 * m, r); c.stroke(); };
        frame(52, 60); c.lineWidth = 3; frame(78, 44);
        write(c, TITLE, w / 2, h * 0.4, w * 0.72, 190, 2);
        // Heart outline between two pages
        c.save(); c.translate(w / 2, h * 0.7); c.beginPath(); c.moveTo(0, 62);
        c.bezierCurveTo(-24, 34, -90, 8, -90, -38); c.bezierCurveTo(-90, -96, -16, -98, 0, -44);
        c.bezierCurveTo(16, -98, 90, -96, 90, -38); c.bezierCurveTo(90, 8, 24, 34, 0, 62); c.fill();
        for (const l of [-1, 1]) for (let i = 0; i < 4; i++) {
          c.save(); c.translate(l * (150 + i * 52), -10 + i * i * 4); c.rotate(l * (0.5 + i * 0.1));
          c.beginPath(); c.ellipse(0, -18, 11, 27, 0, 0, 7); c.fill(); c.restore();
        }
        c.restore();
      }),
    }), this.cover, W / 2 + 0.05, 0.146, 0);
    face.rotation.x = -Math.PI / 2; face.castShadow = false;
    for (let i = 0; i < 5; i++) {
      const h = group(book, 0, 0.41 - i * 0.006, 0);
      mesh(new THREE.BoxGeometry(W - 0.06, 0.012, H - 0.08), paper, h, W / 2, 0, 0);
      this.sheets.push(h);
    }

    // Cardboard drawings that rise from the pages
    const pop = group(book, 0, 0.42, 0);
    const cardboard = (f: THREE.Shape, c: string, x: number, z: number, s: number, d: number, y = 0) => {
      const g = group(pop, x, 0.02, z);
      const m = mesh(extrude(f, 0.05, 0.025), matte(c), g, 0, y, 0); m.scale.setScalar(s);
      this.drawings.push({ g, d }); return g;
    };
    const hill = (a: number, h: number) => { const f = new THREE.Shape(); f.moveTo(-a, 0); f.bezierCurveTo(-a * 0.6, h * 1.35, a * 0.5, h * 1.3, a, 0); f.lineTo(-a, 0); return f; };
    const round = (r: number, k = 8) => { const f = new THREE.Shape(); for (let i = 0; i <= 80; i++) { const a = (i / 80) * 6.2832, q = r * (1 + 0.07 * Math.abs(Math.sin((a * k) / 2))); i ? f.lineTo(Math.cos(a) * q, Math.sin(a) * q) : f.moveTo(q, 0); } return f; };
    cardboard(hill(1.9, 1.5), '#7fb3a4', -2.0, -1.9, 1, 0.1); cardboard(hill(1.9, 1.9), '#6aa394', 1.9, -1.95, 1, 0.16);
    cardboard(hill(1.7, 0.95), '#a9c96a', -1.95, -1.15, 1, 0.3); cardboard(hill(1.7, 0.8), '#97bb5b', 1.95, -1.1, 1, 0.34);
    const sun = cardboard(round(0.55, 16), '#ffc65c', 0.05, -2.2, 1, 0.5, 2.35);
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8), matte('#e9c894'), sun, 0, 0.9, 0);
    for (const [x, z, s, c, d] of [[-3.1, -0.4, 1, '#5f9a56', 0.5], [-2.5, 0.35, 0.72, '#7fb551', 0.62], [3.15, -0.35, 1.05, '#5f9a56', 0.55], [2.6, 0.5, 0.7, '#8bb955', 0.66]] as const) {
      const a = cardboard(round(0.52), c, x, z, s, d, 1.15 * s);
      mesh(box(0.13, 1, 0.07, 0.03), matte('#8a5a44'), a, 0, 0.45 * s, 0).scale.setScalar(s);
    }
    const cottage = cardboard(new THREE.Shape([[-0.5, 0], [0.5, 0], [0.5, 0.65], [0.62, 0.65], [0, 1.25], [-0.62, 0.65], [-0.5, 0.65]].map(([x, y]) => new THREE.Vector2(x, y))), '#fbe0b8', -1.45, 0.1, 1.05, 0.58);
    mesh(box(0.24, 0.42, 0.05, 0.03), matte('#d9604c'), cottage, 0, 0.21, 0.07);
    for (const [x, c, d] of [[-0.42, COUPLE.he, 0.74], [0.42, COUPLE.she, 0.8]] as const) {
      const p = group(pop, x, 0, 0.95), mu = new Person(c); mu.root.scale.setScalar(0.78); p.add(mu.root);
      mu.pose = x < 0 ? 'wave' : 'watch'; mu.headTurn = x < 0 ? 0.35 : -0.45;
      this.littleCouple.push(mu); this.drawings.push({ g: p, d });
    }
    const cor = cardboard(heartShape(0.75), '#f0705c', 0, 0.55, 1, 0.92, 2.15);
    mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.8, 8), matte('#e9c894'), cor, 0, 0.9, 0);
  }
  private littleCouple: Person[] = [];

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const goal = scene === 'cover' ? (m >= 2 ? segment(tm, 0.2, timing.part(0.6, 5, 10)) : 0) : 1;
    this.opening = goal === 0 ? approach(this.opening, 0, 6, dt) : goal;
    const a = this.opening;
    this.cloud.position.y = Math.sin(t * 0.7) * 0.09;
    this.cloud.rotation.y = Math.sin(t * 0.25) * 0.03;
    this.cover.rotation.z = smooth(segment(a, 0, 0.32)) * (Math.PI - 0.04);
    this.sheets.forEach((h, i) => { h.rotation.z = smooth(segment(a, 0.07 + i * 0.035, 0.3)) * (Math.PI - 0.06 - i * 0.012); });
    for (const { g, d } of this.drawings) {
      const s = segment(a, 0.36 + d * 0.4, 0.2);
      g.rotation.x = -(1 - bounce(s)) * (Math.PI / 2);
      g.scale.setScalar(Math.max(0.001, smooth(s * 1.6)));
      g.visible = s > 0;
    }
    for (const p of this.littleCouple) p.update(dt, t);
  }
}

// ───────────────────────── Two islands and a bridge ─────────────────────────

const R = 3.6, PLANKS = 13, HALF = 2.95;
const bridgeY = (x: number) => 0.06 - 0.34 * (1 - (x / HALF) ** 2);

export class TwoIslands implements World {
  root = new THREE.Group();
  amount = 0;
  /** 0..1 from the phone taps; null so they walk on their own. */
  stroll: number | null = null;
  private walked = 0;
  private walk = 0;
  private seen = 0;
  private sep = 8.4;
  private left = group(this.root);
  private right = group(this.root);
  private he = new Person(COUPLE.he);
  private she = new Person(COUPLE.she);
  private planks: THREE.Group[] = [];
  private strings = group(this.root);
  private burst = new Burst();
  private smoke: THREE.Mesh[] = [];
  private kite: THREE.Group;
  private butterflies: THREE.Group[] = [];

  constructor() {
    // His island
    this.left.add(island(R, 1));
    const c = house(); c.position.set(-1.35, 0.24, -1.05); c.rotation.y = 0.35; this.left.add(c);
    const s1 = rainTree(4, 3.1, 1.75); s1.position.set(1.1, 0.22, -1.75); this.left.add(s1);
    grass(this.left, R, 150, 3, 0.35, [[-1.35, -1.05, 1.35]]);
    flowers(this.left, R, 16, 21, ['#ffd166', '#fff3d6'], 0.35, [[-1.35, -1.05, 1.4], [0.4, 0.9, 1]]);
    for (let i = 0; i < 4; i++) { const h = mesh(blob(0.16, i, 0.2, 3), matte('#fff6e8', { transparent: true }), c); h.castShadow = false; this.smoke.push(h); }
    const tr = matte('#c98a6a');
    mesh(box(1.1, 0.09, 0.36, 0.03), tr, this.left, -0.1, 0.62, 2.1).rotation.y = 0.12;
    for (const x of [-0.45, 0.25]) mesh(box(0.09, 0.4, 0.3, 0.02), tr, this.left, x - 0.05, 0.4, 2.1 - x * 0.12);

    // Her island
    this.right.add(island(R, 6, { grass: '#a4c766', grass2: '#7eb06a', soil: '#b3705a' }));
    const s2 = rainTree(9, 2.6, 1.5, ['#b7a8f0', '#cfc4f8', '#9d8fe2']); s2.position.set(1.55, 0.2, -1.2); this.right.add(s2);
    const c2 = house('#f3e6d8', '#3f7f8c', '#e8a13c'); c2.position.set(-1.0, 0.24, -1.7); c2.rotation.y = -0.15; c2.scale.setScalar(0.92); this.right.add(c2);
    grass(this.right, R, 110, 8, 0.35, [[-1, -1.7, 1.3]], '#93bd58');
    flowers(this.right, R, 64, 31, ['#ffb45c', '#8fc3ff', '#ffd166', '#fff3d6', '#c3a8f5'], 0.35, [[-1, -1.7, 1.35], [-0.5, 0.9, 0.75]]);
    // The kite she flies
    this.kite = group(this.right);
    const diamond = new THREE.Shape([[0, 0.62], [0.42, 0.05], [0, -0.62], [-0.42, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
    mesh(extrude(diamond, 0.02, 0.02), matte('#ffd166'), this.kite);
    mesh(extrude(heartShape(0.4), 0.04, 0.02), matte('#f0705c'), this.kite, 0, 0.05, 0.03);
    for (let i = 0; i < 5; i++) { const l = mesh(box(0.17, 0.09, 0.03, 0.02), matte(i % 2 ? '#5cc8d7' : '#ff8a5c'), this.kite, 0, -0.8 - i * 0.2, 0); l.userData.i = i; }
    // Butterflies
    const wing = heartShape(0.2);
    for (let i = 0; i < 5; i++) {
      const g = group(this.root), mt = matte(['#ffd166', '#ff8a5c', '#5cc8d7', '#fff3d6', '#e58fd0'][i], { side: THREE.DoubleSide });
      for (const l of [-1, 1]) { const a = group(g); const w = mesh(new THREE.ShapeGeometry(wing), mt, a, l * 0.08, 0, 0); w.rotation.set(-Math.PI / 2, 0, l * 1.3); a.userData.l = l; }
      this.butterflies.push(g);
    }

    this.root.add(this.he.root, this.she.root);

    // Bridge
    const woods = ['#c98f5e', '#b87c4e', '#d6a06c'], rnd = randomizer(12), lamp = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffb648', emissiveIntensity: 2.2 });
    for (let i = 0; i < PLANKS; i++) {
      const x = lerp(-HALF, HALF, (i + 0.5) / PLANKS), g = group(this.root, x, bridgeY(x), 0.9);
      const m = mesh(box(0.4, 0.1, 1.35, 0.035), matte(woods[i % 3]), g); m.rotation.y = (rnd() - 0.5) * 0.08;
      for (const l of [-1, 1]) mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.78, 8), matte('#8a5a44'), g, 0, 0.38, l * 0.64);
      // Little lanterns on every other post
      if (i % 3 === 0) for (const l of [-1, 1]) mesh(sphere(0.085, 14), lamp, g, 0, 0.84, l * 0.64).castShadow = false;
      this.planks.push(g);
    }
    for (const l of [-1, 1]) for (const h of [0.42, 0.75]) {
      const pts = Array.from({ length: 25 }, (_, i) => { const x = lerp(-HALF, HALF, i / 24); return V(x, bridgeY(x) + h + Math.sin((i / 24) * PLANKS * Math.PI) ** 2 * -0.04, 0.9 + l * 0.64); });
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.022, 6), matte('#f0ddb8'), this.strings);
    }
    this.root.add(this.burst.root);
    this.burst.root.position.set(0, 1.5, 0.9);
  }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const bridge = scene === 'bridge';
    const after = scene === 'memories' || scene === 'poll' || scene === 'final';
    const step = after ? 2 : bridge ? m : -1;
    this.sep = approach(this.sep, bridge || after ? HALF + R * 0.965 : 8.4, 1.8, dt);
    const s = this.sep;
    this.left.position.set(-s, Math.sin(t * 0.7) * 0.1 * (step < 0 ? 1 : 0.0), 0);
    this.right.position.set(s, Math.sin(t * 0.7 + 1.8) * 0.1 * (step < 0 ? 1 : 0.0), 0);

    // Planks: they appear with the taps, and complete themselves when moving forward
    const goal = step >= 1 ? 1 : step === 0 ? this.amount : 0;
    this.seen = approach(this.seen, goal, step >= 1 ? 6 : 4, dt);
    this.planks.forEach((g, i) => {
      const q = clamp((this.seen * 1.02 * PLANKS - i) / 1), e = bounce(q);
      g.visible = q > 0.01;
      g.scale.setScalar(Math.max(0.001, e));
      const x = lerp(-HALF, HALF, (i + 0.5) / PLANKS);
      g.position.y = bridgeY(x) + (1 - e) * 1.6 + Math.sin(t * 1.4 + i * 0.5) * 0.012;
    });
    this.strings.visible = this.seen > 0.985;

    // The couple
    const hisHouse = -s + 0.5, herHouse = s - 0.5, z0 = 0.95;
    let xe = hisHouse, xa = herHouse, ge = 0.15, ga = -0.15;
    const height = (x: number, cx: number) => (Math.abs(x) < HALF ? bridgeY(x) + 0.05 : islandHeight(Math.hypot(x - cx, z0), R) - 0.01);
    this.he.headTurn = this.she.headTurn = 0;
    if (step < 0) {
      this.he.pose = scene === 'worlds' && m === 0 ? 'wave' : 'still';
      this.she.pose = scene === 'worlds' && m === 1 ? 'wave' : 'watch';
      if (scene === 'qr' || (scene === 'worlds' && m === 2)) { this.he.pose = this.she.pose = 'watch'; ge = 0.5; ga = -0.5; }
    } else if (step === 0) {
      this.he.pose = this.she.pose = tm % 6 < 3 ? 'wave' : 'watch'; ge = 1.1; ga = -1.1;
    } else {
      if (step === 1 && tm <= dt * 1.5) this.walked = 0;
      const before = this.walked, until = this.stroll === null ? segment(tm, 0.7, timing.part(0.65, 4.4, 9)) : this.stroll;
      this.walked = step === 1 ? Math.min(until, before + dt * 0.3) : 1;
      this.walk = step === 1 ? approach(this.walk, this.walked - before > dt * 0.02 ? 1 : 0, 8, dt) : 0;
      const w = this.walked, end = step === 1 ? 0.55 : 0.25;
      const k = w < 1 ? w : 1;
      xe = lerp(hisHouse, -end, k); xa = lerp(herHouse, end, k);
      if (step === 2) { const j = smooth(segment(tm, 0, 0.8)); xe = -lerp(0.55, 0.29, after ? 1 : j); xa = -xe; }
      ge = Math.PI / 2 - (w >= 1 ? 0.35 : 0); ga = -ge;
      this.he.pose = this.she.pose = step === 2 ? 'hug' : this.walk > 0.35 && w < 1 ? 'walk' : w >= 1 ? 'hands' : 'still';
    }
    this.he.root.position.set(xe, height(xe, -s) + (step < 0 ? this.left.position.y : 0), z0);
    this.she.root.position.set(xa, height(xa, s) + (step < 0 ? this.right.position.y : 0), z0);
    this.he.root.rotation.y = approach(this.he.root.rotation.y, ge, 5, dt);
    this.she.root.rotation.y = approach(this.she.root.rotation.y, ga, 5, dt);
    this.he.update(dt, t); this.she.update(dt, t + 0.4);

    this.burst.active = approach(this.burst.active, step === 2 ? 1 : 0, 2.5, dt);
    this.burst.update(t);
    this.smoke.forEach((h, i) => { const c = (t * 0.22 + i / 4) % 1; h.position.set(0.55 + Math.sin(c * 5) * 0.12, 2.1 + c * 1.3, -0.25); h.scale.setScalar(0.4 + c * 1.1); (h.material as THREE.MeshStandardMaterial).opacity = Math.sin(c * Math.PI) * 0.7; });
    this.kite.position.set(1.7 + Math.sin(t * 0.8) * 0.35, 4.6 + Math.sin(t * 1.1) * 0.25, -0.4);
    this.kite.rotation.set(-0.2, 0, -0.35 + Math.sin(t * 0.8) * 0.18);
    this.kite.children.forEach((l) => { if (l.userData.i !== undefined) l.position.x = Math.sin(t * 3 - l.userData.i * 0.9) * 0.05 * (l.userData.i + 1); });
    this.butterflies.forEach((g, i) => {
      const b = i % 2 ? this.left.position.x : this.right.position.x, f = t * 0.35 + i * 2.1;
      g.position.set(b + Math.sin(f) * 2.2, 1.3 + Math.sin(f * 2.3) * 0.45, 1.2 + Math.cos(f * 1.3) * 1.3);
      g.rotation.set(0.5, -f * 1.2, 0);
      g.children.forEach((a) => { a.rotation.z = a.userData.l * (0.25 + Math.sin(t * 15 + i) * 0.75); });
    });
  }
}

// ───────────────────────── Clothesline of memories ─────────────────────────

export const PHOTO_GAP = 5.2;
export const photoX = (i: number) => (i - (PHOTOS.length - 1) / 2) * PHOTO_GAP;

/** Side in pixels of the photo and its fog. */
const SIDE = 1024;

export class Clothesline implements World {
  root = new THREE.Group();
  private polaroids: THREE.Group[] = [];
  private fogs: { c: CanvasRenderingContext2D; tx: THREE.CanvasTexture; fogMaterial: THREE.MeshBasicMaterial; fog: THREE.Mesh; placed: boolean }[] = [];
  private he = new Person(COUPLE.he);
  private she = new Person(COUPLE.she);

  constructor() {
    const n = PHOTOS.length, length = ((n - 1) * PHOTO_GAP) / 2 + 4.4, wood = matte('#8a5a44');
    const ground = island(5, 14, { grass: '#7f9ad0', grass2: '#5a76b4', soil: '#4c5590', hill: 0.5 });
    const decor = group(this.root);
    ground.scale.set((length + 1.5) / 5, 1, 1); decor.add(ground);
    const rnd = randomizer(4), col = ['#ffb648', '#ffd166', '#fff3d6', '#9fc4ff'];
    for (let i = 0; i <= n; i++) {
      const g = group(decor, lerp(-length + 1.6, length - 1.6, i / n), 0.12, 0.6);
      grass(g, 2.2, 55, i + 50, 0.2, [], '#7f9ad0'); flowers(g, 2.1, 17, i + 80, col, 0.2);
    }
    for (const l of [-1, 1]) {
      const a = rainTree(20 + l, 4.3, 2.3, ['#5f86b8', '#7199c8', '#4d70a4']); a.position.set(l * length * 0.93, 0.05, -1.9); decor.add(a);
      mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.2, 12), wood, decor, l * (length - 1.1), 2.5, 0);
      mesh(sphere(0.17, 18), matte('#ffd166'), decor, l * (length - 1.1), 5.15, 0);
    }
    const yc = (x: number) => 4.95 - 0.4 * (1 - (x / (length - 1.1)) ** 2);
    const pts = Array.from({ length: 40 }, (_, i) => { const x = lerp(-(length - 1.1), length - 1.1, i / 39); return V(x, yc(x), 0); });
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.025, 6), matte('#fff0d0'), decor);
    // Little bulbs between photos
    for (let i = 0; i < n * 7; i++) {
      const x = lerp(-(length - 1.6), length - 1.6, (i + 0.5) / (n * 7));
      if (PHOTOS.some((_, k) => Math.abs(photoX(k) - x) < 1.5)) continue;
      mesh(sphere(0.085, 14), new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffb648', emissiveIntensity: 1.7 }), decor, x, yc(x) - 0.13, 0).castShadow = false;
    }

    PHOTOS.forEach((f, i) => {
      const x = photoX(i), g = group(this.root, x, yc(x), 0.02);
      mesh(box(2.75, 3.25, 0.05, 0.02), matte('#fffaf0', { rim: 0.1 }), g, 0, -1.72, 0);
      const mat = new THREE.MeshBasicMaterial({ map: canvas(SIDE, SIDE, (c, w) => illustration(c, i, w)), toneMapped: false });
      const photo = mesh(new THREE.PlaneGeometry(2.45, 2.45), mat, g, 0, -1.48, 0.032); photo.castShadow = false;
      const caption = mesh(new THREE.PlaneGeometry(2.45, 0.5), new THREE.MeshBasicMaterial({ transparent: true, map: canvas(980, 200, (c, w, h) => { c.fillStyle = '#1f2656'; write(c, f.caption, w / 2, h / 2, w * 0.92, 92); }) }), g, 0, -3.0, 0.032);
      caption.castShadow = false;
      if (f.src) pendingTextures.push(squarePhoto(f.src, i, SIDE).then((cv) => { (mat.map as THREE.CanvasTexture).image = cv; mat.map!.needsUpdate = true; }));
      const cv = document.createElement('canvas'); cv.width = cv.height = SIDE;
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
      const fogMaterial = new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, opacity: 0 });
      const fog = mesh(new THREE.PlaneGeometry(2.45, 2.45), fogMaterial, g, 0, -1.48, 0.045); fog.castShadow = fog.receiveShadow = false; fog.visible = false;
      this.fogs.push({ c: cv.getContext('2d')!, tx, fogMaterial, fog, placed: false });
      // Screenshots of an app: two hanging phones instead of the photo
      f.screens?.slice(0, 2).forEach((src, k) => {
        if (!k) { g.children.forEach((h) => { h.visible = false; }); }
        const phone = group(g, f.screens!.length > 1 ? (k ? 0.88 : -0.88) : 0, -1.78, 0.03); phone.rotation.z = k ? -0.035 : 0.035;
        mesh(box(1.58, 3.22, 0.1, 0.05), matte('#1b2458', { roughness: 0.4 }), phone);
        const pm = new THREE.MeshBasicMaterial({ toneMapped: false, color: '#26306b' }), face = mesh(new THREE.PlaneGeometry(1.44, 3.08), pm, phone, 0, 0, 0.053); face.castShadow = false;
        pendingTextures.push(new THREE.TextureLoader().loadAsync(asset(src)).then((tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; pm.map = tx; pm.color.set('#dfe3f5'); pm.needsUpdate = true; }));
      });
      for (const l of [-0.95, 0.95]) mesh(box(0.11, 0.36, 0.13, 0.03), matte('#e4574c'), g, l, -0.12, 0.02);
      this.polaroids.push(g);
    });
    rnd();
    this.he.root.scale.setScalar(0.95); this.root.add(this.he.root, this.she.root);
  }

  fogUp(i: number, tiles: { r: Rect; color: string; name?: string }[]) {
    const n = this.fogs[i]; n.c.clearRect(0, 0, SIDE, SIDE);
    for (const q of tiles) paintFog(n.c, q.r, SIDE, q.color, q.name);
    n.tx.needsUpdate = true; n.placed = true; n.fog.visible = true; n.fogMaterial.opacity = 1;
  }
  repaint(i: number, q: { r: Rect; color: string; name?: string }) { const n = this.fogs[i]; clearTile(n.c, q.r, SIDE); paintFog(n.c, q.r, SIDE, q.color, q.name); n.tx.needsUpdate = true; }
  wipe(i: number, r: Rect, pts: number[]) { wipeStroke(this.fogs[i].c, r, SIDE, pts); this.fogs[i].tx.needsUpdate = true; }
  clear(i: number, r: Rect) { clearTile(this.fogs[i].c, r, SIDE); this.fogs[i].tx.needsUpdate = true; }
  clearFog() { for (const n of this.fogs) n.placed = false; }
  /** Point of the photo (0..1) in world coordinates. */
  point(i: number, x: number, y: number) { return this.polaroids[i].localToWorld(V((x - 0.5) * 2.45, -1.48 + (0.5 - y) * 2.45, 0.3)); }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const activeIndex = scene === 'memories' ? m : -1;
    this.polaroids.forEach((g, i) => {
      g.rotation.x = Math.sin(t * 0.9 + i * 1.7) * 0.05;
      g.rotation.z = Math.sin(t * 0.7 + i) * 0.018;
      g.scale.setScalar(approach(g.scale.x, i === activeIndex ? 1.16 : 0.94, 4, dt));
    });
    for (const n of this.fogs) { n.fogMaterial.opacity = approach(n.fogMaterial.opacity, n.placed ? 1 : 0, 4, dt); n.fog.visible = n.fogMaterial.opacity > 0.01; }
    // They walk from photo to photo
    const goal = photoX(Math.max(0, activeIndex)) + 3.05, p = this.he.root.position;
    const before = p.x;
    if (tm < 0.05 && Math.abs(p.x - goal) > PHOTO_GAP * 1.5) p.x = goal;
    const missing = goal - p.x;
    p.x += Math.sign(missing) * Math.min(Math.abs(missing), 2.3 * dt);
    const walking = Math.abs(p.x - before) > 1e-4, dir = Math.sign(missing) || 1;
    p.y = 0.42; p.z = 1.2;
    this.she.root.position.set(p.x - 0.75, 0.42, 1.25);
    for (const q of [this.he, this.she]) {
      q.pose = walking ? 'walk' : 'watch';
      q.root.rotation.y = approach(q.root.rotation.y, walking ? dir * 1.35 : -2.5, 6, dt);
      q.update(dt, t);
    }
  }
}

// ───────────────────────── Ending: lanterns and constellation ─────────────────────────

export class Final implements World {
  root = new THREE.Group();
  private he = new Person(COUPLE.he);
  private she = new Person(COUPLE.she);
  private wishes = new Map<string, { g: THREE.Group; d: Wish; bornAt: number; mat: THREE.MeshBasicMaterial }>();
  private ornaments: THREE.Group[] = [];
  private order: string[] = [];
  private stars: THREE.Mesh[] = [];
  private stroke: THREE.Mesh;
  private rise = 0;
  /** Share of the guests who already turned on their light (0..1); null if nobody is connected. */
  lights: number | null = null;
  private litAmount = 0;
  private end: THREE.Mesh;
  private clock = 0;

  constructor() {
    this.root.add(island(6.4, 41, { grass: '#4f7a5e', grass2: '#3d6457', soil: '#5a4460', hill: 1.0 }));
    grass(this.root, 6.4, 260, 44, 1.0, [], '#5b8a66');
    flowers(this.root, 6.2, 36, 45, ['#b9ccff', '#fff3d6', '#c3a8f5'], 1.0, [[0, 1, 1.5]]);
    const a = rainTree(33, 4.6, 2.7, ['#3f6b56', '#4f7f62', '#355c50']); a.position.set(-3.1, 0.6, -1.4); this.root.add(a);
    const tr = mesh(new THREE.CapsuleGeometry(0.24, 1.5, 8, 18), matte('#7b4f3c'), this.root, 0, 1.18, 0.75); tr.rotation.z = Math.PI / 2;
    this.he.root.position.set(-0.36, 0.88, 0.85); this.she.root.position.set(0.36, 0.88, 0.85);
    this.he.pose = this.she.pose = 'sitting'; this.he.headTurn = 0.35; this.she.headTurn = -0.35;
    this.root.add(this.he.root, this.she.root);
    const rnd = randomizer(8);
    for (let i = 0; i < 22; i++) {
      const g = lantern(null).g; g.userData = { x: (rnd() - 0.5) * 34, z: -9 - rnd() * 16, f: rnd(), v: 0.6 + rnd() * 0.6 };
      g.scale.setScalar(0.6 + rnd() * 0.5); this.root.add(g); this.ornaments.push(g);
    }
    // Heart-shaped constellation
    const sg = extrude(starShape(0.5), 0.05, 0.03), pts: THREE.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const q = (i / 16) * Math.PI * 2, x = 16 * Math.sin(q) ** 3, y = 13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q);
      const p = V(x * 0.21, 12.2 + y * 0.21, -7); pts.push(p);
      const s = mesh(sg, new THREE.MeshStandardMaterial({ color: '#ffe9b8', emissive: '#ffc766', emissiveIntensity: 3.2 }), this.root, p.x, p.y, p.z); s.castShadow = false;
      this.stars.push(s);
    }
    this.stroke = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.2), 260, 0.022, 5, true), new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0.75, fog: false }), this.root);
    this.stroke.castShadow = false;
    this.end = mesh(new THREE.PlaneGeometry(5.2, 1.7), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false, map: canvas(1024, 335, (c, w, h) => { c.fillStyle = '#fff1d0'; write(c, STAGE_TEXT.toBeContinued, w / 2, h / 2, w * 0.95, 190); }) }), this.root, 0, 12.35, -7);
    this.end.castShadow = false;
    // The trophy of the rematch they have yet to play
    const gold = matte('#ffd166', { roughness: 0.3, metalness: 0.55, emissive: '#7a5a10', emissiveIntensity: 0.35 });
    mesh(new THREE.CylinderGeometry(0.34, 0.16, 0.46, 24), gold, this.cup, 0, 0.5, 0); mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 12), gold, this.cup, 0, 0.16, 0); mesh(box(0.44, 0.14, 0.44, 0.05), gold, this.cup);
    for (const l of [-1, 1]) mesh(new THREE.TorusGeometry(0.14, 0.035, 10, 24), gold, this.cup, l * 0.33, 0.55, 0);
    this.root.add(this.cup);
  }
  private cup = new THREE.Group();

  putWishes(list: Wish[]) {
    const aliveIds = new Set(list.map((d) => d.id));
    for (const [id, l] of this.wishes) if (!aliveIds.has(id)) { this.root.remove(l.g); l.mat.map?.dispose(); this.wishes.delete(id); }
    this.order = this.order.filter((i) => aliveIds.has(i));
    for (const d of list) {
      const already = this.wishes.get(d.id);
      if (already && already.d.text === d.text) continue;
      if (already) this.root.remove(already.g);
      const l = lantern(d);
      this.root.add(l.g);
      this.wishes.set(d.id, { ...l, d, bornAt: this.clock });
      if (!already) this.order.push(d.id);
    }
  }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    this.clock = t;
    const at = scene === 'final';
    this.rise = approach(this.rise, at && m >= 1 ? 1 : 0, 0.5, dt);
    const post = at && m >= 5; this.he.pose = this.she.pose = 'sitting';
    // After the credits the trophy appears, both look at it, and then at each other
    const looking = post && tm < 4.5;
    this.he.headTurn = post ? (looking ? 0.3 : 0.85) : 0.35; this.she.headTurn = post ? (looking ? -0.3 : -0.85) : -0.35;
    this.cup.visible = post; this.cup.position.set(0, 2.25 + bounce(segment(tm, 1.2, 0.9)) * 0.45 + Math.sin(t * 2) * 0.03, 0.9); this.cup.scale.setScalar(Math.max(0.001, bounce(segment(tm, 1.2, 0.9)) * 0.75)); this.cup.rotation.y = t * 0.8;
    this.he.update(dt, t); this.she.update(dt, t + 0.7);

    // The wishes line up in an arc; when moving forward, they rise
    const n = this.order.length;
    const perRow = Math.min(6, Math.max(1, n));
    this.order.forEach((id, i) => {
      const l = this.wishes.get(id)!, row = Math.floor(i / perRow), inRow = Math.min(perRow, n - row * perRow), c = (i % perRow) - (inRow - 1) / 2;
      const growth = bounce(segment(t - l.bornAt, 0, 0.9)), u = this.rise;
      const x = c * 2.35, y = 4.35 + row * 2.15 - Math.abs(c) * 0.12;
      // At the top they surround the constellation, half on each side, without covering the center
      const side = i % 2 ? 1 : -1, k = Math.floor(i / 2), perSide = Math.ceil(n / 2), angle = perSide > 1 ? (k / (perSide - 1) - 0.5) * 1.9 : 0;
      const ux = side * (Math.cos(angle) * 3.4 + 4.6 + (k % 2) * 1.5), uy = 11.4 + Math.sin(angle) * 3.6;
      l.g.position.set(lerp(x, ux, u), lerp(lerp(1.4, y, growth), uy, u) + Math.sin(t * 0.9 + i) * 0.1, lerp(1.1 - row * 0.6, -6, u));
      l.g.rotation.set(0, Math.sin(t * 0.5 + i) * 0.12, Math.sin(t * 0.8 + i * 2) * 0.035);
      l.g.scale.setScalar(Math.max(0.001, growth) * lerp(1, 0.85, u));
    });
    for (const g of this.ornaments) {
      const { x, z, f, v } = g.userData, c = (t * 0.028 * v + f) % 1;
      g.position.set(x + Math.sin(t * 0.3 + f * 9) * 0.6, -6 + c * 30, z);
      g.visible = at;
    }
    // The heart lights up with people's lights
    const part = !at || m < 2 ? 0 : m >= 3 ? 1 : this.lights ?? segment(tm, 3, 6);
    this.litAmount = approach(this.litAmount, part, 1.8, dt);
    this.stars.forEach((s, i) => {
      const q = s.userData.q = approach(s.userData.q ?? 0, this.litAmount * 16.4 > i + 0.3 ? 1 : 0, 5, dt);
      s.scale.setScalar(Math.max(0.001, q * (1 + Math.sin(t * 2 + i) * 0.12))); s.rotation.z = Math.sin(t + i) * 0.3;
    });
    const g = this.stroke.geometry, total = g.index!.count;
    g.setDrawRange(0, Math.floor((total * Math.min(1, this.litAmount * 1.01)) / 30) * 30); this.stroke.visible = this.litAmount > 0.01;
    const credits = at && m >= 3 && m < 5;
    (this.end.material as THREE.MeshBasicMaterial).opacity = credits ? smooth(segment(tm, 1.4, 1.4)) : 0;
    this.end.visible = credits;
  }
}

function lantern(d: Wish | null) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    toneMapped: false, fog: false,
    map: canvas(d ? 640 : 64, d ? 560 : 56, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f79a4e'); gr.addColorStop(0.55, '#ffc56e'); gr.addColorStop(1, '#ffeab0');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      if (!d) return;
      c.fillStyle = '#5a2a1c'; write(c, d.text, w / 2, h * 0.42, w * 0.86, 78, 4);
      c.font = '700 50px "Figtree Variable"'; c.fillText(d.name, w / 2, h * 0.87, w * 0.8);
    }),
  });
  const w = 1.95, h = 1.7;
  const geo = new THREE.CylinderGeometry(0.5, 0.42, 1, 4, 1, true); geo.rotateY(Math.PI / 4);
  const side = new THREE.MeshBasicMaterial({ color: '#f3a65a', side: THREE.DoubleSide, toneMapped: false, fog: false });
  if (d) {
    const m = mesh(new THREE.PlaneGeometry(w, h), mat, g, 0, 0, 0.36);
    m.castShadow = m.receiveShadow = false;
    const c = mesh(box(w + 0.06, h + 0.04, 0.68, 0.1), side, g); c.castShadow = false;
  } else { const c = mesh(geo, mat, g); c.scale.set(1, 1.15, 1); c.castShadow = false; }
  const frame = matte('#a8553c');
  if (d) { mesh(box(w * 0.8, 0.07, 0.56, 0.03), frame, g, 0, -h / 2 - 0.04, 0); mesh(box(w * 0.8, 0.07, 0.56, 0.03), frame, g, 0, h / 2 + 0.04, 0); }
  return { g, mat };
}
