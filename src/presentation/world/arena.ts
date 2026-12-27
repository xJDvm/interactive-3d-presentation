import { THREE, V, mesh, group, matte, box, sphere, extrude, starShape, randomizer, clamp, lerp, bounce, approach } from './base';
import { island, grass } from './props';
import { Confetti, garland, furniture, spotlightCone } from './extras';
import type { World } from './worlds';

export interface Competitor { id: string; color: string; /** 0..1 */ height: number; wins: boolean }
const BASE = 0.5, HEIGHT = 4.3;

/** The minigame arena: each firefly rides a tower that grows with its points. Shots: 0-1 stars, 2-3 reflexes, 4-5 podium, 6-7 portraits. */
export class Arena implements World {
  root = new THREE.Group();
  people: Competitor[] = [];
  /** The podium has already said who won. */
  revealed = false;
  private towers = new Map<string, { g: THREE.Group; body: THREE.Mesh; crown: THREE.Group; x: number; h: number; c: number }>();
  private stars: { m: THREE.Mesh; x: number; v: number; f: number }[] = [];
  private confetti = new Confetti(170, 15, 9.5);
  private bulbs = [spotlightCone(), spotlightCone('#cfe0ff')];
  private lights: THREE.MeshStandardMaterial[] = [];

  constructor() {
    const s = island(6, 91, { grass: '#7a6fb8', grass2: '#5a5399', soil: '#463f7d', hill: 0.1 }); s.scale.set(1.6, 1, 1); this.root.add(s); grass(this.root, 5.7, 70, 92, 0.1, [[0, 0, 4.9]], '#9a90d6');
    furniture(16.4, 0.3, 4.4, '#26306b', this.root, 0, 0.12, 0, 0.12); furniture(16.6, 0.1, 4.6, '#f2c25c', this.root, 0, 0.27, 0, 0.05); furniture(16.2, 0.1, 4.2, '#8e2f45', this.root, 0, 0.33, 0, 0.05);
    // Banners on both sides of the stage
    for (const x of [-8.6, 8.6]) {
      mesh(new THREE.CylinderGeometry(0.06, 0.09, 6.6, 12), matte('#d9b25a'), this.root, x, 3.2, -1.7); mesh(sphere(0.17, 16), matte('#f2c25c'), this.root, x, 6.6, -1.7);
      const f = new THREE.Shape([[-0.75, 0], [0.75, 0], [0.75, -2.7], [0, -2.1], [-0.75, -2.7]].map(([a, b]) => new THREE.Vector2(a, b)));
      mesh(extrude(f, 0.04, 0.02), matte('#8e2f45'), this.root, x * 0.915, 6.1, -1.65); mesh(extrude(starShape(0.85), 0.05, 0.02), matte('#f2c25c'), this.root, x * 0.915, 5.15, -1.58);
    }
    this.lights.push(garland(this.root, V(-8.6, 6.5, -1.7), V(0, 7.4, -1.7), 12, 0.5), garland(this.root, V(0, 7.4, -1.7), V(8.6, 6.5, -1.7), 12, 0.5));
    const r = randomizer(5), gold = matte('#ffd166', { emissive: '#ffb648', emissiveIntensity: 0.8 }), red = matte('#ff5a5a', { emissive: '#ff2a3a', emissiveIntensity: 0.7 }), geo = extrude(starShape(0.55), 0.09, 0.03);
    for (let i = 0; i < 20; i++) { const m = mesh(geo, i % 5 === 4 ? red : gold, this.root); m.castShadow = false; this.stars.push({ m, x: (r() - 0.5) * 17, v: 0.16 + r() * 0.12, f: r() }); }
    this.root.add(this.confetti.root, ...this.bulbs.map((f) => f.g));
  }

  private create(c: Competitor) {
    const g = group(this.root, 0, 0.38, 0), geo = box(1, 1, 1.25, 0.09); geo.translate(0, 0.5, 0);
    const body = mesh(geo, matte(c.color), g), crown = group(g), gold = matte('#ffcf4d', { emissive: '#ffae2a', emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.35 });
    mesh(new THREE.CylinderGeometry(0.4, 0.34, 0.24, 24, 1, true), matte('#ffcf4d', { side: THREE.DoubleSide, emissive: '#ffae2a', emissiveIntensity: 0.5 }), crown);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; mesh(new THREE.ConeGeometry(0.11, 0.3, 10), gold, crown, Math.cos(a) * 0.37, 0.25, Math.sin(a) * 0.37); mesh(sphere(0.06, 12), matte(i % 2 ? '#e4574c' : '#5cc8d7'), crown, Math.cos(a) * 0.37, 0.43, Math.sin(a) * 0.37); }
    const t = { g, body, crown, x: 0, h: BASE, c: 0 }; this.towers.set(c.id, t); return t;
  }
  /** Where that person's firefly perches. */
  spot(id: string) { const t = this.towers.get(id); return t ? V(t.x, 0.38 + t.h + 0.78, 0.3) : undefined; }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const at = scene === 'game', k = at ? m : 0, n = this.people.length, step = Math.min(2.5, 15.2 / Math.max(1, n)), podium = k === 4 || k === 5;
    for (const [id, q] of this.towers) if (!this.people.some((c) => c.id === id)) { this.root.remove(q.g); this.towers.delete(id); }
    this.people.forEach((c, i) => {
      const q = this.towers.get(c.id) ?? this.create(c), x = (i - (n - 1) / 2) * step;
      q.x = q.h === BASE && !q.g.userData.already ? x : approach(q.x, x, 4, dt); q.g.userData.already = true;
      // On the podium they all go up and down until the winner is known
      const suspense = podium && !this.revealed, goal = BASE + HEIGHT * (suspense ? 0.45 + 0.3 * Math.sin(tm * 3.1 + i * 1.9) : c.height);
      q.h = approach(q.h, goal, suspense ? 3 : 5, dt); q.g.position.x = q.x;
      q.body.scale.set(step * 0.8, q.h, 1); (q.body.material as THREE.MeshStandardMaterial).color.set(c.color);
      q.c = clamp(q.c + dt * (podium && this.revealed && c.wins ? 1.4 : -3)); q.crown.visible = q.c > 0.01;
      q.crown.position.set(0, q.h + lerp(4, 1.35, bounce(q.c)) + Math.sin(t * 2) * 0.04, 0.3); q.crown.rotation.set(0.12, t * 0.9, 0);
    });
    const raining = at && k === 0 ? 1 : 0;
    for (const e of this.stars) {
      e.f = (e.f + dt * e.v) % 1; const s = raining * Math.min(1, e.f * 8, (1 - e.f) * 8); e.m.visible = s > 0.02; if (!e.m.visible) continue;
      e.m.position.set(e.x, 9 - e.f * 8.6, -1.1); e.m.rotation.set(0, 0, t * 1.4 + e.x); e.m.scale.setScalar(s);
    }
    const g = this.people.findIndex((c) => c.wins), gx = g < 0 ? 0 : (g - (n - 1) / 2) * step;
    this.bulbs.forEach((f, i) => { const l = i ? 1 : -1, x = podium && this.revealed ? gx : Math.sin(tm * (podium ? 1.9 : 0.6) + i * 2.4) * 6; f.g.position.x = approach(f.g.position.x, x, 5, dt); f.g.position.y = 0.4; f.g.rotation.z = l * 0.16; f.strength(podium ? 1 : 0.35); });
    this.lights.forEach((l, i) => { l.emissiveIntensity = 1.4 + Math.sin(t * 2.6 + i * 1.6) * 0.7; });
    this.confetti.active = approach(this.confetti.active, podium && this.revealed && g >= 0 ? 1 : 0, 2, dt); this.confetti.update(dt, t);
  }
}
