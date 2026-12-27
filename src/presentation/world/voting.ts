import { THREE, mesh, group, matte, box, sphere, canvas, write, clamp, lerp, bounce, approach, smooth, segment } from './base';
import { Person } from './person';
import { Burst, island } from './props';
import { Confetti, IceCream, Sign, furniture, spotlightCone } from './extras';
import { timing } from './timing';
import type { World } from './worlds';
import { COSTUMES, POLLS, TEXTS, outfits, verdict, type Poll, type Verdict } from '../../content/story';
import { STAGE_TEXT } from '../../content/ui-text';

/** For each poll: 0 the stage set of its theme, 1 the vote, 2 how the narrator reacts, 3 the truth. */
type Phase = 0 | 1 | 2 | 3;

export class Voting implements World {
  root = new THREE.Group();
  /** Votes of each poll, by its id. */
  tallies: Record<string, number[]> = {};
  /** Result of each closed poll. It is settled on closing, so voice and animation say the same. */
  fixed: Record<string, Verdict | null> = {};
  private towers = POLLS.map((e) => new Towers(e));
  private themes = POLLS.map((e) => (e.theme === 'iceCream' ? new IceCreamCart() : e.theme === 'message' ? new GiantPhone() : e.theme === 'gala' && e.leadIn ? new Gala(e.signboard) : null));
  private scale = POLLS.map(() => 0);
  private themeScale = POLLS.map(() => 0);
  private latest = 0;

  constructor() {
    const n = Math.max(1, ...POLLS.map((e) => e.options.length)), step = n > 3 ? 3.1 : 3.9;
    const ground = island(5, 30, { grass: '#7f9ad0', grass2: '#5a76b4', soil: '#4c5590', hill: 0.3 });
    ground.scale.x = Math.max(1.25, (step * n) / 9); this.root.add(ground, ...this.towers.map((k) => k.root), ...this.themes.flatMap((k) => (k ? [k.root] : [])));
  }
  close(id: string) { const e = POLLS.find((x) => x.id === id)!; return (this.fixed[id] = verdict(e, this.tallies[id])); }

  update(dt: number, t: number, scene: string, m: number, tm: number) {
    const at = scene === 'poll'; if (at) this.latest = Math.min(POLLS.length - 1, m >> 2);
    const which = this.latest, phase = (at ? m & 3 : 3) as Phase;
    this.towers.forEach((k, i) => {
      const mine = i === which && phase > 0, theme = this.themes[i];
      // The previous one sinks before the new one rises
      const another = this.scale.some((x, j) => j !== i && x > 0.05) || (this.themeScale[i] > 0.4 && POLLS[i].theme === 'message');
      this.scale[i] = mine ? (another ? this.scale[i] : Math.min(1, this.scale[i] + dt * 1.6)) : Math.max(0, this.scale[i] - dt * 3);
      k.root.visible = this.scale[i] > 0.01; k.root.scale.setScalar(Math.max(0.001, mine ? bounce(this.scale[i]) : smooth(this.scale[i])));
      k.tally = this.tallies[POLLS[i].id] ?? k.tally;
      if (k.root.visible) k.update(dt, t, i === which ? phase : 1, this.fixed[POLLS[i].id] ?? null, at ? tm : 99);
      if (theme) {
        const s = (this.themeScale[i] = clamp(this.themeScale[i] + dt * (i === which && phase === 0 ? 1.4 : -2.2)));
        theme.root.visible = s > 0.01; theme.root.scale.setScalar(Math.max(0.001, i === which && phase === 0 ? bounce(s) : smooth(s))); if (theme.root.visible) theme.update(dt, t, phase === 0 ? tm : 99);
      }
    });
  }
}

/** A poll: its sign and one tower per option. */
class Towers {
  root = new THREE.Group();
  tally: number[];
  private cols: { g: THREE.Group; x: number; body: THREE.Mesh; above: THREE.Group; height: number; people: Person[]; num: THREE.Mesh; n: number; burst: Burst; cone?: IceCream }[] = [];
  private confetti: Confetti;
  private spotlight = spotlightCone();
  private spotlightX = 0;

  constructor(private e: Poll) {
    const n = e.options.length, step = n > 3 ? 3.1 : 3.9, clothes = e.theme === 'gala' ? COSTUMES : outfits(e.theme === 'iceCream' ? 'padel' : 'casual');
    this.tally = e.options.map(() => 0);
    this.confetti = new Confetti(150, 13, 9, e.theme === 'gala' ? ['#ffd166', '#f2c25c', '#fff1c4', '#e0a83c'] : undefined);
    const signboard = group(this.root, 0, 7.75, -1.6);
    mesh(box(8.6, 1.25, 0.16, 0.12), matte('#26306b'), signboard);
    for (const l of [-1, 1]) mesh(new THREE.CylinderGeometry(0.05, 0.07, 8, 10), matte('#26306b'), signboard, l * 4.05, -4.3, -0.1);
    mesh(new THREE.PlaneGeometry(8.2, 1.1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvas(1640, 220, (c, w, h) => { c.fillStyle = '#fff1d0'; write(c, e.question, w / 2, h / 2 + 4, w * 0.95, 130); }) }), signboard, 0, 0, 0.1).castShadow = false;
    e.options.forEach((op, i) => {
      const x = (i - (n - 1) / 2) * step, g = group(this.root, x, 0.2, 0.2);
      const c = ['#3f8f9c', '#f0705c', '#f2b04c', '#8a6bbd'][i % 4];
      const geo = box(1.9, 1, 1.7, 0.16); geo.translate(0, 0.5, 0);
      const body = mesh(geo, matte(c), g), above = group(g);
      mesh(box(2.15, 0.2, 1.95, 0.09), matte('#fff1d6'), above, 0, 0.08, 0);
      const poster = mesh(new THREE.PlaneGeometry(1.8, 0.62), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvas(900, 310, (k, w, h) => { k.fillStyle = '#fff8e8'; write(k, op, w / 2, h / 2, w * 0.92, 150, 2); }) }), above, 0, -0.4, 0.88);
      poster.castShadow = false;
      const num = mesh(new THREE.PlaneGeometry(1.1, 0.85), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }), g, 0, 0.45, 1.13); num.castShadow = false;
      mesh(box(1.1, 0.8, 0.2, 0.1), matte('#1f2656'), g, 0, 0.42, 1.0);
      const people: Person[] = [], fig = e.figures[i];
      if (fig !== 'she') people.push(new Person(clothes.he));
      if (fig !== 'he') people.push(new Person(clothes.she));
      people.forEach((p, k) => { p.root.position.set(people.length > 1 ? (k ? 0.42 : -0.42) : 0, 0.18, 0); above.add(p.root); });
      let cone: IceCream | undefined;
      if (e.theme === 'iceCream' && people.length === 1) { cone = new IceCream(i === e.answer ? 3 : 1); cone.root.position.set(0.72, 0.85, 0.42); above.add(cone.root); }
      const burst = new Burst(14); above.add(burst.root); burst.root.position.y = 1.9;
      this.cols.push({ g, x, body, above, height: 1, people, num, n: -1, burst, cone });
    });
    this.root.add(this.confetti.root, this.spotlight.g);
  }

  update(dt: number, t: number, phase: Phase, r: Verdict | null, tm: number) {
    const max = Math.max(1, ...this.tally), wins = this.e.answer, leader = Math.max(0, ...this.tally), truth = phase === 3;
    this.cols.forEach((c, i) => {
      const v = this.tally[i] ?? 0, above = v === leader && leader > 0;
      c.height = approach(c.height, 1.95 + (v / Math.max(max, 3)) * 2.6 * (phase > 1 ? 1 : 0.7), 3, dt);
      c.body.scale.y = c.height; c.above.position.y = c.height;
      const winning = (truth && (wins === null ? above : i === wins)) || (phase === 2 && r === 'correct' && i === wins);
      const offended = phase === 2 && r === 'miss' && i === wins, ashamed = phase === 2 && r === 'miss' && above;
      // Tie: the tied towers lean until they collide. Miss: the most voted one trembles.
      const crash = phase === 2 && r === 'tie' && above ? Math.abs(Math.sin(tm * 2.6)) * 0.13 * Math.sign(c.x || 1) : 0;
      c.g.rotation.z = approach(c.g.rotation.z, crash + (ashamed ? Math.sin(t * 30) * 0.02 : 0), 14, dt);
      c.people.forEach((p, k) => {
        p.pose = winning ? 'celebrate' : ashamed ? 'watch' : phase === 2 && r === 'tie' && above ? 'hands' : phase > 1 ? 'watch' : 'still';
        const other = -Math.sign(c.x) * (Math.PI / 2 - 0.4);
        p.root.rotation.y = approach(p.root.rotation.y, offended ? Math.PI * 0.86 : phase === 2 && r === 'tie' && above ? other : 0, 6, dt);
        p.headTurn = truth && !winning && wins !== null && c.people.length === 1 ? Math.sign((wins - i) || 0) * 0.8 : 0;
        p.update(dt, t + i + k * 0.5);
      });
      if (c.cone) {
        const loses = i !== wins && phase >= 2; c.cone.melt((c.cone.root.userData.q = approach(c.cone.root.userData.q ?? 0, loses ? 1 : 0, 0.9, dt)));
        c.cone.root.scale.setScalar(approach(c.cone.root.scale.x, truth && i === wins ? 1.75 : 1.15, 4, dt)); c.cone.root.rotation.set(0, t * 0.6, Math.sin(t * 2 + i) * 0.06);
      }
      c.burst.active = approach(c.burst.active, truth && winning ? 1 : 0, 2, dt); c.burst.update(t + i);
      if (v !== c.n) {
        c.n = v;
        const mt = c.num.material as THREE.MeshBasicMaterial; mt.map?.dispose();
        mt.map = canvas(256, 200, (q, w, h) => { q.fillStyle = '#ffe2a0'; write(q, String(v), w / 2, h / 2 + 6, w * 0.8, 160); }); mt.needsUpdate = true;
        c.num.scale.setScalar(1.35);
      }
      c.num.scale.setScalar(approach(c.num.scale.x, 1, 7, dt));
    });
    this.confetti.active = approach(this.confetti.active, (phase === 2 && r === 'correct') || (truth && this.e.theme === 'gala') ? 1 : 0, 2.5, dt); this.confetti.update(dt, t);
    // The spotlight searches: if the room missed, it points at the one they voted for, hesitates and moves to the answer
    const answerX = wins === null ? 0 : this.cols[wins].x, voted = this.cols[Math.max(0, this.tally.indexOf(leader))].x;
    const goal = phase === 1 ? Math.sin(t * 0.9) * 3.4 : phase === 2 && r === 'miss' ? lerp(voted, answerX, smooth(segment(tm, timing.at(0.5), 1.2))) : phase === 2 && r === 'tie' ? Math.sin(tm * 3) * 2.2 : answerX;
    this.spotlightX = approach(this.spotlightX, goal, 6, dt); const col = this.cols.reduce((a, c) => (Math.abs(c.x - this.spotlightX) < Math.abs(a.x - this.spotlightX) ? c : a));
    this.spotlight.g.position.set(this.spotlightX, col.height + 0.4, 0.2); this.spotlight.g.rotation.z = -this.spotlightX * 0.03; this.spotlight.strength(this.e.theme === 'message' ? (phase > 1 ? 1 : 0.55) : 0);
  }
}

/** Ice cream cart, with the two of them waiting for theirs. */
class IceCreamCart {
  root = new THREE.Group();
  private people = [new Person(outfits('padel').he), new Person(outfits('padel').she)];
  private cones = [new IceCream(1), new IceCream(3)];
  private wheels: THREE.Mesh[] = [];
  private cart = group(this.root, 0, 0.3, -0.5);
  constructor() {
    const c = this.cart; furniture(2.7, 1.1, 1.2, '#fff1d6', c, 0, 0.95, 0, 0.14); furniture(2.8, 0.14, 1.3, '#5cc8d7', c, 0, 1.5, 0, 0.06); furniture(2.72, 0.22, 1.22, '#f0705c', c, 0, 0.62, 0, 0.05);
    for (const x of [-0.85, 0.85]) { const r = mesh(new THREE.TorusGeometry(0.33, 0.07, 12, 30), matte('#26306b'), c, x, 0.36, 0.62); for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), matte('#cfd6e2'), r).rotation.z = (i / 4) * Math.PI; this.wheels.push(r); }
    for (const x of [-1.2, 1.2]) mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 10), matte('#fff6e4'), c, x, 2.3, 0);
    for (let i = 0; i < 8; i++) { const f = mesh(box(0.4, 0.09, 1.7, 0.04), matte(i % 2 ? '#fff6e4' : '#f0705c'), c, -1.4 + i * 0.4, 3.12, 0.12); f.rotation.x = 0.2; mesh(sphere(0.2, 16), matte(i % 2 ? '#fff6e4' : '#f0705c'), c, -1.4 + i * 0.4, 2.94, 0.96).scale.set(1, 0.7, 0.35); }
    const board = group(c, 0, 1.0, 0.63); mesh(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvas(950, 300, (k, w, h) => { k.fillStyle = '#26306b'; write(k, 'Helados', w / 2, h / 2, w * 0.95, 200); }) }), board).castShadow = false;
    this.people.forEach((p, i) => { p.root.position.set(i ? 1.5 : -1.5, 0.3, 1.0); this.root.add(p.root); const h = this.cones[i]; this.root.add(h.root); });
  }
  update(dt: number, t: number, tm: number) {
    // It rolls in and brakes
    const q = 1 - (1 - segment(tm, 0.2, 1.8)) ** 3, x = -9 * (1 - q); this.cart.position.x = x; for (const r of this.wheels) r.rotation.z = -x / 0.36; this.cart.rotation.z = -Math.sin(segment(tm, 1.6, 0.7) * Math.PI) * 0.05;
    this.people.forEach((p, i) => {
      const leaves = bounce(segment(tm, timing.at(0.72) + i * 0.6, 0.6)); this.cones[i].root.visible = leaves > 0.01; this.cones[i].root.scale.setScalar(Math.max(0.001, leaves * (i ? 1.5 : 1)));
      this.cones[i].root.position.set(i ? 0.72 : -0.78, 1.1 + Math.sin(t * 2 + i) * 0.03, 1.7);
      p.pose = tm < 2 ? 'wave' : leaves > 0.5 ? (i ? 'celebrate' : 'watch') : 'still'; p.root.rotation.y = i ? -0.4 : 0.4; p.headTurn = !i && leaves > 0.9 && tm > timing.at(0.72) + 1.4 ? 0.7 : 0; p.update(dt, t + i);
    });
  }
}

/** Gala night: the two of them in costume under a golden arch from the twenties. */
class Gala {
  root = new THREE.Group();
  private people = [new Person(COSTUMES.he), new Person(COSTUMES.she)];
  private rays: THREE.Mesh[] = [];
  private confetti = new Confetti(120, 9, 7, ['#ffd166', '#f2c25c', '#fff1c4', '#e0a83c']);
  constructor(signboard?: [string, string]) {
    const gold = new THREE.MeshStandardMaterial({ color: '#e8b95a', roughness: 0.3, metalness: 0.45, emissive: '#c98a2c', emissiveIntensity: 0.35 }), night = matte('#1b2458');
    for (const [r, h] of [[2.5, 0.3], [2.15, 0.52]]) { mesh(new THREE.CylinderGeometry(r, r + 0.05, 0.26, 56), night, this.root, 0, h, 0.3); const a = mesh(new THREE.TorusGeometry(r + 0.01, 0.035, 8, 72), gold, this.root, 0, h + 0.12, 0.3); a.rotation.x = Math.PI / 2; }
    // Golden fan behind, with the sun under the sign
    const background = group(this.root, 0, 1.35, -1.3); mesh(new THREE.CircleGeometry(2.55, 48, 0, Math.PI), night, background, 0, 0, -0.06);
    for (let i = 0; i < 13; i++) { const a = (i / 12) * Math.PI, g = group(background); g.rotation.z = a - Math.PI / 2; const height = i % 2 ? 1.35 : 1.75; this.rays.push(mesh(box(i % 2 ? 0.05 : 0.09, height, 0.05, 0.02), gold, g, 0, 0.72 + height / 2, 0)); }
    for (const r of [0.66, 2.55]) mesh(new THREE.TorusGeometry(r, 0.045, 10, 60, Math.PI), gold, background);
    for (const l of [-1, 1]) for (const k of [0, 1, 2]) mesh(box(0.16, 1.6 + k * 0.4, 0.16, 0.03), k === 1 ? gold : night, this.root, l * (2.95 - k * 0.2), 0.55 + (1.6 + k * 0.4) / 2, -1.25);
    if (signboard) { const a = new Sign(3.2, 0.5, '#ffe2a0'), b = new Sign(4.6, 0.85, '#fff1d0'); a.put(signboard[0]); b.put(signboard[1]); a.mesh.position.set(0, 4.95, -1.2); b.mesh.position.set(0, 4.35, -1.2); this.root.add(a.mesh, b.mesh); }
    this.people.forEach((p, i) => { p.root.position.set(i ? -0.66 : 0.66, 0.65, 0.85); p.root.scale.setScalar(1.4); this.root.add(p.root); }); this.root.add(this.confetti.root);
  }
  update(dt: number, t: number, tm: number) {
    const perched = tm > timing.at(0.55);
    this.people.forEach((p, i) => { p.pose = perched ? (Math.floor(t / 2.4) % 2 === i ? 'wave' : 'still') : 'still'; p.root.rotation.y = approach(p.root.rotation.y, perched ? (i ? 0.12 : -0.12) : i ? 0.45 : -0.45, 4, dt); p.headTurn = perched ? 0 : i ? 0.35 : -0.35; p.update(dt, t + i * 1.3); });
    this.rays.forEach((r, i) => { const q = bounce(segment(tm, 0.5 + Math.abs(i - 6) * 0.09, 0.6)); r.scale.y = Math.max(0.001, q * (1 + Math.sin(t * 2 + i) * 0.03)); });
    this.confetti.active = approach(this.confetti.active, tm > 1 ? 0.8 : 0, 2, dt); this.confetti.update(dt, t);
  }
}

/** A giant phone in the dark: someone types, deletes and types again. */
class GiantPhone {
  root = new THREE.Group();
  private c: CanvasRenderingContext2D;
  private tx: THREE.CanvasTexture;
  private phone = group(this.root, 0, 3.5, 0);
  private before = '';
  constructor() {
    mesh(box(3.3, 6.2, 0.36, 0.17), matte('#1b2458', { roughness: 0.35 }), this.phone);
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 1160; this.c = cv.getContext('2d')!; this.tx = new THREE.CanvasTexture(cv); this.tx.colorSpace = THREE.SRGBColorSpace; this.tx.anisotropy = 8;
    mesh(new THREE.PlaneGeometry(3.0, 5.8), new THREE.MeshBasicMaterial({ map: this.tx, toneMapped: false }), this.phone, 0, 0, 0.19).castShadow = false; this.paint('', false, 0);
  }
  private paint(text: string, sent: boolean, cursor: number) {
    const k = this.c, w = 600, h = 1160, key = text + sent + cursor; if (key === this.before) return; this.before = key;
    k.fillStyle = '#0f1740'; k.fillRect(0, 0, w, h); k.fillStyle = '#1c2760'; k.fillRect(0, 0, w, 150); k.fillStyle = '#ffd98a'; k.beginPath(); k.arc(88, 78, 40, 0, 7); k.fill();
    k.fillStyle = '#1b2458'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '52px Caprasimo'; k.fillText('?', 88, 82); k.fillStyle = '#fff1d0'; k.textAlign = 'left'; k.font = '40px Caprasimo'; k.fillText(STAGE_TEXT.newMessage, 150, 80);
    if (sent) { k.font = '54px Caprasimo'; const a = Math.min(470, k.measureText(text).width + 70); k.fillStyle = '#ff9e7a'; k.beginPath(); k.roundRect(w - a - 34, 560, a, 118, 44); k.fill(); k.fillStyle = '#2a1520'; k.fillText(text, w - a, 622); k.fillStyle = '#9fb0f0'; k.font = '600 30px "Figtree Variable"'; k.textAlign = 'right'; k.fillText('Enviado', w - 44, 712); }
    k.fillStyle = '#26337a'; k.beginPath(); k.roundRect(30, 1010, 430, 110, 55); k.fill(); k.fillStyle = sent || !text ? '#46549c' : '#ff9e7a'; k.beginPath(); k.arc(526, 1065, 52, 0, 7); k.fill(); k.fillStyle = '#fff6e4'; k.beginPath(); k.moveTo(508, 1042); k.lineTo(550, 1065); k.lineTo(508, 1088); k.closePath(); k.fill();
    if (!sent) { k.textAlign = 'left'; k.font = '46px Caprasimo'; k.fillStyle = '#fff6e4'; k.fillText(text, 66, 1067); if (cursor) k.fillRect(72 + k.measureText(text).width, 1036, 5, 58); }
    this.tx.needsUpdate = true;
  }
  update(_dt: number, t: number, tm: number) {
    this.phone.position.y = 3.5 + Math.sin(t * 0.8) * 0.07; this.phone.rotation.set(Math.sin(t * 0.5) * 0.02, Math.sin(t * 0.4) * 0.12, 0);
    const T = TEXTS.typing, outbox = Math.max(5, timing.at(0.94)), per = (outbox - 1.2) / T.length, i = Math.min(T.length - 1, Math.floor(Math.max(0, tm - 0.8) / per)), q = (Math.max(0, tm - 0.8) - i * per) / per, s = T[i], last = i === T.length - 1;
    const part = last ? clamp(q / 0.5) : q < 0.4 ? q / 0.4 : q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3;
    this.paint(tm > outbox ? T[T.length - 1] : s.slice(0, Math.round(s.length * part)), tm > outbox, Math.floor(tm * 2.2) % 2);
  }
}
