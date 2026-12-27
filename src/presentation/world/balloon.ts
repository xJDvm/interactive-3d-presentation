import { THREE, V, mesh, group, matte, box, sphere, canvas, write, extrude, starShape, clamp, lerp, bounce, approach, smooth, segment } from './base';
import { Person } from './person';
import { house, heart3d, flowers, island, grass, rainTree } from './props';
import { planeGeometry } from './planes';
import { Confetti } from './extras';
import { timing } from './timing';
import type { World } from './worlds';
import { MILESTONES, COUPLE, type Icon } from '../../content/story';

export const MILESTONE_GAP = 11;
export const milestoneX = (i: number) => (i - (MILESTONES.length - 1) / 2) * MILESTONE_GAP;

/** Figure that stands for each important moment. All of them are about 2 units tall. */
const FIGURES: Record<Icon, () => THREE.Object3D> = {
  heart: () => { const g = new THREE.Group(), c = heart3d('#f0705c', 1.7); c.position.y = 1.15; g.add(c); return g; },
  star: () => { const g = new THREE.Group(); mesh(extrude(starShape(1.7), 0.3, 0.1), matte('#ffd166', { emissive: '#ffb648', emissiveIntensity: 0.35 }), g, 0, 1.15, 0); return g; },
  house: () => house(),
  tree: () => rainTree(77, 2.2, 1.3, ['#f2b04c', '#ffc874', '#e59a3f']),
  plane: () => {
    const g = new THREE.Group(), m = mesh(planeGeometry(), matte('#fff6e0', { side: THREE.DoubleSide }), g, 0, 1.35, 0);
    m.scale.setScalar(2.1); m.rotation.set(-0.35, 0.9, 0.2); return g;
  },
  music: () => {
    const g = new THREE.Group(), mt = matte('#7d8fe8');
    for (const x of [-0.5, 0.5]) { mesh(sphere(0.32, 22), mt, g, x - 0.18, 0.42, 0).scale.set(1.15, 0.82, 0.8); mesh(box(0.13, 1.5, 0.13, 0.05), mt, g, x + 0.1, 1.15, 0); }
    mesh(box(1.13, 0.3, 0.15, 0.05), mt, g, 0.1, 1.85, 0); return g;
  },
  cake: () => {
    const g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.65, 40), matte('#ffd9a8'), g, 0, 0.33, 0); mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.14, 40), matte('#fff6e4'), g, 0, 0.68, 0);
    mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 36), matte('#f2a07c'), g, 0, 1, 0); mesh(new THREE.CylinderGeometry(0.63, 0.63, 0.12, 36), matte('#fff6e4'), g, 0, 1.28, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283; mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8), matte(i % 2 ? '#5cc8d7' : '#e4574c'), g, Math.cos(a) * 0.38, 1.5, Math.sin(a) * 0.38);
      mesh(sphere(0.06, 10), new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffa83a', emissiveIntensity: 2 }), g, Math.cos(a) * 0.38, 1.74, Math.sin(a) * 0.38).castShadow = false;
    }
    return g;
  },
  beach: () => {
    const g = new THREE.Group(), n = 8;
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 10), matte('#fff1d6'), g, 0, 1.05, 0).rotation.z = 0.12;
    for (let i = 0; i < n; i++) mesh(new THREE.SphereGeometry(1.25, 10, 10, (i / n) * Math.PI * 2, (Math.PI * 2) / n, 0, Math.PI * 0.42), matte(i % 2 ? '#fff1d6' : '#3f9fb0', { side: THREE.DoubleSide }), g, -0.12, 1.0, 0).rotation.z = 0.12;
    mesh(sphere(0.3, 24), matte('#ff8a5c'), g, 1.05, 0.3, 0.6); return g;
  },
  gift: () => {
    const g = new THREE.Group(), ribbon = matte('#ffd166');
    mesh(box(1.35, 1.15, 1.35, 0.08), matte('#4d7fc4'), g, 0, 0.58, 0); mesh(box(1.5, 0.28, 1.5, 0.07), matte('#5f92d8'), g, 0, 1.25, 0);
    mesh(box(0.24, 1.44, 1.53, 0.03), ribbon, g, 0, 0.71, 0); mesh(box(1.53, 1.44, 0.24, 0.03), ribbon, g, 0, 0.71, 0);
    for (const l of [-1, 1]) { const o = mesh(new THREE.TorusGeometry(0.23, 0.075, 12, 26), ribbon, g, l * 0.25, 1.6, 0); o.rotation.z = l * 0.5; o.scale.y = 0.75; }
    return g;
  },
};

/** The couple travels by balloon. Each shot is a milestone; add or remove them in `MILESTONES`. */
export class BalloonJourney implements World {
  root = new THREE.Group();
  /** 0..1: how many people keep the flame alive and how high it got. A star waits at the top. */
  heat = 0;
  altitude = 0;
  private star: THREE.Mesh;
  private achievement = 0;
  private confetti = new Confetti(90, 7, 8);
  private flame: THREE.Mesh;
  private balloon = group(this.root);
  private lift = 0;
  private milestones: { fig: THREE.Object3D; poster: THREE.Group; spin: number }[] = [];
  private he = new Person(COUPLE.he);
  private she = new Person(COUPLE.she);
  private x0 = 0;
  private x = milestoneX(0);
  private previousTake = -1;

  constructor() {
    this.star = mesh(extrude(starShape(1.5), 0.2, 0.08), matte('#ffd166', { emissive: '#ffb648', emissiveIntensity: 0.4 }), this.root); this.star.castShadow = false; this.root.add(this.confetti.root);
    MILESTONES.forEach((h, i) => {
      const g = group(this.root, milestoneX(i) + 2.7, 0, 0), spin = h.icon === 'house' ? -0.2 : 0;
      g.add(island(2.5, 90 + i * 3)); grass(g, 2.5, 80, 91 + i, 0.35, [[0, -0.1, 1.1]]); flowers(g, 2.4, 18, 95 + i, ['#ffd166', '#fff3d6', '#8fc7ff'], 0.35, [[0, -0.1, 1.2]]);
      const fig = group(g, 0, 0.32, -0.1); fig.add(FIGURES[h.icon]());
      const poster = group(g, 0, -1.25, 2.75);
      // It hangs from the edge of the island, so it does not cover the figure
      for (const x of [-1.05, 1.05]) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), matte('#f0ddb8'), poster, x, 1.55, -0.03);
      mesh(box(2.9, 1.05, 0.12, 0.08), matte('#d6a06c'), poster, 0, 0.85, 0);
      const letter = mesh(new THREE.PlaneGeometry(2.75, 0.95), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvas(1100, 380, (c, w, hh) => {
        c.fillStyle = '#7a3f28'; if (h.date) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 84px "Figtree Variable"'; c.fillText(h.date, w / 2, hh * 0.19, w * 0.9); }
        c.fillStyle = '#3d2036'; write(c, h.title, w / 2, h.date ? hh * 0.66 : hh / 2, w * 0.92, h.date ? 104 : 128, 2);
      }) }), poster, 0, 0.85, 0.075); letter.castShadow = false;
      this.milestones.push({ fig, poster, spin });
    });

    // Balloon: gores of two colors
    const profile = new THREE.SplineCurve([[0.42, -2.15], [0.95, -1.45], [1.75, -0.35], [1.98, 0.55], [1.6, 1.5], [0.75, 2.08], [0.001, 2.2]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(30).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y));
    const fabric = group(this.balloon, 0, 5.1, 0), N = 12;
    for (let i = 0; i < N; i++) mesh(new THREE.LatheGeometry(profile, 6, (i / N) * Math.PI * 2, (Math.PI * 2) / N), matte(['#ffc65c', '#fff1d6', '#4f7fc0'][i % 3], { side: THREE.DoubleSide, rim: 0.45 }), fabric);
    const wicker = matte('#b87c4e'), light = matte('#dcae78');
    mesh(box(1.6, 0.8, 1.05, 0.12), wicker, this.balloon, 0, 0.42, 0); mesh(box(1.74, 0.14, 1.18, 0.06), light, this.balloon, 0, 0.84, 0);
    for (const y of [0.2, 0.5]) mesh(box(1.64, 0.05, 1.09, 0.02), light, this.balloon, 0, y, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) mesh(new THREE.TubeGeometry(new THREE.LineCurve3(V(x * 0.76, 0.85, z * 0.48), V(x * 0.34, 3.0, z * 0.3)), 1, 0.02, 5), matte('#6b4636'), this.balloon);
    this.flame = mesh(new THREE.SphereGeometry(0.2, 16, 14), new THREE.MeshBasicMaterial({ color: '#ffc05a', toneMapped: false }), this.balloon, 0, 2.85, 0); this.flame.castShadow = false;
    for (const [p, x] of [[this.he, -0.36], [this.she, 0.36]] as const) { p.root.position.set(x, 0.32, 0); p.root.scale.setScalar(0.92); this.balloon.add(p.root); }
  }

  /** Where the basket is, so the fireflies can keep it company. */
  get basket() { return this.balloon.position; }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const at = scene === 'journey', i = at ? Math.min(m, MILESTONES.length - 1) : scene === 'poll' || scene === 'final' ? MILESTONES.length - 1 : 0;
    if (at && m !== this.previousTake) {
      // When jumping from far away it does not cross the whole sky: it enters from the side
      this.x0 = Math.abs(milestoneX(i) - this.x) > MILESTONE_GAP * 1.2 || this.previousTake < 0 ? milestoneX(i) - 7 : this.x;
    }
    this.previousTake = at ? m : -1;
    const q = at ? smooth(segment(tm, 0.1, 3.4)) : 1;
    this.x = at ? lerp(this.x0, milestoneX(i), q) : milestoneX(i);
    const playing = at && this.altitude >= 0; this.lift = approach(this.lift, playing ? this.altitude * 2.1 - 0.75 : 0.2, 2.2, dt);
    const travels = Math.sin(q * Math.PI);
    this.balloon.position.set(this.x - 2.5 + Math.sin(t * 0.5) * 0.12, 0.7 + Math.sin(t * 0.9) * 0.14 + this.lift + travels * 1.1, 0.4);
    this.balloon.rotation.z = Math.sin(t * 0.8) * 0.02 - travels * 0.09;
    const f = 0.35 + this.heat * 1.1 + travels * 0.5 + Math.sin(t * 23) * 0.06;
    this.flame.scale.set(0.7 + f * 0.4, 0.8 + f * 1.5, 0.7 + f * 0.4); this.flame.position.y = 2.75 + f * 0.22;

    // The star lights up when the basket reaches its height
    this.achievement = approach(this.achievement, playing && this.altitude >= 1 ? 1 : 0, 4, dt);
    const shows = playing ? bounce(segment(tm, 3, 0.8)) : 0; this.star.visible = shows > 0.01; this.star.scale.setScalar(Math.max(0.001, shows * (0.8 + this.achievement * 0.7 + Math.sin(t * 3) * 0.04)));
    this.star.position.set(milestoneX(i) - 0.75 - this.achievement * 0.35, 3.75 + Math.sin(t * 1.3) * 0.06, 0.9); this.star.rotation.set(0, Math.sin(t * 0.9) * 0.5, this.achievement * t * 0.6); (this.star.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.35 + this.altitude * 0.4 + this.achievement * 1.4;
    this.confetti.root.position.x = milestoneX(i) - 1.5; this.confetti.active = approach(this.confetti.active, this.achievement > 0.5 ? 1 : 0, 2, dt); this.confetti.update(dt, t);
    this.milestones.forEach((h, k) => {
      const already = !at ? 1 : k < i ? 1 : k > i ? 0 : -1;
      const s = already >= 0 ? already : bounce(segment(tm, Math.max(1.6, timing.at(0.15)), 0.8)), c = already >= 0 ? already : bounce(segment(tm, Math.max(2.2, timing.at(0.3)), 0.7));
      h.fig.scale.setScalar(Math.max(0.001, s * (1 + Math.sin(t * 2 + k) * 0.015))); h.fig.rotation.y = h.spin + Math.sin(t * 0.7 + k) * 0.22 + (1 - clamp(s)) * 3;
      h.poster.scale.setScalar(Math.max(0.001, c));
    });
    this.he.pose = tm % 7 < 2.4 && at ? 'wave' : 'still'; this.she.pose = this.heat > 0.5 ? 'celebrate' : 'still';
    this.he.headTurn = 0.45; this.she.headTurn = 0.35;
    this.he.update(dt, t); this.she.update(dt, t + 0.5);
  }
}
