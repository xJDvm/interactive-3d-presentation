import { THREE, mesh, group, matte, clamp, approach, bounce, segment } from './base';
import { Person } from './person';
import { island, grass } from './props';
import { Confetti, extra, furniture, Sign } from './extras';
import { timing } from './timing';
import type { World } from './worlds';
import { outfits } from '../../content/story';
import { STAGE_TEXT } from '../../content/ui-text';

const record = (r: number, c: string, p: THREE.Object3D, x: number, y = 0) => { const m = mesh(new THREE.CylinderGeometry(r, r, 0.09, 30), matte(c), p, x, y, 0); m.rotation.z = Math.PI / 2; return m; };

/** Shots: 0 very serious in front of the mirror, 1 the set with taps, 2 days go by and they keep going. */
export class Gym implements World {
  root = new THREE.Group();
  amount = 0;
  /** Repetitions done by the room. */
  count = 0;
  private he = new Person(outfits('gym').he);
  private she = new Person(outfits('gym').she);
  private other = new Person(extra(5));
  private bar = group(this.root);
  private dropped: THREE.Group[] = [];
  private poster = new Sign(4.3, 1.0);
  private effort = 0;
  /** How much the room is helping; with no phones, null. */
  strength: number | null = null;
  private phase = 0;
  private confetti = new Confetti(120, 11, 7);

  constructor() {
    const s = island(5.4, 74, { grass: '#6f8fc0', grass2: '#4f6ba4', soil: '#4c5590', hill: 0.1 }); s.scale.x = 1.25; this.root.add(s); grass(this.root, 5.2, 60, 75, 0.1, [[0, 0, 4.4]], '#7f9ad0');
    const g = group(this.root, 0, 0.14, 0);
    furniture(10, 0.12, 5.4, '#2b3566', g, 0, 0, -0.1, 0.05);
    for (let i = 0; i < 6; i++) furniture(1.6, 0.02, 2.4, i % 2 ? '#35417a' : '#3d4a88', g, -4.1 + i * 1.64, 0.07, 0.9, 0.01);
    // Wall with a mirror and a light bar
    furniture(10, 4.7, 0.18, '#26306b', g, 0, 2.3, -2.6, 0.1);
    mesh(new THREE.PlaneGeometry(9.2, 2.5), new THREE.MeshStandardMaterial({ color: '#7fa6d8', roughness: 0.12, metalness: 0.55 }), g, 0, 1.65, -2.5).castShadow = false;
    for (const [x, w] of [[-3.2, 0.5], [-2.4, 0.16], [2.6, 0.5], [3.4, 0.16]]) { const b = mesh(new THREE.PlaneGeometry(w, 3), new THREE.MeshBasicMaterial({ color: '#dcecff', transparent: true, opacity: 0.13 }), g, x, 1.65, -2.49); b.rotation.z = -0.5; b.scale.y = 0.78; b.castShadow = false; }
    mesh(new THREE.BoxGeometry(8.6, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffc766', emissiveIntensity: 1.9 }), g, 0, 3.08, -2.46).castShadow = false;
    this.poster.mesh.position.set(0, 3.78, -2.48); g.add(this.poster.mesh);
    // Dumbbell rack
    for (const y of [0.45, 0.95]) { furniture(2.5, 0.09, 0.5, '#1f2656', g, 3.4, y, -1.9); for (let i = 0; i < 4; i++) { const m = group(g, 2.5 + i * 0.6, y + 0.17, -1.9); m.rotation.y = Math.PI / 2; this.dumbbell(m, 0.75 + i * 0.07, ['#f0a63a', '#5cc8d7', '#e4574c', '#c8e06b'][i]); } }
    // Bench
    furniture(1.7, 0.14, 0.5, '#e4574c', g, -3.5, 0.55, -1.5, 0.07); for (const x of [-4.1, -2.9]) furniture(0.1, 0.5, 0.4, '#1f2656', g, x, 0.27, -1.5);
    // The ones that fall to the floor in the first shot
    for (let i = 0; i < 2; i++) { const m = group(this.root, -0.45 + i * 0.95, 0.4, 2.2); this.dumbbell(m, 1.15, i ? '#5cc8d7' : '#f0a63a'); this.dropped.push(m); }
    this.he.root.position.set(-1.25, 0.2, 0.5); this.she.root.position.set(1.25, 0.2, 0.5); this.other.root.position.set(-3.7, 0.2, -0.4); this.other.root.rotation.y = 0.7;
    this.root.add(this.he.root, this.she.root, this.other.root, this.confetti.root);
    const stick = mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.9, 12), new THREE.MeshStandardMaterial({ color: '#cfd6e2', metalness: 0.5, roughness: 0.3 }), this.bar); stick.rotation.z = Math.PI / 2;
    for (const l of [-1, 1]) { record(0.3, '#e4574c', this.bar, l * 0.72); record(0.22, '#ffd166', this.bar, l * 0.83); }
    this.he.root.add(this.bar);
    for (const i of [0, 1]) { const m = group(this.she.root); this.dumbbell(m, 0.62, '#5cc8d7'); this.dumbbells.push(m); }
  }
  private dumbbells: THREE.Group[] = [];
  private dumbbell(p: THREE.Object3D, k: number, c: string) {
    const g = group(p); g.scale.setScalar(k); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 12), matte('#cfd6e2'), g).rotation.z = Math.PI / 2; for (const l of [-1, 1]) { record(0.16, c, g, l * 0.2); record(0.12, c, g, l * 0.28); }
  }
  addPush(n: number) { this.count += n; }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const k = scene === 'gym' ? m : 0; if (k === 0) this.count = 0;
    this.effort = this.strength ?? 0.25;
    const speed = k === 1 ? 0.02 + this.effort * 1.5 : k === 2 ? 1.1 : 0; this.phase += dt * speed;
    const lift = (d: number) => 0.5 - 0.5 * Math.cos((this.phase + d) * Math.PI * 2), end = k === 2 && tm > timing.at(0.6);
    this.he.pose = end ? 'celebrate' : k ? 'dumbbells' : 'still'; this.she.pose = end ? 'celebrate' : k ? 'squat' : 'still';
    this.he.sting = lift(0); this.she.sting = lift(0.35);
    this.he.headTurn = k === 0 ? 0.55 * segment(tm, timing.at(0.55), 0.5) : 0.15; this.she.headTurn = k === 0 ? -0.55 * segment(tm, timing.at(0.55), 0.5) : -0.15;
    this.other.pose = k === 1 ? 'celebrate' : 'watch'; this.other.headTurn = 0.3;
    // They tremble when the bar gets heavy
    const strain = k === 1 ? Math.sin(t * 45) * 0.012 * this.he.sting : 0; this.he.root.rotation.z = strain;
    for (const [p, d] of [[this.he, 0], [this.she, 0.5], [this.other, 1]] as const) p.update(dt, t + d);
    const a = this.he.hand(0), b = this.he.hand(1); this.bar.visible = !!k && !end; this.bar.position.copy(a.add(b).multiplyScalar(0.5)); this.bar.position.z += 0.06;
    this.dumbbells.forEach((q, i) => { q.visible = !!k && !end; q.position.copy(this.she.hand(i as 0 | 1)); });
    this.dropped.forEach((c, i) => { const q = Math.max(0, tm - 0.5 - i * 0.35), y = k ? 0.42 : 0.42 + Math.abs(Math.cos(Math.min(q, 1.6) * 5.2)) * 2.4 * Math.exp(-q * 3.2) * (q < 1.6 ? 1 : 0); c.position.y = y; c.rotation.set(0, 0.35 - i * 0.8, clamp(1 - q, 0, 1) * 0.5 * (k ? 0 : 1)); });
    if (k === 0) this.poster.put(STAGE_TEXT.noExcuses);
    else if (k === 1) this.poster.put(this.count ? STAGE_TEXT.repetitions(this.count) : STAGE_TEXT.letsTrain);
    else this.poster.put(end ? STAGE_TEXT.todayToo : STAGE_TEXT.days[Math.floor(tm / 0.42) % 7]);
    this.poster.mesh.scale.setScalar(approach(this.poster.mesh.scale.x, 1 + (k === 1 ? this.effort * 0.08 : end ? 0.12 * bounce(segment(tm, timing.at(0.6), 0.5)) : 0), 9, dt));
    this.confetti.active = approach(this.confetti.active, end || (k === 1 && this.amount >= 1) ? 1 : 0, 2, dt); this.confetti.update(dt, t);
  }
}
