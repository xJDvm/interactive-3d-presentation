import { THREE, V, mesh, group, matte, box, sphere, canvas, write, randomizer } from './base';
import type { Look } from './person';

/** Background people: rivals, family, audience. The same seed always gives the same person. */
export function extra(seed: number): Look {
  const r = randomizer(seed * 97 + 5), from = <T,>(l: T[]) => l[Math.floor(r() * l.length)];
  const hairstyle = from<Look['hairstyle']>(['short', 'quiff', 'long', 'plain', 'wavy', 'bangs']), long = ['long', 'plain', 'wavy'].includes(hairstyle);
  return {
    skin: from(['#edbd98', '#e0a57c', '#c98d65', '#f1c3a0']), hair: from(['#2a2530', '#4a2f24', '#6b4a35', '#8d8a94']), hairstyle,
    clothes: from(['#3f8f9c', '#d98a4a', '#5f7fc0', '#7a9c5c', '#b8604f', '#e0c27a']), trousers: from(['#33415f', '#5a4a48', '#f7dfb4']), shoes: from(['#f3ead9', '#4a3a38']),
    dress: long && r() < 0.5, glasses: r() < 0.3 ? '#2c2c34' : undefined, laugh: r() < 0.4,
  };
}

/** Falling confetti. Turned on with `active`; the pieces start over by themselves. */
export class Confetti {
  root: THREE.InstancedMesh;
  active = 0;
  private p: { x: number; z: number; f: number; v: number; g: number }[] = [];
  private o = new THREE.Object3D();
  constructor(private n = 130, private width = 11, private height = 9, colors = ['#ffd166', '#ff8a5c', '#5cc8d7', '#fff3d6', '#8fa8ff']) {
    this.root = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.06 }), n);
    this.root.frustumCulled = false;
    const r = randomizer(17);
    for (let i = 0; i < n; i++) { this.p.push({ x: (r() - 0.5) * width, z: (r() - 0.5) * 5 + 1, f: r(), v: 0.16 + r() * 0.14, g: r() * 6 }); this.root.setColorAt(i, new THREE.Color(colors[i % colors.length])); }
  }
  update(dt: number, t: number) {
    this.root.visible = this.active > 0.01;
    if (!this.root.visible) return;
    this.p.forEach((p, i) => {
      p.f = (p.f + dt * p.v) % 1;
      this.o.position.set(p.x + Math.sin(t * 1.6 + p.g) * 0.35, this.height * (1 - p.f), p.z);
      this.o.rotation.set(t * 3 + p.g, t * 2 + p.g, p.g); this.o.scale.setScalar(Math.max(0.0001, this.active * Math.min(1, (1 - p.f) * 6)));
      this.o.updateMatrix(); this.root.setMatrixAt(i, this.o.matrix);
    });
    this.root.instanceMatrix.needsUpdate = true;
  }
}

/** Cone with `scoops` of ice cream. `melt(0..1)` gradually makes it sad. */
export class IceCream {
  root = new THREE.Group();
  private scoops: THREE.Mesh[] = [];
  private drops: THREE.Mesh[] = [];
  constructor(scoops: number) {
    const cone = mesh(new THREE.ConeGeometry(0.17, 0.46, 24), matte('#d9a05c'), this.root, 0, 0.23, 0); cone.rotation.x = Math.PI;
    const col = scoops > 1 ? ['#f7b7b0', '#fff3d6', '#9ed8c8'] : ['#e9dcc4'];
    for (let i = 0; i < scoops; i++) { const b = mesh(sphere(0.19 - i * 0.02, 22), matte(col[i % 3], { roughness: 0.6 }), this.root, 0, 0.55 + i * 0.25, 0); b.userData.y = b.position.y; this.scoops.push(b); }
    for (let i = 0; i < 3; i++) this.drops.push(mesh(sphere(0.045, 10), matte(col[0]), this.root, Math.cos(i * 2.1) * 0.13, 0.4, Math.sin(i * 2.1) * 0.13));
    if (scoops > 1) {
      const y = 0.55 + scoops * 0.25 - 0.08;
      mesh(sphere(0.07, 16), matte('#d23a45', { roughness: 0.3 }), this.root, 0, y, 0);
      const g = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 10), matte('#a8674a'), this.root, 0.12, y - 0.02, -0.04); g.rotation.z = -0.4;
      const r = randomizer(3); for (let i = 0; i < 16; i++) { const a = r() * 6.28, k = Math.floor(r() * scoops); const m = mesh(new THREE.CapsuleGeometry(0.01, 0.035, 3, 6), matte(['#ffd166', '#5cc8d7', '#ff8a5c'][i % 3]), this.root, Math.cos(a) * 0.17, 0.58 + k * 0.25 + r() * 0.08, Math.sin(a) * 0.17); m.rotation.set(r() * 3, 0, r() * 3); }
    }
    this.melt(0);
  }
  melt(q: number) {
    for (const b of this.scoops) { b.scale.set(1 + q * 0.25, 1 - q * 0.65, 1 + q * 0.25); b.position.y = b.userData.y - q * 0.1; }
    this.drops.forEach((g, i) => { g.visible = q > 0.05; const c = (q * 2.5 + i / 3) % 1; g.position.y = 0.45 - c * 0.5; g.scale.set(0.8, 1.5, 0.8); });
  }
}

/** Sign with text that can change. */
export class Sign {
  mesh: THREE.Mesh;
  private placed = '';
  constructor(private w: number, private h: number, private ink = '#fff1d0', private background?: string) {
    this.mesh = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false })); this.mesh.castShadow = this.mesh.receiveShadow = false;
  }
  put(text: string, lines = 1) {
    if (text === this.placed) return; this.placed = text;
    const m = this.mesh.material as THREE.MeshBasicMaterial; m.map?.dispose();
    m.map = canvas(Math.round(this.w * 260), Math.round(this.h * 260), (c, w, h) => { if (this.background) { c.fillStyle = this.background; c.fillRect(0, 0, w, h); } c.fillStyle = this.ink; write(c, text, w / 2, h / 2 + h * 0.03, w * 0.92, h * 0.72 / lines, lines); });
    m.needsUpdate = true;
  }
}

/** Visible cone of light, like a spotlight's. The real light comes from the scene's lamps. */
export function spotlightCone(color = '#ffe9b0') {
  const g = new THREE.Group(), height = 9;
  const geo = new THREE.CylinderGeometry(0.12, 1.25, height, 40, 1, true); geo.translate(0, height / 2, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, f: { value: 0 } },
    vertexShader: 'varying float y; void main(){ y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 c; uniform float f; varying float y; void main(){ gl_FragColor = vec4(c, f * (0.05 + 0.3 * y * y)); }',
  });
  const cone = new THREE.Mesh(geo, mat); g.add(cone);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); puddle.rotation.x = -Math.PI / 2; puddle.position.y = 0.03; g.add(puddle);
  return { g, strength: (f: number) => { mat.uniforms.f.value = f; (puddle.material as THREE.MeshBasicMaterial).opacity = f * 0.28; g.visible = f > 0.01; } };
}

/** String of light bulbs between two points. */
export function garland(parent: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, n = 12, fall = 0.7) {
  const g = group(parent), curve = new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).add(V(0, -fall * 2, 0)), b);
  mesh(new THREE.TubeGeometry(curve, 30, 0.015, 5), matte('#26306b'), g).castShadow = false;
  const light = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffb648', emissiveIntensity: 0 });
  for (let i = 1; i < n; i++) { const p = curve.getPoint(i / n); mesh(sphere(0.08, 12), light, g, p.x, p.y - 0.09, p.z).castShadow = false; }
  return light;
}

export const furniture = (w: number, h: number, d: number, c: string, p: THREE.Object3D, x: number, y: number, z: number, r = 0.06) => mesh(box(w, h, d, r), matte(c), p, x, y, z);
