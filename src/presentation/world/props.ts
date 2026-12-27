import { THREE, V, mesh, group, matte, sphere, blob, box, randomizer, noise, extrude, heartShape } from './base';

const color = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);

/** Height of the grass at a distance `d` from the center of an island of radius `r`. */
export const islandHeight = (d: number, r: number, hill = 0.35) => hill * (1 - Math.min(1, d / r) ** 2.5);

export function island(r: number, seed: number, o: { grass?: string; grass2?: string; soil?: string; hill?: number; depth?: number } = {}) {
  const { grass = '#8fbf5a', grass2 = '#6fa54c', soil = '#a8674a', hill = 0.35, depth = r * 1.05 } = o;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) { const d = (r * i) / 20; pts.push(new THREE.Vector2(d, islandHeight(d, r, hill))); }
  pts.push(new THREE.Vector2(r * 1.045, -0.12), new THREE.Vector2(r * 1.03, -0.3), new THREE.Vector2(r * 0.96, -0.42));
  for (let i = 1; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(r * 0.95 * (1 - t) ** 0.72, -0.42 - depth * t ** 1.15)); }
  const g = new THREE.LatheGeometry(pts, 72);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x), d = Math.hypot(v.x, v.z);
    const cx = Math.cos(a), cz = Math.sin(a);
    const wave = noise(cx * 1.6 + seed, 0, cz * 1.6) * 0.09 * Math.min(1, (d / r) ** 3);
    let f = 1 + wave, dy = 0, c: THREE.Color;
    if (v.y < -0.36) {
      const q = noise(cx * 3 + seed, v.y * 1.4, cz * 3) + 0.6 * noise(cx * 7, v.y * 3 + seed, cz * 7);
      f += q * 0.13; dy = q * 0.12;
      const layer = Math.sin(v.y * 5 + q * 1.4) * 0.5 + 0.5;
      c = color(soil, '#7a4640', Math.min(1, -v.y / depth) * 0.75).lerp(new THREE.Color('#d39a6a'), layer * 0.25);
    } else {
      c = color(grass, grass2, Math.min(1, (d / r) ** 2 * 0.8 + noise(v.x * 0.9, seed, v.z * 0.9) * 0.25 + 0.1));
    }
    p.setXYZ(i, v.x * f, v.y + dy, v.z * f);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, matte('#ffffff', { vertexColors: true, side: THREE.DoubleSide }));
  m.receiveShadow = true; m.castShadow = true;
  return m;
}

/** Spreads instances over the island avoiding taken areas. */
function scatter(n: number, r: number, seed: number, avoid: [number, number, number][], minimum = 0) {
  const rnd = randomizer(seed), out: { x: number; z: number; g: number; s: number; u: number }[] = [];
  for (let i = 0; out.length < n && i < n * 12; i++) {
    const d = Math.sqrt(rnd()) * r * 0.94, a = rnd() * Math.PI * 2, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (d < minimum || avoid.some(([ex, ez, er]) => Math.hypot(x - ex, z - ez) < er)) continue;
    out.push({ x, z, g: rnd() * 6.28, s: 0.7 + rnd() * 0.6, u: rnd() });
  }
  return out;
}

export function grass(parent: THREE.Object3D, r: number, n: number, seed: number, hill = 0.35, avoid: [number, number, number][] = [], tone = '#7fb551') {
  const g = new THREE.ConeGeometry(0.028, 0.2, 4); g.translate(0, 0.09, 0);
  const places = scatter(n, r, seed, avoid);
  const im = new THREE.InstancedMesh(g, matte('#ffffff', { rim: 0.15 }), places.length * 3);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), rnd = randomizer(seed + 9);
  places.forEach((l, i) => {
    for (let k = 0; k < 3; k++) {
      q.setFromEuler(new THREE.Euler((k - 1) * 0.35, l.g, (rnd() - 0.5) * 0.5));
      m.compose(V(l.x + (k - 1) * 0.045, islandHeight(Math.hypot(l.x, l.z), r, hill) - 0.01, l.z), q, V(1, l.s * (k === 1 ? 1.25 : 0.9), 1));
      im.setMatrixAt(i * 3 + k, m);
      im.setColorAt(i * 3 + k, color(tone, '#c3d977', rnd() * 0.5));
    }
  });
  im.receiveShadow = true;
  parent.add(im);
}

export function flowers(parent: THREE.Object3D, r: number, n: number, seed: number, colors: string[], hill = 0.35, avoid: [number, number, number][] = []) {
  const L = scatter(n, r, seed, avoid);
  const stem = new THREE.CylinderGeometry(0.012, 0.016, 0.3, 5); stem.translate(0, 0.15, 0);
  const petal = new THREE.SphereGeometry(0.052, 10, 8); petal.scale(1, 0.45, 0.75); petal.translate(0.058, 0, 0);
  const stems = new THREE.InstancedMesh(stem, matte('#5f9a48'), L.length);
  const petals = new THREE.InstancedMesh(petal, matte('#ffffff'), L.length * 5);
  const centers = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 10, 8), matte('#ffd45e'), L.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  L.forEach((l, i) => {
    const y = islandHeight(Math.hypot(l.x, l.z), r, hill);
    m.compose(V(l.x, y, l.z), q.identity(), V(1, l.s, 1)); stems.setMatrixAt(i, m);
    const headPitch = V(l.x, y + 0.3 * l.s, l.z);
    q.setFromEuler(new THREE.Euler(0.55, l.g * 0.15, 0));
    for (let k = 0; k < 5; k++) {
      q2.setFromAxisAngle(V(0, 1, 0), (k / 5) * Math.PI * 2 + l.g);
      m.compose(headPitch, q.clone().multiply(q2), V(l.s, l.s, l.s)); petals.setMatrixAt(i * 5 + k, m);
      petals.setColorAt(i * 5 + k, new THREE.Color(colors[Math.floor(l.u * colors.length)]));
    }
    m.compose(headPitch.add(V(0, 0.012, 0.01)), q, V(l.s, l.s, l.s)); centers.setMatrixAt(i, m);
  });
  for (const im of [stems, petals, centers]) { im.castShadow = true; parent.add(im); }
}

/** Rain tree: a wide, umbrella-shaped crown. */
export function rainTree(seed: number, height = 3, width = 2, sheets = ['#6fa04a', '#8bb955', '#5a8c45']) {
  const g = new THREE.Group(), rnd = randomizer(seed), wood = matte('#7b4f3c');
  const cup = group(g, 0, height, 0);
  const trunk = new THREE.CatmullRomCurve3([V(0, -0.15, 0), V(0.1, height * 0.25, 0.03), V(-0.06, height * 0.5, 0), V(0.02, height * 0.72, 0)]);
  mesh(new THREE.TubeGeometry(trunk, 20, 0.15 * (height / 3), 12), wood, g);
  mesh(new THREE.CylinderGeometry(0.15 * (height / 3), 0.32 * (height / 3), 0.5, 14), wood, g, 0.02, 0.08, 0);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(), d = width * (0.52 + rnd() * 0.18);
    const end = V(Math.cos(a) * d, height * 0.98, Math.sin(a) * d);
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.02, height * 0.6, 0), V(end.x * 0.45, height * 0.82, end.z * 0.45), end]), 10, 0.055 * (height / 3), 7), wood, g);
    const m = mesh(blob(width * 0.44, seed + i * 3.1, 0.1), matte(sheets[i % sheets.length], { rim: 0.45 }), cup, end.x, 0.05 + rnd() * 0.18, end.z);
    m.scale.y = 0.55;
  }
  const c = mesh(blob(width * 0.62, seed + 40, 0.1), matte(sheets[1], { rim: 0.45 }), cup, 0, 0.32, 0);
  c.scale.y = 0.55;
  g.userData.cup = cup;
  return g;
}

export function house(wall = '#fbe6c4', roof = '#d9604c', door = '#3f7f8c') {
  const g = new THREE.Group(), wood = matte('#f7f0e2');
  mesh(box(1.7, 1.25, 1.4, 0.08), matte(wall), g, 0, 0.6, 0);
  const tri = new THREE.Shape([new THREE.Vector2(-1.08, 0), new THREE.Vector2(1.08, 0), new THREE.Vector2(0, 0.88)]);
  mesh(extrude(tri, 1.55, 0.05), matte(roof), g, 0, 1.2, 0);
  mesh(box(0.26, 0.6, 0.26, 0.04), matte('#c98a6a'), g, 0.55, 1.75, -0.25);
  mesh(box(0.44, 0.78, 0.1, 0.05), matte(door), g, -0.36, 0.4, 0.7);
  mesh(sphere(0.03, 10), matte('#ffd45e'), g, -0.22, 0.4, 0.765);
  const light = new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffb648', emissiveIntensity: 2 });
  mesh(box(0.46, 0.44, 0.06, 0.03), wood, g, 0.4, 0.72, 0.7);
  mesh(box(0.36, 0.34, 0.06, 0.02), light, g, 0.4, 0.72, 0.712);
  mesh(box(0.035, 0.34, 0.07, 0.01), wood, g, 0.4, 0.72, 0.72);
  mesh(box(0.36, 0.035, 0.07, 0.01), wood, g, 0.4, 0.72, 0.72);
  mesh(box(0.56, 0.12, 0.2, 0.03), matte('#c98a6a'), g, 0.4, 0.44, 0.78);
  for (let i = 0; i < 5; i++) mesh(sphere(0.055, 10), matte(['#ff8a5c', '#ffd166', '#f0705c'][i % 3]), g, 0.2 + i * 0.1, 0.53, 0.8);
  mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 22), light, g, 0, 1.56, 0.84).rotation.x = Math.PI / 2;
  return g;
}

export function heart3d(c = '#f0705c', s = 1) {
  return mesh(extrude(heartShape(s), 0.16 * s, 0.07 * s), matte(c, { roughness: 0.55, rim: 0.5 }));
}

/** Hearts springing from a point of the world. */
export class Burst {
  root = new THREE.Group();
  active = 0;
  private list: { m: THREE.Mesh; d: number; a: number; r: number; v: number }[] = [];
  constructor(n = 26) {
    const g = extrude(heartShape(0.34), 0.06, 0.03), mats = ['#f0705c', '#ff9e7a', '#e4574c', '#ffc3a0'].map((c) => matte(c, { roughness: 0.5, emissive: c, emissiveIntensity: 0.25 }));
    const rnd = randomizer(5);
    for (let i = 0; i < n; i++) {
      const m = mesh(g, mats[i % 4], this.root); m.castShadow = false;
      this.list.push({ m, d: i / n, a: rnd() * 6.28, r: 0.9 + rnd() * 2.1, v: 0.75 + rnd() * 0.5 });
    }
  }
  update(t: number) {
    this.root.visible = this.active > 0.01;
    for (const { m, d, a, r, v } of this.list) {
      const c = (t * 0.28 * v + d) % 1;
      m.position.set(Math.cos(a) * r * c ** 0.6, c * 3.6, Math.sin(a) * r * 0.5 * c);
      m.rotation.set(0, Math.sin(t * 1.3 + a) * 0.6, Math.sin(t * 2 + a) * 0.25);
      m.scale.setScalar(Math.sin(c * Math.PI) ** 0.5 * this.active + 0.0001);
    }
  }
}
