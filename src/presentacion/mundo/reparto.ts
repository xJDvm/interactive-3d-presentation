import { THREE, V, malla, grupo, mate, caja, esfera, lienzo, escribir, azar } from './base';
import type { Aspecto } from './persona';

/** Gente de relleno: rivales, familia, público. La misma semilla da siempre la misma persona. */
export function extra(semilla: number): Aspecto {
  const r = azar(semilla * 97 + 5), de = <T,>(l: T[]) => l[Math.floor(r() * l.length)];
  const peinado = de<Aspecto['peinado']>(['corto', 'copete', 'largo', 'liso', 'ondas', 'flequillo']), larga = ['largo', 'liso', 'ondas'].includes(peinado);
  return {
    piel: de(['#edbd98', '#e0a57c', '#c98d65', '#f1c3a0']), pelo: de(['#2a2530', '#4a2f24', '#6b4a35', '#8d8a94']), peinado,
    ropa: de(['#3f8f9c', '#d98a4a', '#5f7fc0', '#7a9c5c', '#b8604f', '#e0c27a']), pantalon: de(['#33415f', '#5a4a48', '#f7dfb4']), zapatos: de(['#f3ead9', '#4a3a38']),
    vestido: larga && r() < 0.5, lentes: r() < 0.3 ? '#2c2c34' : undefined, risa: r() < 0.4,
  };
}

/** Papelitos que caen. Se encienden con `activo` y vuelven a empezar solos. */
export class Confeti {
  raiz: THREE.InstancedMesh;
  activo = 0;
  private p: { x: number; z: number; f: number; v: number; g: number }[] = [];
  private o = new THREE.Object3D();
  constructor(private n = 130, private ancho = 11, private alto = 9, colores = ['#ffd166', '#ff8a5c', '#5cc8d7', '#fff3d6', '#8fa8ff']) {
    this.raiz = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.06 }), n);
    this.raiz.frustumCulled = false;
    const r = azar(17);
    for (let i = 0; i < n; i++) { this.p.push({ x: (r() - 0.5) * ancho, z: (r() - 0.5) * 5 + 1, f: r(), v: 0.16 + r() * 0.14, g: r() * 6 }); this.raiz.setColorAt(i, new THREE.Color(colores[i % colores.length])); }
  }
  actualizar(dt: number, t: number) {
    this.raiz.visible = this.activo > 0.01;
    if (!this.raiz.visible) return;
    this.p.forEach((p, i) => {
      p.f = (p.f + dt * p.v) % 1;
      this.o.position.set(p.x + Math.sin(t * 1.6 + p.g) * 0.35, this.alto * (1 - p.f), p.z);
      this.o.rotation.set(t * 3 + p.g, t * 2 + p.g, p.g); this.o.scale.setScalar(Math.max(0.0001, this.activo * Math.min(1, (1 - p.f) * 6)));
      this.o.updateMatrix(); this.raiz.setMatrixAt(i, this.o.matrix);
    });
    this.raiz.instanceMatrix.needsUpdate = true;
  }
}

/** Barquilla con `bolas` de helado. `derretir(0..1)` la va dejando triste. */
export class Helado {
  raiz = new THREE.Group();
  private bolas: THREE.Mesh[] = [];
  private gotas: THREE.Mesh[] = [];
  constructor(bolas: number) {
    const cono = malla(new THREE.ConeGeometry(0.17, 0.46, 24), mate('#d9a05c'), this.raiz, 0, 0.23, 0); cono.rotation.x = Math.PI;
    const col = bolas > 1 ? ['#f7b7b0', '#fff3d6', '#9ed8c8'] : ['#e9dcc4'];
    for (let i = 0; i < bolas; i++) { const b = malla(esfera(0.19 - i * 0.02, 22), mate(col[i % 3], { roughness: 0.6 }), this.raiz, 0, 0.55 + i * 0.25, 0); b.userData.y = b.position.y; this.bolas.push(b); }
    for (let i = 0; i < 3; i++) this.gotas.push(malla(esfera(0.045, 10), mate(col[0]), this.raiz, Math.cos(i * 2.1) * 0.13, 0.4, Math.sin(i * 2.1) * 0.13));
    if (bolas > 1) {
      const y = 0.55 + bolas * 0.25 - 0.08;
      malla(esfera(0.07, 16), mate('#d23a45', { roughness: 0.3 }), this.raiz, 0, y, 0);
      const g = malla(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 10), mate('#a8674a'), this.raiz, 0.12, y - 0.02, -0.04); g.rotation.z = -0.4;
      const r = azar(3); for (let i = 0; i < 16; i++) { const a = r() * 6.28, k = Math.floor(r() * bolas); const m = malla(new THREE.CapsuleGeometry(0.01, 0.035, 3, 6), mate(['#ffd166', '#5cc8d7', '#ff8a5c'][i % 3]), this.raiz, Math.cos(a) * 0.17, 0.58 + k * 0.25 + r() * 0.08, Math.sin(a) * 0.17); m.rotation.set(r() * 3, 0, r() * 3); }
    }
    this.derretir(0);
  }
  derretir(q: number) {
    for (const b of this.bolas) { b.scale.set(1 + q * 0.25, 1 - q * 0.65, 1 + q * 0.25); b.position.y = b.userData.y - q * 0.1; }
    this.gotas.forEach((g, i) => { g.visible = q > 0.05; const c = (q * 2.5 + i / 3) % 1; g.position.y = 0.45 - c * 0.5; g.scale.set(0.8, 1.5, 0.8); });
  }
}

/** Letrero con texto que se puede cambiar. */
export class Rotulo {
  malla: THREE.Mesh;
  private puesto = '';
  constructor(private w: number, private h: number, private tinta = '#fff1d0', private fondo?: string) {
    this.malla = malla(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false })); this.malla.castShadow = this.malla.receiveShadow = false;
  }
  poner(texto: string, lineas = 1) {
    if (texto === this.puesto) return; this.puesto = texto;
    const m = this.malla.material as THREE.MeshBasicMaterial; m.map?.dispose();
    m.map = lienzo(Math.round(this.w * 260), Math.round(this.h * 260), (c, w, h) => { if (this.fondo) { c.fillStyle = this.fondo; c.fillRect(0, 0, w, h); } c.fillStyle = this.tinta; escribir(c, texto, w / 2, h / 2 + h * 0.03, w * 0.92, h * 0.72 / lineas, lineas); });
    m.needsUpdate = true;
  }
}

/** Cono de luz visible, como el de un reflector. La luz de verdad la ponen los faroles de la escena. */
export function reflector(color = '#ffe9b0') {
  const g = new THREE.Group(), alto = 9;
  const geo = new THREE.CylinderGeometry(0.12, 1.25, alto, 40, 1, true); geo.translate(0, alto / 2, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, f: { value: 0 } },
    vertexShader: 'varying float y; void main(){ y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 c; uniform float f; varying float y; void main(){ gl_FragColor = vec4(c, f * (0.05 + 0.3 * y * y)); }',
  });
  const cono = new THREE.Mesh(geo, mat); g.add(cono);
  const charco = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); charco.rotation.x = -Math.PI / 2; charco.position.y = 0.03; g.add(charco);
  return { g, fuerza: (f: number) => { mat.uniforms.f.value = f; (charco.material as THREE.MeshBasicMaterial).opacity = f * 0.28; g.visible = f > 0.01; } };
}

/** Guirnalda de bombillos entre dos puntos. */
export function guirnalda(padre: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, n = 12, caida = 0.7) {
  const g = grupo(padre), curva = new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).add(V(0, -caida * 2, 0)), b);
  malla(new THREE.TubeGeometry(curva, 30, 0.015, 5), mate('#26306b'), g).castShadow = false;
  const luz = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffb648', emissiveIntensity: 0 });
  for (let i = 1; i < n; i++) { const p = curva.getPoint(i / n); malla(esfera(0.08, 12), luz, g, p.x, p.y - 0.09, p.z).castShadow = false; }
  return luz;
}

export const mueble = (w: number, h: number, d: number, c: string, p: THREE.Object3D, x: number, y: number, z: number, r = 0.06) => malla(caja(w, h, d, r), mate(c), p, x, y, z);
