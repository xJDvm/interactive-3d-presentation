import { THREE, mesh, group, matte, sphere, approach } from './base';

export interface Coat { hair: string; stripes: string; belly: string; eyes: string; vest?: string; bow?: string; tag?: string }

/** Fluffy clay cat, sitting and facing +z. 0.8 tall. */
export class Cat {
  root = new THREE.Group();
  headTurn = 0;
  /** Hops with joy. */
  happy = false;
  private body: THREE.Group;
  private head: THREE.Group;
  private tail: THREE.Group[] = [];
  private ears: THREE.Mesh[] = [];
  private eyes: THREE.Group[] = [];
  private phase = Math.random() * 6;
  private jump = 0;

  constructor(o: Coat) {
    const hair = matte(o.hair), stripes = matte(o.stripes), belly = matte(o.belly), pink = matte('#f2a7a0'), black = new THREE.MeshStandardMaterial({ color: '#2a1c22', roughness: 0.3 });
    const e = (r: number, m: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => { const k = mesh(sphere(r, 24), m, p, x, y, z); k.scale.set(sx, sy, sz); return k; };
    const c = (this.body = group(this.root));
    e(0.2, hair, c, 0, 0.2, -0.04, 1.05, 1, 1.05);
    e(0.165, o.vest ? matte(o.vest) : hair, c, 0, 0.34, 0.02, 1.08, 1.1, 0.98);
    e(0.12, belly, c, 0, 0.3, 0.105, 0.95, 1.35, 0.75);
    for (const l of [-1, 1]) {
      e(0.09, hair, c, l * 0.17, 0.1, 0.03, 0.85, 1, 1.35);
      mesh(new THREE.CapsuleGeometry(0.047, 0.17, 6, 12), belly, c, l * 0.075, 0.13, 0.15);
      e(0.056, belly, c, l * 0.075, 0.04, 0.18, 1, 0.75, 1.25);
    }
    // Chained tail so it sways
    let p: THREE.Object3D = group(c, 0.1, 0.08, -0.2);
    for (let i = 0; i < 7; i++) { const g = group(p, i ? 0.055 : 0, i ? 0.05 : 0, 0); e(0.062 + Math.sin(i / 2) * 0.014, i === 6 ? belly : i % 2 ? stripes : hair, g, 0, 0, 0); this.tail.push(g); p = g; }

    const h = (this.head = group(c, 0, 0.6, 0.06));
    e(0.2, hair, h, 0, 0, 0, 1.12, 0.95, 0.95);
    for (const l of [-1, 1]) e(0.1, hair, h, l * 0.15, -0.06, 0.03, 1, 0.9, 0.8);
    // Neck mane
    for (const l of [-1, 0, 1]) e(0.09, belly, c, l * 0.075, 0.46, 0.1 - Math.abs(l) * 0.03, 1.1, 0.9, 0.8);
    // White mask: it goes up along the nose
    for (const l of [-1, 1]) e(0.072, belly, h, l * 0.045, -0.065, 0.158, 1.05, 0.85, 0.75);
    e(0.05, belly, h, 0, 0.02, 0.166, 0.72, 1.7, 0.55); e(0.05, belly, h, 0, -0.115, 0.14, 1.1, 0.8, 0.8);
    e(0.02, pink, h, 0, -0.025, 0.208, 1.25, 0.85, 0.8);
    for (const l of [-1, 1]) {
      const b = mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 14, Math.PI), black, h, l * 0.021, -0.066, 0.213); b.rotation.z = Math.PI; b.castShadow = false;
      const eye = group(h, l * 0.092, 0.03, 0.158); eye.rotation.y = l * 0.24;
      e(0.042, matte(o.eyes, { roughness: 0.3 }), eye, 0, 0, 0, 1, 1.05, 0.5); e(0.027, black, eye, 0, 0, 0.0145, 0.85, 1.15, 0.4); e(0.008, new THREE.MeshBasicMaterial({ color: '#fff' }), eye, 0.01, 0.014, 0.025).castShadow = false;
      this.eyes.push(eye);
      const or = mesh(new THREE.ConeGeometry(0.082, 0.17, 20), hair, h, l * 0.135, 0.2, 0); or.rotation.z = l * -0.3; or.scale.z = 0.55; this.ears.push(or);
      mesh(new THREE.ConeGeometry(0.052, 0.12, 16), pink, or, 0, -0.012, 0.045).scale.z = 0.5;
      for (const k of [0, 1]) { const w = mesh(new THREE.CapsuleGeometry(0.0028, 0.13, 3, 6), belly, h, l * 0.18, -0.055 - k * 0.028, 0.15); w.rotation.z = Math.PI / 2 + l * (0.12 - k * 0.25); w.castShadow = false; }
      e(0.02, stripes, h, l * 0.05, 0.158, 0.105, 0.6, 2, 0.6);
    }
    e(0.02, stripes, h, 0, 0.17, 0.105, 0.6, 2.2, 0.6);
    if (o.bow) { const m = matte(o.bow); for (const l of [-1, 1]) e(0.05, m, c, l * 0.055, 0.42, 0.185, 1.25, 0.85, 0.5).rotation.z = l * 0.3; e(0.024, m, c, 0, 0.42, 0.205); }
    if (o.tag) mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20), new THREE.MeshStandardMaterial({ color: o.tag, roughness: 0.35, metalness: 0.3 }), c, 0, 0.365, 0.21).rotation.x = Math.PI / 2;
  }

  update(dt: number, t: number) {
    const f = t + this.phase, breath = 1 + Math.sin(f * 2.4) * 0.012;
    this.jump = approach(this.jump, this.happy ? 1 : 0, 6, dt);
    this.body.position.y = Math.abs(Math.sin(f * 6)) * 0.12 * this.jump; this.body.scale.set(1 / breath, breath, 1 / breath);
    this.tail.forEach((g, i) => { g.rotation.z = (i ? 0.12 : -0.1) + Math.sin(f * 1.8 - i * 0.6) * 0.16; });
    this.head.rotation.set(Math.sin(f * 0.9) * 0.04, approach(this.head.rotation.y, this.headTurn + Math.sin(f * 0.5) * 0.12, 4, dt), Math.sin(f * 0.7) * 0.07);
    // Every now and then it flicks an ear
    this.ears.forEach((o, i) => { const c = (f + i * 1.7) % 4.3; o.rotation.x = c < 0.25 ? Math.sin(c * 50) * 0.18 : 0; });
    const c = f % 4.1, openAmount = c < 0.16 ? Math.abs(c - 0.08) / 0.08 : 1;
    for (const o of this.eyes) o.scale.y = 0.1 + 0.9 * openAmount;
  }
}
