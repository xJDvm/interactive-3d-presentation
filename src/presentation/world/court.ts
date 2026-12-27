import { THREE, V, mesh, group, matte, sphere, lerp, approach, smooth, segment, bounce } from './base';
import { Person } from './person';
import { Burst, island, grass } from './props';
import { Confetti, extra, furniture, Sign } from './extras';
import { timing } from './timing';
import type { World } from './worlds';
import { outfits, TEXTS } from '../../content/story';

const LENGTH = 6.6, WIDTH = 3.5;
/** Moment (0..1), x, z and, if they stop there, which way they look. */
type Segment = [u: number, x: number, z: number, look?: number];
const FRONT = 4.75;
/** Each one walks to the open side, says goodbye and leaves along their own sidewalk. Nobody goes through glass or the net. */
const HE_LEAVES: Segment[] = [[0, -2.75, 0.72], [0.2, -2.3, FRONT], [0.2, -2.3, FRONT, 1.2], [0.42, -2.3, FRONT, 1.2], [1, -14.5, FRONT]];
const SHE_LEAVES: Segment[] = [[0, -2.75, -0.72], [0.12, -1.0, 1.2], [0.28, -0.9, FRONT], [0.28, -0.9, FRONT, -1.2], [0.42, -0.9, FRONT, -1.2], [1, 14.5, FRONT]];

/** A player: which way they look (1 = right), their spot and how long until they hit (-1..1). */
interface Player { p: Person; side: 1 | -1; house: THREE.Vector3; goal: THREE.Vector3; g: number }

/**
 * Padel court seen from the side: the couple on the left and the rivals on the right.
 * Shots: 0 arrival, 1 rally with taps, 2 slow motion, 3 point lost, 4 each one goes home, 5 they turn back, 6 rematch.
 */
export class Court implements World {
  root = new THREE.Group();
  /** 0..1 from the phone taps. */
  amount = 0;
  /** How much the room is helping: at 0 the match freezes in mid-air. With no phones, null. */
  strength: number | null = null;
  onHit?: () => void;
  private players: Player[] = [];
  private ball: THREE.Mesh;
  private trail: THREE.Mesh[] = [];
  private trace: THREE.Vector3[] = [];
  private from = V(3.6, 1.1, 1);
  private a = V(-3.6, 1.1, 1);
  private u = 0;
  private who = 0;
  private turn = 0;
  private clock = 0;
  private previous = -1;
  private tint = new THREE.Color('#e6ff6a');
  private scoreboard: [Sign, Sign];
  private burst = new Burst(12);
  private confetti = new Confetti(120, 12, 7);

  constructor() {
    const ground = island(6, 61, { grass: '#5f86b8', grass2: '#46699c', soil: '#4c5590', hill: 0.1 }); ground.scale.set(1.55, 1, 1.05); this.root.add(ground);
    grass(this.root, 5.6, 80, 62, 0.1, [[0, 0, 4.6]], '#7f9ad0');
    const c = group(this.root, 0, 0.16, 0);
    furniture(LENGTH * 2 + 0.5, 0.16, WIDTH * 2 + 0.5, '#26306b', c, 0, 0, 0); furniture(LENGTH * 2, 0.06, WIDTH * 2, '#2f6fb0', c, 0, 0.09, 0, 0.02);
    const line = matte('#fff6e4');
    for (const x of [-4.6, 4.6]) mesh(new THREE.BoxGeometry(0.08, 0.012, WIDTH * 2), line, c, x, 0.126, 0).castShadow = false;
    mesh(new THREE.BoxGeometry(9.2, 0.012, 0.08), line, c, 0, 0.126, 0).castShadow = false;
    // Net
    const mesh2 = new THREE.MeshBasicMaterial({ color: '#dfe7ff', wireframe: true, transparent: true, opacity: 0.42 });
    const net = mesh(new THREE.PlaneGeometry(WIDTH * 2, 0.82, 34, 6), mesh2, c, 0, 0.52, 0); net.rotation.y = Math.PI / 2; net.castShadow = false;
    furniture(0.07, 0.09, WIDTH * 2, '#fff6e4', c, 0, 0.96, 0, 0.03);
    for (const z of [-1, 1]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 12), matte('#26306b'), c, 0, 0.55, z * WIDTH);
    // Glass walls: the back and both ends; the camera side stays open
    const glass = new THREE.MeshPhysicalMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }), post = matte('#26306b');
    const wall = (x0: number, z0: number, x1: number, z1: number, n: number) => {
      const l = Math.hypot(x1 - x0, z1 - z0), m = mesh(new THREE.PlaneGeometry(l, 2.5), glass, c, (x0 + x1) / 2, 1.37, (z0 + z1) / 2); m.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); m.castShadow = m.receiveShadow = false;
      for (let i = 0; i <= n; i++) mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 8), post, c, lerp(x0, x1, i / n), 1.4, lerp(z0, z1, i / n));
      const v = mesh(new THREE.CylinderGeometry(0.04, 0.04, l, 8), post, c, (x0 + x1) / 2, 2.68, (z0 + z1) / 2); if (Math.abs(x1 - x0) > 1) v.rotation.z = Math.PI / 2; else v.rotation.x = Math.PI / 2;
    };
    wall(-LENGTH, -WIDTH, LENGTH, -WIDTH, 6); wall(-LENGTH, -WIDTH, -LENGTH, WIDTH, 3); wall(LENGTH, -WIDTH, LENGTH, WIDTH, 3);
    const spotlight = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffdf9a', emissiveIntensity: 2.6 });
    // Sidewalks leaving the island on both sides, with their street lamps
    const slab = ['#6f7fc0', '#7d8ccb', '#6474b4'];
    for (let i = 0; i < 26; i++) { const x = -15.6 + i * 1.25; furniture(1.12, 0.16, 1.5, slab[i % 3], this.root, x, 0.1, FRONT, 0.06); }
    for (const x of [-13.4, -9.2, 9.2, 13.4]) { mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.4, 10), post, this.root, x, 1.3, FRONT - 0.95); mesh(sphere(0.2, 18), spotlight, this.root, x, 2.6, FRONT - 0.95).castShadow = false; }
    // Stadium light towers
    for (const x of [-1, 1]) {
      mesh(new THREE.CylinderGeometry(0.07, 0.11, 6.4, 12), post, c, x * (LENGTH + 0.7), 3, -WIDTH - 0.6);
      const b = group(c, x * (LENGTH + 0.7), 6.3, -WIDTH - 0.5); b.rotation.set(0.45, -x * 0.5, 0); furniture(1.5, 0.75, 0.16, '#26306b', b, 0, 0, 0);
      for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18), spotlight, b, (i % 3 - 1) * 0.46, i < 3 ? 0.18 : -0.18, 0.1).rotation.x = Math.PI / 2;
    }
    // Scoreboard
    const m = group(c, 0, 4.15, -WIDTH - 0.25); furniture(5.4, 1.7, 0.18, '#1b2458', m, 0, 0, 0, 0.1);
    for (const x of [-2.2, 2.2]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 10), post, m, x, -2.4, -0.05);
    TEXTS.scoreboard.forEach((name, i) => { const r = new Sign(3.7, 0.62); r.put(name); r.mesh.position.set(-0.65, i ? -0.38 : 0.38, 0.1); m.add(r.mesh); });
    this.scoreboard = [new Sign(0.95, 0.66, '#ffd98a'), new Sign(0.95, 0.66, '#ffd98a')];
    this.scoreboard.forEach((r, i) => { r.put('0'); r.mesh.position.set(2.0, i ? -0.38 : 0.38, 0.1); m.add(r.mesh); });

    const add = (p: Person, side: 1 | -1, x: number, z: number, racket: string) => { p.holdRacket(true, racket); this.root.add(p.root); this.players.push({ p, side, house: V(x, 0.28, z), goal: V(x, 0.28, z), g: 1 }); };
    add(new Person(outfits('padel').he), 1, -4.0, 1.5, '#5cc8d7'); add(new Person(outfits('padel').she), 1, -4.0, -1.5, '#f0a63a');
    add(new Person(extra(3)), -1, 4.0, 1.5, '#c8e06b'); add(new Person(extra(8)), -1, 4.0, -1.5, '#ff8a5c');
    this.ball = mesh(sphere(0.13, 20), new THREE.MeshStandardMaterial({ color: '#e6ff6a', emissive: '#d8ff4a', emissiveIntensity: 0.9 }), this.root);
    for (let i = 0; i < 9; i++) { const e = mesh(sphere(0.12, 12), new THREE.MeshBasicMaterial({ color: '#e6ff6a', transparent: true, opacity: 0.45 - i * 0.045, depthWrite: false }), this.root); e.castShadow = false; e.scale.setScalar(1 - i * 0.085); this.trail.push(e); }
    this.root.add(this.burst.root, this.confetti.root);
  }

  /** A phone tap paints the ball in that person's color. */
  hit(color: string) { this.tint.set(color); }

  /** Point of the path at `u` (0..1). Returns whether they walk, which way they look and whether they are waving. */
  private path(route: Segment[], u: number, at: THREE.Vector3): [boolean, number, boolean] {
    const i = Math.max(0, route.findIndex((r, j) => j === route.length - 1 || u < route[j + 1][0])), a = route[i], b = route[Math.min(route.length - 1, i + 1)];
    const q = b === a ? 0 : segment(u, a[0], b[0] - a[0]), still = a[1] === b[1] && a[2] === b[2];
    at.set(lerp(a[1], b[1], q), 0.28 - 0.1 * segment(lerp(a[2], b[2], q), 3.4, 0.5), lerp(a[2], b[2], q));
    return [u > 0 && u < 1 && !still, still ? a[3] ?? 0 : Math.atan2(b[1] - a[1], b[2] - a[2]), still && u > 0 && u < 1];
  }
  private contact(j: Player) { return V(j.goal.x + j.side * 0.55, 1.25, j.goal.z + j.side * 0.36); }
  private serve(i: number) {
    const j = this.players[i]; this.who = i; this.turn++;
    j.goal.copy(j.house).add(V(Math.sin(this.turn * 2.3) * 0.8, 0, Math.sin(this.turn * 1.7 + i) * 0.6));
    this.from.copy(this.ball.position); this.a.copy(this.contact(j)); this.u = 0;
  }
  private rally(dt: number, speed: number, k0 = false) {
    this.u += (dt / 1.15) * speed;
    if (this.u >= 1) {
      this.ball.position.copy(this.a); this.players[this.who].g = 0; this.onHit?.();
      const left = this.who < 2; this.serve(left ? 2 + (this.turn >> 1) % 2 : (this.turn >> 1) % 2);
    }
    this.ball.position.lerpVectors(this.from, this.a, this.u); this.ball.position.y += 4 * (k0 ? 1.75 : 1.75 / Math.max(0.8, speed ** 0.5)) * this.u * (1 - this.u);
    this.players.forEach((j, i) => {
      if (i === this.who && this.u > 0.55) j.g = -(this.u - 0.55) / 0.45; else if (j.g >= 0) j.g = Math.min(1, j.g + dt * 2.6);
      const q = j.p.root.position, missing = Math.hypot(j.goal.x - q.x, j.goal.z - q.z);
      q.x = approach(q.x, j.goal.x, 4 * speed, dt); q.z = approach(q.z, j.goal.z, 4 * speed, dt); q.y = 0.28;
      j.p.pose = missing > 0.22 && j.g > 0.5 ? 'walk' : 'racket'; j.p.sting = j.g; j.p.headTurn = 0;
      j.p.root.rotation.y = approach(j.p.root.rotation.y, j.side * (Math.PI / 2 - 0.3), 6, dt);
    });
  }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const at = scene === 'court', k = at ? m : 0, [he, she, r1, r2] = this.players;
    if (k !== this.previous) {
      if (k === 0 || k === 1 && this.previous !== 0 || k === 6) { this.ball.position.set(3.4, 1.4, 1.2); for (const j of this.players) j.p.root.position.copy(j.house); this.turn = 0; this.serve(0); }
      this.scoreboard[0].put(k === 6 ? '40' : '0'); this.scoreboard[1].put(k === 6 ? '40' : k > 3 ? '15' : '0');
      this.previous = k;
    }
    let speed = 1, bodyTempo = 1, hearts = 0;
    if (k <= 1) { speed = k && this.strength !== null ? 0.025 + this.strength * 1.45 : 0.85; bodyTempo = Math.min(1, speed * 1.1); this.rally(dt, speed, true); }
    else if (k === 6) { speed = 1.75; this.tint.set('#ff9e7a'); this.rally(dt, speed); }
    else if (k === 2) {
      // The ball takes the whole line to pass between the two of them
      const d = timing.part(0.96, 6, 14), q = segment(tm, 0.3, d), s = smooth(q * 1.1); bodyTempo = 0.22;
      this.ball.position.set(lerp(3.4, -4.6, q), 1.5 + Math.sin(q * Math.PI) * 1.5, lerp(0.9, 0, q));
      he.p.root.position.set(lerp(-4.6, -2.75, s), 0.28, lerp(2.0, 0.72, s)); she.p.root.position.set(lerp(-4.6, -2.75, s), 0.28 + Math.sin(segment(q, 0.3, 0.55) * Math.PI) * 0.85, lerp(-2.0, -0.72, s));
      const look = smooth(segment(q, 0.5, 0.25));
      he.p.pose = q < 0.6 ? 'walk' : 'racket'; she.p.pose = q > 0.28 && q < 0.8 ? 'celebrate' : 'racket'; he.p.sting = she.p.sting = 1;
      he.p.root.rotation.y = lerp(Math.PI / 2 - 0.3, Math.PI - 0.75, look); she.p.root.rotation.y = lerp(Math.PI / 2 - 0.3, 0.55, look);
      for (const j of [r1, r2]) { j.p.pose = 'racket'; j.p.sting = 1; j.p.root.position.copy(j.house); }
      hearts = look;
    } else {
      // Point lost: the ball bounces twice and stays there
      const q = tm, b = k === 3 ? q : 9; bodyTempo = 1;
      this.ball.position.set(lerp(-4.6, -6.0, segment(b, 0, 1.4)), 0.42 + Math.abs(Math.cos(b * 5)) * 1.1 * Math.exp(-b * 1.7), 0.1);
      // They say goodbye, leave through the open side and each takes their own way
      const going = k === 4 ? segment(tm, 0.5, timing.part(0.85, 6, 8.5)) : k === 5 ? 0.42 * (1 - smooth(segment(tm, 0.2, 2.2))) : 0, returns = k === 5;
      const note = k === 3 && tm > 0.5 && tm < timing.at(0.42);
      const [ea, eg, em] = this.path(HE_LEAVES, going, he.p.root.position), [aa, ag, am] = this.path(SHE_LEAVES, going, she.p.root.position);
      he.p.pose = ea ? 'walk' : em ? 'wave' : note ? 'watch' : 'still'; she.p.pose = aa ? 'walk' : am ? 'wave' : note ? 'watch' : 'still';
      he.p.root.rotation.y = approach(he.p.root.rotation.y, going > 0 ? eg + (returns ? Math.PI : 0) : note ? -1.5 : Math.PI - 0.75, 7, dt); she.p.root.rotation.y = approach(she.p.root.rotation.y, going > 0 ? ag + (returns ? Math.PI : 0) : note ? -1.7 : 0.55, 7, dt);
      if (k >= 4) { he.p.headTurn = going > 0.62 && going < 0.86 ? 0.9 : 0; she.p.headTurn = going > 0.66 && going < 0.9 ? -0.9 : 0; }
      for (const j of [r1, r2]) { j.p.pose = k === 3 ? 'celebrate' : 'still'; j.p.root.position.set(j.house.x, 0.28 - (k > 3 ? 0 : 0), j.house.z); }
      if (k === 3 && tm > 0.6) this.scoreboard[1].put('15');
      this.scoreboard[1].mesh.scale.setScalar(k === 3 ? 1 + 0.35 * Math.max(0, Math.sin(segment(tm, 0.6, 1.2) * Math.PI)) : 1);
      hearts = k === 3 && !note && tm > 1 ? bounce(segment(tm, timing.at(0.55), 0.8)) : 0;
    }
    this.clock += dt * bodyTempo * Math.max(1, speed);
    this.players.forEach((j, i) => j.p.update(dt * Math.max(k === 1 ? 0.03 : 0.5, bodyTempo), this.clock + i * 0.7));
    // Ball with a trail
    const mat = this.ball.material as THREE.MeshStandardMaterial; mat.color.lerp(this.tint, 0.12); mat.emissive.copy(mat.color);
    this.trace.unshift(this.ball.position.clone()); this.trace.length = Math.min(this.trace.length, 20);
    this.trail.forEach((e, i) => { const p = this.trace[Math.min(this.trace.length - 1, (i + 1) * 2)]; e.position.copy(p); (e.material as THREE.MeshBasicMaterial).color.copy(mat.color); e.visible = k < 2 || k === 3; });
    this.ball.scale.setScalar(k === 2 ? 1.25 : 1);
    this.burst.root.position.set(-2.75, 1.7, 0); this.burst.root.scale.setScalar(0.62); this.burst.active = approach(this.burst.active, hearts, 3, dt); this.burst.update(this.clock);
    this.confetti.active = approach(this.confetti.active, k === 1 && this.amount >= 1 ? 1 : 0, 2, dt); this.confetti.update(dt, t);
  }
}
