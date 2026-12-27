import { THREE, V, mesh, group, matte, sphere, canvas, write, lerp, approach, segment, bounce } from './base';
import { Person } from './person';
import { Burst, flowers, island, grass, rainTree } from './props';
import { Confetti, extra, garland, furniture, Sign } from './extras';
import { timing } from './timing';
import type { World } from './worlds';
import { MATCHMAKERS, outfits } from '../../content/story';

const RB = 0.085, MX = 1.75, MZ = 0.9, POCKETS = [-1, 0, 1].flatMap((x) => [-1, 1].map((z) => [x * MX, z * MZ]));

/** A real pool table: the balls collide, bounce and drop into the pockets. */
export class Pool implements World {
  root = new THREE.Group();
  onCrash?: () => void;
  private people: Person[];
  private balls: { m: THREE.Mesh; x: number; z: number; vx: number; vz: number; drop: number }[] = [];
  private cue: THREE.Group;
  private shot = false;
  private previous = 9;
  private burst = new Burst(10);

  constructor() {
    this.root.add(island(5, 71, { grass: '#6f8fc0', grass2: '#4f6ba4', soil: '#4c5590', hill: 0.2 })); grass(this.root, 4.9, 90, 72, 0.2, [[0, 0, 2.6]], '#7f9ad0');
    const g = group(this.root, 0, 0.18, 0), wood = '#7b4a35';
    for (const x of [-1, 1]) for (const z of [-1, 1]) furniture(0.24, 0.85, 0.24, wood, g, x * 1.55, 0.42, z * 0.72, 0.07);
    furniture(MX * 2 + 0.5, 0.3, MZ * 2 + 0.5, wood, g, 0, 0.88, 0, 0.12); furniture(MX * 2, 0.05, MZ * 2, '#2f8f86', g, 0, 1.035, 0, 0.01);
    for (const z of [-1, 1]) for (const x of [-1, 1]) furniture(MX - 0.3, 0.13, 0.12, '#25756e', g, x * MX / 2, 1.09, z * (MZ + 0.05), 0.05);
    for (const x of [-1, 1]) furniture(0.12, 0.13, MZ * 2 - 0.34, '#25756e', g, x * (MX + 0.05), 1.09, 0, 0.05);
    for (const [x, z] of POCKETS) mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 22), matte('#17171f'), g, x, 1.055, z).castShadow = false;
    // Low lamp, as in the movies
    furniture(2.3, 0.1, 0.5, '#26306b', g, 0, 3.75, 0); const light = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffc766', emissiveIntensity: 2 });
    mesh(new THREE.BoxGeometry(2.1, 0.03, 0.36), light, g, 0, 3.69, 0).castShadow = false; for (const x of [-0.9, 0.9]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 3, 6), matte('#26306b'), g, x, 5.3, 0);
    const col = ['#ffd166', '#4f7fc0', '#e4574c', '#8a6bbd', '#f0915c', '#5fa56a', '#a8493c', '#26262e'];
    for (let i = 0; i < 16; i++) {
      const mt = i ? new THREE.MeshStandardMaterial({ roughness: 0.22, map: canvas(256, 128, (c, w, h) => { const k = col[(i - 1) % 8]; c.fillStyle = i > 8 ? '#fff8ea' : k; c.fillRect(0, 0, w, h); if (i > 8) { c.fillStyle = k; c.fillRect(0, h * 0.28, w, h * 0.44); } for (const x of [w / 4, (3 * w) / 4]) { c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(x, h / 2, 21, 0, 7); c.fill(); c.fillStyle = '#22222a'; write(c, String(i), x, h / 2 + 2, 34, 28, 1, 'Figtree Variable'); } }) }) : new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.2 });
      this.balls.push({ m: mesh(sphere(RB, 24), mt, g), x: 0, z: 0, vx: 0, vz: 0, drop: 0 });
    }
    this.people = [outfits('casual').he, outfits('casual').she, MATCHMAKERS.he, MATCHMAKERS.she].map((a) => new Person(a));
    ([[-3.0, 0.25, 1.5], [-2.35, -1.75, 0.8], [2.35, -1.75, -0.6], [3.1, -0.5, -1.3]] as const).forEach(([x, z, r], i) => { const p = this.people[i]; p.root.position.set(x, 0.18, z); p.root.rotation.y = r; this.root.add(p.root); });
    this.cue = group(g); const stick = mesh(new THREE.CylinderGeometry(0.014, 0.032, 2.1, 12), matte('#dcae78'), this.cue, -1.12, 0.13, 0); stick.rotation.z = -Math.PI / 2 + 0.12;
    this.root.add(this.burst.root); this.burst.root.position.set(-2.7, 1.9, -0.7); this.burst.root.scale.setScalar(0.6);
    this.rack();
  }
  private rack() {
    this.shot = false; let k = 1;
    this.balls.forEach((b) => Object.assign(b, { vx: 0, vz: 0, drop: 0 })); Object.assign(this.balls[0], { x: -1.05, z: 0.03 });
    for (let f = 0; f < 5; f++) for (let c = 0; c <= f; c++) Object.assign(this.balls[k++], { x: 0.55 + f * RB * 1.76, z: (c - f / 2) * RB * 2.03 });
  }
  private physics(dt: number) {
    const B = this.balls, n = 6, h = dt / n; let crash = false;
    for (let s = 0; s < n; s++) {
      for (const b of B) {
        if (b.drop) continue;
        b.x += b.vx * h; b.z += b.vz * h; const v = Math.hypot(b.vx, b.vz), f = Math.max(0, 1 - (0.55 * h) / Math.max(v, 1e-4) - 0.28 * h); b.vx *= f; b.vz *= f;
        if (POCKETS.some(([x, z]) => Math.hypot(b.x - x, b.z - z) < 0.14) && b !== B[0]) { b.drop = 0.001; continue; }
        if (Math.abs(b.x) > MX - RB) { b.x = Math.sign(b.x) * (MX - RB); b.vx *= -0.8; } if (Math.abs(b.z) > MZ - RB) { b.z = Math.sign(b.z) * (MZ - RB); b.vz *= -0.8; }
      }
      for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) {
        const a = B[i], b = B[j]; if (a.drop || b.drop) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= RB * 2 || d < 1e-6) continue;
        const nx = dx / d, nz = dz / d, rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, x = (RB * 2 - d) / 2; a.x -= nx * x; a.z -= nz * x; b.x += nx * x; b.z += nz * x;
        if (rel > 0) { a.vx -= rel * nx * 0.96; a.vz -= rel * nz * 0.96; b.vx += rel * nx * 0.96; b.vz += rel * nz * 0.96; if (rel > 0.35) crash = true; }
      }
    }
    if (crash) this.onCrash?.();
  }
  update(dt: number, t: number, scene: string, _m: number, tm: number) {
    const at = scene === 'pool', breakAt = Math.max(2.4, timing.at(0.28));
    if (at && tm < this.previous) this.rack(); this.previous = at ? tm : 9;
    if (at && !this.shot && tm > breakAt) { this.shot = true; Object.assign(this.balls[0], { vx: 6.4, vz: -0.12 }); this.onCrash?.(); }
    if (this.shot) this.physics(Math.min(dt, 0.05));
    for (const b of this.balls) { if (b.drop) b.drop = Math.min(1, b.drop + dt * 4); b.m.position.set(b.x, 1.06 + RB - b.drop * 0.3, b.z); b.m.rotation.set(b.z / RB, 0, -b.x / RB); b.m.visible = b.drop < 1; }
    const q = tm - breakAt, thrust = q < 0 ? -0.22 * (0.5 - 0.5 * Math.cos(Math.max(0, tm - 0.8) * 4)) : 0.12 - Math.min(1, Math.max(0, q - 0.4)) * 1.4;
    this.cue.position.set(-1.17 + thrust, 1.06, 0.03); this.cue.visible = q < 1.4;
    const [he, she, d, a] = this.people, party = at && tm > timing.at(0.55);
    he.pose = party ? 'celebrate' : 'hands'; she.pose = party ? 'celebrate' : 'watch'; d.pose = party ? 'watch' : 'still'; a.pose = party ? 'wave' : 'still';
    he.headTurn = party ? 0.5 : 0; she.headTurn = party ? -0.6 : 0;
    this.people.forEach((p, i) => p.update(dt, t + i)); this.burst.active = approach(this.burst.active, party ? 1 : 0, 2, dt); this.burst.update(t);
  }
}

const FAMILY = 8, chairX = (i: number) => -6.3 + i * 1.18, HIS_X = 5.1;
/** Shots: 0 the arrival, 1 everyone turns around and the room sends support, 2 they accept him. */
export class Family implements World {
  root = new THREE.Group();
  /** 0..1 from the room's reactions. */
  support = 0;
  private people: Person[] = [];
  private he = new Person(outfits('outing').he);
  private she = new Person(outfits('outing').she);
  private doubts: THREE.Mesh[] = [];
  private lights: THREE.MeshStandardMaterial[] = [];
  private food: THREE.Group[] = [];
  private size = 0.74;
  private confetti = new Confetti(120, 14, 7);

  constructor() {
    const s = island(6, 81, { grass: '#5a78ac', grass2: '#425d92', soil: '#4c5590', hill: 0.15 }); s.scale.set(1.45, 1, 0.85); this.root.add(s);
    const decor = group(this.root); for (const x of [-7.6, 7.6]) { const a = rainTree(83 + x, 5, 2.3, ['#4d70a4', '#5f86b8', '#7199c8']); a.position.set(x, 0, -2.6); decor.add(a); }
    for (const x of [-5, 0, 5]) flowers(group(decor, x, 0, 2.6), 1.7, 9, 85 + x, ['#ffd166', '#fff3d6', '#9fc4ff'], 0.05);
    // Table with a tablecloth
    furniture(13.6, 0.12, 1.5, '#fff1d6', this.root, -0.5, 1.02, 0.55, 0.05); furniture(13.5, 0.4, 1.42, '#c9604f', this.root, -0.5, 0.8, 0.55, 0.04);
    for (let i = 0; i < 9; i++) for (const z of [-1, 1]) furniture(0.14, 0.85, 0.14, '#7b4a35', this.root, -6.9 + i * 1.6, 0.42, 0.55 + z * 0.55);
    const chair = (x: number) => { furniture(0.86, 1.75, 0.12, '#7b4a35', this.root, x, 1.0, -0.85, 0.1); furniture(0.86, 0.12, 0.72, '#93603f', this.root, x, 0.62, -0.52); };
    for (let i = 0; i < FAMILY; i++) {
      const p = new Person(extra(20 + i * 3)), x = chairX(i); chair(x); p.root.position.set(x, 0.42, -0.45); p.root.scale.setScalar(1.08); p.pose = 'sitting'; this.root.add(p.root); this.people.push(p);
      const d = new Sign(0.7, 0.8, '#ffd98a'); d.put('?'); d.mesh.position.set(x + 0.42, 2.75, -0.2); this.root.add(d.mesh); this.doubts.push(d.mesh);
    }
    for (const [p, x] of [[this.she, 3.6], [this.he, HIS_X]] as const) { chair(x); p.root.position.set(x, 0.42, -0.45); p.pose = 'sitting'; this.root.add(p.root); }
    // The food arrives once he is part of the family
    const clay = matte('#c8875a'), arepa = matte('#f4d9a0');
    for (let i = 0; i < 10; i++) {
      const g = group(this.root, -6.3 + i * 1.28, 1.08, 0.6 + (i % 2) * 0.22); mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.07, 26), clay, g, 0, 0.035, 0);
      if (i % 2) for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.075, 22), arepa, g, Math.cos(k * 2.1) * 0.15, 0.11 + k * 0.02, Math.sin(k * 2.1) * 0.13);
      else for (let k = 0; k < 2; k++) { furniture(0.46, 0.13, 0.2, '#5f8f4c', g, 0, 0.13 + k * 0.13, (k - 0.5) * 0.09, 0.05); mesh(new THREE.TorusGeometry(0.1, 0.009, 6, 20), matte('#fff1d6'), g, (k - 0.5) * 0.12, 0.14 + k * 0.13, (k - 0.5) * 0.09).rotation.y = Math.PI / 2; }
      this.food.push(g);
    }
    for (const [a, b] of [[-7.4, 0], [0, 7.4]]) this.lights.push(garland(this.root, V(a, 5.0, -1.4), V(b, 5.0, -1.4), 12, 0.5));
    this.root.add(this.confetti.root);
  }
  animate(n: number) { this.support = Math.min(1, this.support + n); }
  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const at = scene === 'family', k = at ? m : 0; if (k === 0 || (k === 1 && tm < 0.1)) this.support = 0;
    const spin = k === 1 ? timing.at(0.3) : 0, looking = k >= 1 && tm > spin, good = k === 2 || this.support >= 1;
    this.people.forEach((p, i) => {
      const far = 1 - i / FAMILY; p.headTurn = approach(p.headTurn, looking && !(k === 2) ? 0.95 + far * 0.12 : Math.sin(t * 0.6 + i) * 0.3, 9, dt);
      p.root.rotation.y = approach(p.root.rotation.y, looking && k === 1 ? 0.5 : 0, 9, dt); p.pose = k === 2 && tm > 0.8 ? 'celebrate' : 'sitting'; p.root.position.y = k === 2 && tm > 0.8 ? 0.5 : 0.42; p.update(dt, t + i * 1.3);
      const q = k === 1 ? bounce(segment(tm, spin + 0.5 + i * 0.12, 0.5)) * (good ? 0 : 1) : 0; this.doubts[i].scale.setScalar(Math.max(0.001, approach(this.doubts[i].scale.x, q, 12, dt))); this.doubts[i].rotation.z = Math.sin(t * 3 + i) * 0.12;
    });
    // He shrinks with fright and grows with the support
    this.size = approach(this.size, k === 0 ? 1 : k === 2 ? 1.12 : looking ? lerp(0.62, 1.05, this.support) : 1, 4, dt); this.he.root.scale.setScalar(this.size);
    const fright = k === 1 && looking ? 1 - this.support : 0; this.he.root.position.x = HIS_X + Math.sin(t * 38) * 0.018 * fright; this.he.root.position.y = lerp(0.42, 0.66, segment(1 - this.size, 0, 0.38));
    this.he.headTurn = k === 1 ? Math.sin(t * 2.2) * 0.5 * fright - 0.3 : -0.5; this.she.headTurn = k === 0 ? Math.sin(t) * 0.4 : 0.6;
    this.he.pose = k === 2 && tm > 1 ? 'wave' : 'sitting'; this.she.pose = k === 2 && tm > 1 ? 'celebrate' : 'sitting'; this.he.update(dt, t); this.she.update(dt, t + 0.6);
    this.food.forEach((g, i) => { const q = k === 2 ? bounce(segment(tm, 0.5 + i * 0.1, 0.5)) : 0; g.visible = q > 0.01; g.scale.setScalar(Math.max(0.001, q)); });
    const glow = k === 2 ? 2.2 : k === 1 ? this.support * 2.2 : 0.15; for (const l of this.lights) l.emissiveIntensity = approach(l.emissiveIntensity, glow, 3, dt);
    this.confetti.active = approach(this.confetti.active, k === 2 && tm > 1 ? 1 : 0, 2, dt); this.confetti.update(dt, t);
  }
}
