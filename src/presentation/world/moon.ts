import { THREE, V, mesh, group, matte, sphere, canvas, extrude, starShape, approach, clamp } from './base';

/** The narrator: a moon in a nightcap, that gives light. Faces +z; radius of about 0.5. */
export class Moon {
  root = new THREE.Group();
  /** 0..1, volume of the voice at this instant. */
  mouth = 0;
  asleep = true;
  /** Direction she looks in, in -1..1. */
  gaze = new THREE.Vector2();
  readonly body = group(this.root);
  /** Shake after taking a hit: it fades by itself. */
  private fright = 0;
  private sideHit = 1;
  private eyes: THREE.Group[] = [];
  private balloons: THREE.Group[] = [];
  private closed: THREE.Mesh[] = [];
  private cream: THREE.MeshStandardMaterial;
  /** How much light she gives: more at night. */
  glow = 0.2;
  private brows: THREE.Mesh[] = [];
  private lip: THREE.Mesh;
  private tongue: THREE.Mesh;
  private smile: THREE.Mesh;
  private cap: THREE.Group[] = [];
  private hands: THREE.Group[] = [];
  private zees: THREE.Mesh[] = [];
  private halo: THREE.Sprite;
  private star: THREE.MeshStandardMaterial;
  /** Which way the nightcap falls (1 right, -1 left): always towards the center, so the star does not leave the screen. */
  fall = 1;
  private fallTarget = 1;
  private base: THREE.Group;
  private sleep = 1;
  private openness = 0;
  private gesture = 0;
  private previous = V();
  private speed = V();

  constructor() {
    const cream = matte('#ffe9b8', { emissive: '#ffcf7a', emissiveIntensity: 0.2, rim: 0.5 });
    this.cream = cream;
    const crater = matte('#f3cf8d', { emissive: '#ffc062', emissiveIntensity: 0.12 });
    const dark = new THREE.MeshStandardMaterial({ color: '#33202c', roughness: 0.3 });
    const c = this.body;
    mesh(sphere(0.5, 56), cream, c);
    // Glow: a ring of light close to the edge and a wide one that fades into the sky
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: canvas(512, 512, (k) => {
      const g = k.createRadialGradient(256, 256, 0, 256, 256, 256);
      for (const [d, o] of [[0, 0.9], [0.36, 0.8], [0.42, 0.42], [0.55, 0.19], [0.75, 0.06], [1, 0]]) g.addColorStop(d, `rgba(255,214,140,${o})`);
      k.fillStyle = g; k.fillRect(0, 0, 512, 512);
    }) }));
    this.halo.position.z = -0.45; this.halo.renderOrder = -1; this.root.add(this.halo);

    const stick = (o: THREE.Object3D, x: number, y: number, r = 0.5) => {
      const d = V(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)));
      o.position.copy(d).multiplyScalar(r);
      o.lookAt(d.multiplyScalar(5));
      c.add(o);
      return o;
    };
    for (const [x, y, r] of [[-0.8, 0.08, 0.075], [0.76, -0.42, 0.09], [0.86, 0.06, 0.05], [-0.62, -0.62, 0.06], [-0.3, -0.84, 0.045], [0.4, -0.78, 0.04]]) {
      const cr = mesh(sphere(r, 22), crater); stick(cr, x, y, 0.488); cr.scale.z = 0.22;
    }
    for (const l of [-1, 1]) {
      const g = new THREE.Group(); stick(g, l * 0.33, 0.1, 0.487);
      mesh(sphere(0.092, 26), new THREE.MeshStandardMaterial({ color: '#fffdf6', roughness: 0.25 }), g).scale.set(0.92, 1.14, 0.42);
      const iris = group(g);
      mesh(sphere(0.06, 22), dark, iris, 0, 0, 0.028).scale.set(0.95, 1.12, 0.35);
      mesh(sphere(0.018, 12), new THREE.MeshBasicMaterial({ color: '#fff' }), iris, 0.02, 0.028, 0.048);
      mesh(sphere(0.009, 10), new THREE.MeshBasicMaterial({ color: '#fff' }), iris, -0.018, -0.022, 0.048);
      this.eyes.push(iris);
      this.balloons.push(g);
      // Closed eye: an eyelash curving downwards
      const p = mesh(new THREE.TorusGeometry(0.075, 0.014, 10, 24, Math.PI * 0.8), dark);
      stick(p, l * 0.33, 0.12, 0.505); p.rotateZ(Math.PI * 1.1);
      this.closed.push(p);
      const brow = mesh(new THREE.CapsuleGeometry(0.015, 0.09, 4, 10), matte('#c98a4b'));
      stick(brow, l * 0.33, 0.42, 0.512); brow.rotateZ(Math.PI / 2 - l * 0.2);
      this.brows.push(brow);
      const cach = mesh(sphere(0.075, 20), new THREE.MeshStandardMaterial({ color: '#ff8f7a', roughness: 1, transparent: true, opacity: 0.6 }));
      stick(cach, l * 0.58, -0.22, 0.49); cach.scale.set(1.15, 0.8, 0.2);
    }
    const nose = mesh(sphere(0.045, 18), cream); stick(nose, 0, -0.08, 0.505);

    this.lip = mesh(sphere(0.1, 26), new THREE.MeshStandardMaterial({ color: '#6b2233', roughness: 0.6 }));
    stick(this.lip, 0, -0.4, 0.484);
    this.tongue = mesh(sphere(0.062, 18), matte('#f0705c'));
    stick(this.tongue, 0, -0.45, 0.497);
    this.smile = mesh(new THREE.TorusGeometry(0.105, 0.013, 10, 30, Math.PI * 0.8), dark);
    stick(this.smile, 0, -0.28, 0.503); this.smile.rotateZ(Math.PI * 1.1);

    // Nightcap: chained segments that lag behind when moving
    const fabric = matte('#34459c'), stripe = matte('#fff1d6'), gold = matte('#ffd166', { emissive: '#ffb238', emissiveIntensity: 0.7 }), figure = extrude(starShape(0.1), 0.012, 0.006);
    const rim = mesh(new THREE.TorusGeometry(0.375, 0.075, 16, 48), stripe, c, 0.03, 0.33, -0.02);
    rim.rotation.set(Math.PI / 2 - 0.12, 0.13, 0);
    let parent = group(c, 0.03, 0.35, -0.02);
    parent.rotation.set(-0.12, 0, -0.13); this.base = parent;
    const N = 7;
    for (let i = 0; i < N; i++) {
      const r0 = 0.37 * (1 - i / N) ** 0.8 + 0.035, r1 = 0.37 * (1 - (i + 1) / N) ** 0.8 + 0.035, height = 0.125;
      mesh(new THREE.CylinderGeometry(r1, r0, height + 0.02, 34), fabric, parent, 0, height / 2, 0);
      mesh(sphere(r1, 30), fabric, parent, 0, height, 0).scale.y = 0.35;
      // Embroidered little stars, spread around
      for (let k = 0; k < (i < 4 ? 5 - i : 0); k++) {
        const a = (k / (5 - i)) * Math.PI * 2 + i * 0.75 + 0.2, r = (r0 + r1) / 2 + 0.004, e = mesh(figure, gold, parent, Math.sin(a) * r, height * 0.5, Math.cos(a) * r);
        e.rotation.set(0, a, 0); e.rotateX(-Math.atan((r0 - r1) / height)); e.rotateZ(i + k); e.scale.setScalar(k % 2 ? 0.62 : 0.95); e.castShadow = false;
      }
      const s = group(parent, 0, height, 0);
      this.cap.push(s); parent = s;
    }
    // The tip has a star that brightens with the voice
    this.star = matte('#ffd97a', { emissive: '#ffb83e', emissiveIntensity: 1 });
    mesh(extrude(starShape(0.3), 0.05, 0.03), this.star, parent, 0, 0.13, 0);

    for (const l of [-1, 1]) {
      const m = group(this.root, l * 0.62, -0.3, 0.16);
      mesh(sphere(0.115, 24), stripe, m).scale.set(0.9, 1.05, 0.7);
      mesh(sphere(0.05, 16), stripe, m, -l * 0.09, 0.03, 0.02).scale.set(1, 1.25, 0.9);
      mesh(new THREE.TorusGeometry(0.07, 0.03, 10, 24), fabric, m, 0, -0.105, 0).rotation.x = Math.PI / 2;
      this.hands.push(m);
    }

    const z = new THREE.Shape([[0, 1], [1, 1], [1, 0.76], [0.42, 0.24], [1, 0.24], [1, 0], [0, 0], [0, 0.24], [0.58, 0.76], [0, 0.76]].map(([x, y]) => new THREE.Vector2(x - 0.5, y - 0.5)));
    for (let i = 0; i < 3; i++) {
      const m = mesh(new THREE.ExtrudeGeometry(z, { depth: 0.2, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffe2a8', emissiveIntensity: 0.4, transparent: true }), this.root);
      m.castShadow = false;
      this.zees.push(m);
    }
    this.root.traverse((o) => { o.receiveShadow = false; });
  }

  /** Something hit her: `side` is -1 if it was on her left on screen and 1 if it was on the right. */
  receiveHit(side: number) { this.fright = 1; this.sideHit = side; }

  update(dt: number, t: number) {
    this.fright = approach(this.fright, 0, 4.5, dt);
    this.sleep = approach(this.sleep, this.asleep ? 1 : 0, this.asleep ? 3 : 5, dt);
    this.openness = approach(this.openness, clamp(this.mouth), 26, dt);
    this.gesture = approach(this.gesture, this.mouth > 0.06 ? 1 : 0, 3, dt);
    const s = this.sleep, a = this.openness;

    const snore = Math.sin(t * 1.5) * 0.5 + 0.5;
    this.body.position.y = Math.sin(t * 1.35) * 0.035 + a * 0.02;
    this.body.rotation.set(0.16 * s + a * -0.05, Math.sin(t * 0.7) * 0.1 * (1 - s) + this.gaze.x * 0.28, 0.24 * s + Math.sin(t * 1.9) * 0.05 * this.gesture - this.sideHit * this.fright * 0.2);
    const inf = 1 + snore * 0.035 * s + a * 0.018;
    this.body.scale.set(inf, inf, inf);

    const cycle = t % 4.3, wink = cycle < 0.16 ? 1 - Math.abs(cycle - 0.08) / 0.08 : 0;
    const closing = Math.max(s, wink, this.fright > 0.35 ? 1 : 0);
    for (const g of this.balloons) { g.visible = closing < 0.75; g.scale.y = 1 - closing * 0.85; }
    for (const p of this.closed) p.visible = closing >= 0.75;
    this.cream.emissiveIntensity = approach(this.cream.emissiveIntensity, this.glow, 2, dt);
    this.star.emissiveIntensity = 0.9 + a * 1.6 + Math.sin(t * 2.2) * 0.15;
    const light = 1 - s * 0.35 + a * 0.3;
    this.halo.position.y = this.body.position.y; this.halo.scale.setScalar(2.7 + a * 0.18 + Math.sin(t * 0.9) * 0.05);
    this.halo.material.opacity = approach(this.halo.material.opacity, light * 0.62, 6, dt);
    for (const o of this.eyes) o.position.set(this.gaze.x * 0.024, this.gaze.y * 0.026, 0);
    this.brows.forEach((c) => { c.position.y = 0.215 + a * 0.02 - s * 0.03; });

    const snoring = s > 0.5 ? 0.24 + snore * 0.2 : 0;
    const mouth = Math.max(a, snoring);
    this.lip.scale.set(0.62 + mouth * 0.3, Math.max(0.001, mouth * 0.95), 0.32);
    this.lip.visible = this.tongue.visible = mouth > 0.07;
    this.tongue.scale.set(0.8, mouth * 0.45, 0.25);
    this.smile.visible = mouth <= 0.07;

    // Inertia of the nightcap depending on how the moon moved
    const p = this.root.position;
    if (dt > 0) this.speed.lerp(V().copy(p).sub(this.previous).divideScalar(dt), 1 - Math.exp(-6 * dt));
    this.previous.copy(p);
    const drag = clamp(this.speed.x * 0.05, -0.3, 0.3);
    this.fallTarget = approach(this.fallTarget, this.fall, 1.6, dt); this.base.rotation.z = -0.13 * this.fallTarget;
    this.cap.forEach((g, i) => {
      g.rotation.z = (-0.24 - i * 0.035) * this.fallTarget + drag + Math.sin(t * 1.6 - i * 0.5) * 0.035;
      g.rotation.x = clamp(-this.speed.y * 0.03, -0.2, 0.2);
    });

    this.hands.forEach((m, i) => {
      const l = i ? 1 : -1, f = t * 2.6 + i * 1.7;
      m.position.set(l * (0.62 + 0.05 * this.gesture), -0.3 - 0.08 * s + (Math.sin(f) * 0.09 + 0.12) * this.gesture + Math.sin(t * 1.35 + i) * 0.02, 0.16 + 0.08 * this.gesture);
      m.rotation.set(-0.3 * this.gesture, 0, -l * (0.2 + 0.4 * this.gesture + Math.sin(f) * 0.18 * this.gesture));
    });
    this.zees.forEach((z, i) => {
      const c = (t * 0.32 + i / 3) % 1;
      z.position.set(-0.42 - c * 0.45 + Math.sin(c * 7 + i) * 0.05, 0.42 + c * 0.75, 0.2);
      z.scale.setScalar(0.07 + c * 0.12);
      z.rotation.z = Math.sin(c * 5) * 0.25;
      (z.material as THREE.MeshStandardMaterial).opacity = Math.sin(c * Math.PI) * s;
      z.visible = s > 0.03;
    });
  }
}
