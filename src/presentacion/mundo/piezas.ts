import { THREE, V, malla, grupo, mate, esfera, masa, caja, azar, ruido, extruir, formaCorazon } from './base';

const color = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);

/** Altura del pasto a una distancia `d` del centro de una isla de radio `r`. */
export const alturaIsla = (d: number, r: number, loma = 0.35) => loma * (1 - Math.min(1, d / r) ** 2.5);

export function isla(r: number, semilla: number, o: { pasto?: string; pasto2?: string; tierra?: string; loma?: number; hondo?: number } = {}) {
  const { pasto = '#8fbf5a', pasto2 = '#6fa54c', tierra = '#a8674a', loma = 0.35, hondo = r * 1.05 } = o;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) { const d = (r * i) / 20; pts.push(new THREE.Vector2(d, alturaIsla(d, r, loma))); }
  pts.push(new THREE.Vector2(r * 1.045, -0.12), new THREE.Vector2(r * 1.03, -0.3), new THREE.Vector2(r * 0.96, -0.42));
  for (let i = 1; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(r * 0.95 * (1 - t) ** 0.72, -0.42 - hondo * t ** 1.15)); }
  const g = new THREE.LatheGeometry(pts, 72);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const a = Math.atan2(v.z, v.x), d = Math.hypot(v.x, v.z);
    const cx = Math.cos(a), cz = Math.sin(a);
    const onda = ruido(cx * 1.6 + semilla, 0, cz * 1.6) * 0.09 * Math.min(1, (d / r) ** 3);
    let f = 1 + onda, dy = 0, c: THREE.Color;
    if (v.y < -0.36) {
      const q = ruido(cx * 3 + semilla, v.y * 1.4, cz * 3) + 0.6 * ruido(cx * 7, v.y * 3 + semilla, cz * 7);
      f += q * 0.13; dy = q * 0.12;
      const capa = Math.sin(v.y * 5 + q * 1.4) * 0.5 + 0.5;
      c = color(tierra, '#7a4640', Math.min(1, -v.y / hondo) * 0.75).lerp(new THREE.Color('#d39a6a'), capa * 0.25);
    } else {
      c = color(pasto, pasto2, Math.min(1, (d / r) ** 2 * 0.8 + ruido(v.x * 0.9, semilla, v.z * 0.9) * 0.25 + 0.1));
    }
    p.setXYZ(i, v.x * f, v.y + dy, v.z * f);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mate('#ffffff', { vertexColors: true, side: THREE.DoubleSide }));
  m.receiveShadow = true; m.castShadow = true;
  return m;
}

/** Reparte instancias sobre la isla evitando zonas ocupadas. */
function repartir(n: number, r: number, semilla: number, evitar: [number, number, number][], minimo = 0) {
  const rnd = azar(semilla), out: { x: number; z: number; g: number; s: number; u: number }[] = [];
  for (let i = 0; out.length < n && i < n * 12; i++) {
    const d = Math.sqrt(rnd()) * r * 0.94, a = rnd() * Math.PI * 2, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (d < minimo || evitar.some(([ex, ez, er]) => Math.hypot(x - ex, z - ez) < er)) continue;
    out.push({ x, z, g: rnd() * 6.28, s: 0.7 + rnd() * 0.6, u: rnd() });
  }
  return out;
}

export function pasto(padre: THREE.Object3D, r: number, n: number, semilla: number, loma = 0.35, evitar: [number, number, number][] = [], tono = '#7fb551') {
  const g = new THREE.ConeGeometry(0.028, 0.2, 4); g.translate(0, 0.09, 0);
  const lugares = repartir(n, r, semilla, evitar);
  const im = new THREE.InstancedMesh(g, mate('#ffffff', { borde: 0.15 }), lugares.length * 3);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), rnd = azar(semilla + 9);
  lugares.forEach((l, i) => {
    for (let k = 0; k < 3; k++) {
      q.setFromEuler(new THREE.Euler((k - 1) * 0.35, l.g, (rnd() - 0.5) * 0.5));
      m.compose(V(l.x + (k - 1) * 0.045, alturaIsla(Math.hypot(l.x, l.z), r, loma) - 0.01, l.z), q, V(1, l.s * (k === 1 ? 1.25 : 0.9), 1));
      im.setMatrixAt(i * 3 + k, m);
      im.setColorAt(i * 3 + k, color(tono, '#c3d977', rnd() * 0.5));
    }
  });
  im.receiveShadow = true;
  padre.add(im);
}

export function flores(padre: THREE.Object3D, r: number, n: number, semilla: number, colores: string[], loma = 0.35, evitar: [number, number, number][] = []) {
  const L = repartir(n, r, semilla, evitar);
  const tallo = new THREE.CylinderGeometry(0.012, 0.016, 0.3, 5); tallo.translate(0, 0.15, 0);
  const petalo = new THREE.SphereGeometry(0.052, 10, 8); petalo.scale(1, 0.45, 0.75); petalo.translate(0.058, 0, 0);
  const tallos = new THREE.InstancedMesh(tallo, mate('#5f9a48'), L.length);
  const petalos = new THREE.InstancedMesh(petalo, mate('#ffffff'), L.length * 5);
  const centros = new THREE.InstancedMesh(new THREE.SphereGeometry(0.036, 10, 8), mate('#ffd45e'), L.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  L.forEach((l, i) => {
    const y = alturaIsla(Math.hypot(l.x, l.z), r, loma);
    m.compose(V(l.x, y, l.z), q.identity(), V(1, l.s, 1)); tallos.setMatrixAt(i, m);
    const cab = V(l.x, y + 0.3 * l.s, l.z);
    q.setFromEuler(new THREE.Euler(0.55, l.g * 0.15, 0));
    for (let k = 0; k < 5; k++) {
      q2.setFromAxisAngle(V(0, 1, 0), (k / 5) * Math.PI * 2 + l.g);
      m.compose(cab, q.clone().multiply(q2), V(l.s, l.s, l.s)); petalos.setMatrixAt(i * 5 + k, m);
      petalos.setColorAt(i * 5 + k, new THREE.Color(colores[Math.floor(l.u * colores.length)]));
    }
    m.compose(cab.add(V(0, 0.012, 0.01)), q, V(l.s, l.s, l.s)); centros.setMatrixAt(i, m);
  });
  for (const im of [tallos, petalos, centros]) { im.castShadow = true; padre.add(im); }
}

/** Samán: copa ancha en forma de sombrilla. */
export function saman(semilla: number, alto = 3, ancho = 2, hojas = ['#6fa04a', '#8bb955', '#5a8c45']) {
  const g = new THREE.Group(), rnd = azar(semilla), madera = mate('#7b4f3c');
  const copa = grupo(g, 0, alto, 0);
  const tronco = new THREE.CatmullRomCurve3([V(0, -0.15, 0), V(0.1, alto * 0.25, 0.03), V(-0.06, alto * 0.5, 0), V(0.02, alto * 0.72, 0)]);
  malla(new THREE.TubeGeometry(tronco, 20, 0.15 * (alto / 3), 12), madera, g);
  malla(new THREE.CylinderGeometry(0.15 * (alto / 3), 0.32 * (alto / 3), 0.5, 14), madera, g, 0.02, 0.08, 0);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd(), d = ancho * (0.52 + rnd() * 0.18);
    const fin = V(Math.cos(a) * d, alto * 0.98, Math.sin(a) * d);
    malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.02, alto * 0.6, 0), V(fin.x * 0.45, alto * 0.82, fin.z * 0.45), fin]), 10, 0.055 * (alto / 3), 7), madera, g);
    const m = malla(masa(ancho * 0.44, semilla + i * 3.1, 0.1), mate(hojas[i % hojas.length], { borde: 0.45 }), copa, fin.x, 0.05 + rnd() * 0.18, fin.z);
    m.scale.y = 0.55;
  }
  const c = malla(masa(ancho * 0.62, semilla + 40, 0.1), mate(hojas[1], { borde: 0.45 }), copa, 0, 0.32, 0);
  c.scale.y = 0.55;
  g.userData.copa = copa;
  return g;
}

export function casa(pared = '#fbe6c4', techo = '#d9604c', puerta = '#3f7f8c') {
  const g = new THREE.Group(), madera = mate('#f7f0e2');
  malla(caja(1.7, 1.25, 1.4, 0.08), mate(pared), g, 0, 0.6, 0);
  const tri = new THREE.Shape([new THREE.Vector2(-1.08, 0), new THREE.Vector2(1.08, 0), new THREE.Vector2(0, 0.88)]);
  malla(extruir(tri, 1.55, 0.05), mate(techo), g, 0, 1.2, 0);
  malla(caja(0.26, 0.6, 0.26, 0.04), mate('#c98a6a'), g, 0.55, 1.75, -0.25);
  malla(caja(0.44, 0.78, 0.1, 0.05), mate(puerta), g, -0.36, 0.4, 0.7);
  malla(esfera(0.03, 10), mate('#ffd45e'), g, -0.22, 0.4, 0.765);
  const luz = new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffb648', emissiveIntensity: 2 });
  malla(caja(0.46, 0.44, 0.06, 0.03), madera, g, 0.4, 0.72, 0.7);
  malla(caja(0.36, 0.34, 0.06, 0.02), luz, g, 0.4, 0.72, 0.712);
  malla(caja(0.035, 0.34, 0.07, 0.01), madera, g, 0.4, 0.72, 0.72);
  malla(caja(0.36, 0.035, 0.07, 0.01), madera, g, 0.4, 0.72, 0.72);
  malla(caja(0.56, 0.12, 0.2, 0.03), mate('#c98a6a'), g, 0.4, 0.44, 0.78);
  for (let i = 0; i < 5; i++) malla(esfera(0.055, 10), mate(['#ff8a5c', '#ffd166', '#f0705c'][i % 3]), g, 0.2 + i * 0.1, 0.53, 0.8);
  malla(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 22), luz, g, 0, 1.56, 0.84).rotation.x = Math.PI / 2;
  return g;
}

export function corazon3d(c = '#f0705c', s = 1) {
  return malla(extruir(formaCorazon(s), 0.16 * s, 0.07 * s), mate(c, { roughness: 0.55, borde: 0.5 }));
}

/** Corazones que brotan de un punto del mundo. */
export class Brote {
  raiz = new THREE.Group();
  activo = 0;
  private lista: { m: THREE.Mesh; d: number; a: number; r: number; v: number }[] = [];
  constructor(n = 26) {
    const g = extruir(formaCorazon(0.34), 0.06, 0.03), mats = ['#f0705c', '#ff9e7a', '#e4574c', '#ffc3a0'].map((c) => mate(c, { roughness: 0.5, emissive: c, emissiveIntensity: 0.25 }));
    const rnd = azar(5);
    for (let i = 0; i < n; i++) {
      const m = malla(g, mats[i % 4], this.raiz); m.castShadow = false;
      this.lista.push({ m, d: i / n, a: rnd() * 6.28, r: 0.9 + rnd() * 2.1, v: 0.75 + rnd() * 0.5 });
    }
  }
  actualizar(t: number) {
    this.raiz.visible = this.activo > 0.01;
    for (const { m, d, a, r, v } of this.lista) {
      const c = (t * 0.28 * v + d) % 1;
      m.position.set(Math.cos(a) * r * c ** 0.6, c * 3.6, Math.sin(a) * r * 0.5 * c);
      m.rotation.set(0, Math.sin(t * 1.3 + a) * 0.6, Math.sin(t * 2 + a) * 0.25);
      m.scale.setScalar(Math.sin(c * Math.PI) ** 0.5 * this.activo + 0.0001);
    }
  }
}
