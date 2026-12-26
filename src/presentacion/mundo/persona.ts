import { THREE, V, malla, grupo, mate, esfera, seguir } from './base';

export interface Aspecto { piel: string; pelo: string; ropa: string; pantalon: string; zapatos: string; peinado: 'corto' | 'largo' }
export type Pose = 'quieto' | 'caminar' | 'saludar' | 'mirar' | 'sentado' | 'manos' | 'celebrar' | 'abrazo';

const NEGRO = new THREE.MeshStandardMaterial({ color: '#2a1c22', roughness: 0.35 });
const BLANCO = new THREE.MeshBasicMaterial({ color: '#ffffff' });

/** Muñeco de plastilina, 1.75 de alto, mirando hacia +z. */
export class Persona {
  raiz = new THREE.Group();
  pose: Pose = 'quieto';
  /** Hacia dónde gira la cabeza (radianes). */
  giroCabeza = 0;
  private cuerpo: THREE.Group;
  private cabeza: THREE.Group;
  private brazos: THREE.Group[] = [];
  private antebrazos: THREE.Group[] = [];
  private piernas: THREE.Group[] = [];
  private rodillas: THREE.Group[] = [];
  private parpados: THREE.Mesh[] = [];
  private cabello?: THREE.Group;
  private fase = Math.random() * 6;
  private a = { b0x: 0, b0z: 0, b1x: 0, b1z: 0, c0: 0, c1: 0, p0: 0, p1: 0, r0: 0, r1: 0, y: 0, cab: 0, inc: 0, ladeo: 0 };

  constructor(o: Aspecto) {
    const piel = mate(o.piel), pelo = mate(o.pelo, { roughness: 0.7 }), ropa = mate(o.ropa), pant = mate(o.pantalon), zap = mate(o.zapatos);
    const falda = o.peinado === 'largo';
    this.cuerpo = grupo(this.raiz);

    // Piernas con rodilla
    for (const l of [-1, 1]) {
      const p = grupo(this.cuerpo, l * 0.125, 0.52, 0);
      malla(new THREE.CapsuleGeometry(0.095, 0.16, 6, 14), falda ? piel : pant, p, 0, -0.12, 0);
      const r = grupo(p, 0, -0.24, 0);
      malla(new THREE.CapsuleGeometry(0.088, 0.13, 6, 14), falda ? piel : pant, r, 0, -0.09, 0);
      const z = malla(esfera(0.125), zap, r, 0, -0.215, 0.045);
      z.scale.set(0.9, 0.58, 1.3);
      this.piernas.push(p); this.rodillas.push(r);
    }

    // Torso: silueta torneada
    const perfil = falda
      ? [[0, 0.44], [0.33, 0.45], [0.345, 0.49], [0.27, 0.68], [0.205, 0.82], [0.215, 0.95], [0.175, 1.07], [0.08, 1.12], [0, 1.12]]
      : [[0, 0.46], [0.2, 0.47], [0.245, 0.53], [0.25, 0.7], [0.245, 0.88], [0.215, 1.02], [0.14, 1.1], [0.07, 1.13], [0, 1.13]];
    const curva = new THREE.SplineCurve(perfil.map(([x, y]) => new THREE.Vector2(x, y)));
    const torso = malla(new THREE.LatheGeometry(curva.getPoints(36).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 32), ropa, this.cuerpo);
    torso.scale.z = 0.82;
    if (falda) {
      const cuello = malla(new THREE.TorusGeometry(0.105, 0.035, 10, 28), pant, this.cuerpo, 0, 1.08, 0);
      cuello.rotation.x = Math.PI / 2;
    } else {
      // Bolsillo y cuello, para que no sea un cilindro liso
      malla(new THREE.TorusGeometry(0.1, 0.038, 10, 28), mate(o.ropa), this.cuerpo, 0, 1.09, 0).rotation.x = Math.PI / 2;
      const bol = malla(new THREE.BoxGeometry(0.11, 0.1, 0.02), mate(new THREE.Color(o.ropa).multiplyScalar(0.8)), this.cuerpo, 0.09, 0.9, 0.193);
      bol.rotation.x = -0.05;
    }

    // Brazos
    for (const l of [-1, 1]) {
      const b = grupo(this.cuerpo, l * 0.215, 1.0, 0);
      malla(new THREE.CapsuleGeometry(0.073, 0.16, 6, 14), ropa, b, 0, -0.1, 0);
      const c = grupo(b, 0, -0.21, 0);
      malla(new THREE.CapsuleGeometry(0.058, 0.14, 6, 14), piel, c, 0, -0.08, 0);
      malla(esfera(0.078, 18), piel, c, 0, -0.2, 0);
      this.brazos.push(b); this.antebrazos.push(c);
    }

    // Cabeza
    const h = (this.cabeza = grupo(this.cuerpo, 0, 1.12, 0));
    malla(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 16), piel, h, 0, 0.0, 0);
    const cr = malla(esfera(0.335, 40), piel, h, 0, 0.31, 0);
    cr.scale.set(1.04, 0.97, 0.98);
    for (const l of [-1, 1]) malla(esfera(0.066, 16), piel, h, l * 0.345, 0.28, -0.01).scale.set(0.6, 1, 0.9);

    const enCara = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, r = 0.332) => {
      const d = V(x, y, 0); d.z = Math.sqrt(Math.max(0.01, 1 - x * x - y * y));
      const o2 = malla(g, m, h);
      o2.position.copy(d).multiplyScalar(r).add(V(0, 0.31, 0));
      o2.lookAt(o2.position.clone().add(d));
      o2.castShadow = false;
      return o2;
    };
    for (const l of [-1, 1]) {
      const ojo = enCara(esfera(0.054, 20), NEGRO, l * 0.35, -0.02, 0.341);
      ojo.scale.set(0.84, 1.16, 0.45);
      malla(esfera(0.014, 10), BLANCO, ojo, 0.014, 0.018, 0.043).castShadow = false;
      this.parpados.push(ojo);
      const ceja = enCara(new THREE.CapsuleGeometry(0.012, 0.055, 4, 8), pelo, l * 0.36, 0.29, 0.345);
      ceja.rotateZ(Math.PI / 2 - l * 0.2);
      const cach = enCara(esfera(0.052, 18), new THREE.MeshStandardMaterial({ color: '#f07f72', roughness: 1, transparent: true, opacity: 0.55 }), l * 0.57, -0.25, 0.336);
      cach.scale.set(1.1, 0.75, 0.22);
      if (falda) for (const k of [0, 1]) {
        const p = enCara(new THREE.CapsuleGeometry(0.006, 0.028, 3, 6), NEGRO, l * (0.5 + k * 0.02), 0.09 - k * 0.07, 0.348);
        p.rotateZ(-l * (0.9 + k * 0.35));
      }
    }
    malla(esfera(0.032, 16), piel, h, 0, 0.265, 0.332).scale.set(1.1, 0.85, 0.8);
    const sonrisa = enCara(new THREE.TorusGeometry(0.06, 0.0115, 8, 24, Math.PI * 0.8), NEGRO, 0, -0.27, 0.349);
    sonrisa.rotateZ(Math.PI * 1.1);

    this.peinar(o.peinado, pelo, h, ropa);
  }

  private peinar(tipo: 'corto' | 'largo', pelo: THREE.Material, h: THREE.Group, lazo: THREE.Material) {
    // Casco: media esfera inclinada hacia atrás para dejar la frente libre
    const casco = malla(new THREE.SphereGeometry(0.362, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.53), pelo, h, 0, 0.325, -0.018);
    casco.rotation.x = -0.42;
    casco.scale.set(1.05, 1.0, 1.02);
    const mechon = (x: number, y: number, z: number, r: number, sx: number, sy: number, sz: number, rz = 0, rx = 0) => {
      const m = malla(esfera(r, 20), pelo, h, x, y, z);
      m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz);
      return m;
    };
    if (tipo === 'corto') {
      mechon(-0.12, 0.585, 0.2, 0.13, 1.35, 0.72, 0.9, 0.35, 0.5);
      mechon(0.07, 0.615, 0.2, 0.14, 1.4, 0.75, 0.9, -0.12, 0.5);
      mechon(0.2, 0.56, 0.17, 0.1, 1.1, 0.8, 0.9, -0.6, 0.4);
      mechon(-0.02, 0.62, 0.0, 0.2, 1.45, 0.55, 1.3, 0.06);
      mechon(0, 0.25, -0.2, 0.24, 1.25, 1.0, 0.8);
      for (const l of [-1, 1]) mechon(l * 0.335, 0.36, 0.02, 0.07, 0.5, 1.35, 1.1);
    } else {
      mechon(-0.17, 0.555, 0.2, 0.15, 1.35, 0.62, 0.8, 0.62, 0.5);
      mechon(0.14, 0.57, 0.2, 0.17, 1.45, 0.6, 0.8, -0.5, 0.5);
      const c = (this.cabello = grupo(h, 0, 0.42, -0.1));
      const atras = malla(new THREE.CapsuleGeometry(0.27, 0.36, 10, 28), pelo, c, 0, -0.32, -0.06);
      atras.scale.set(1.18, 1, 0.62);
      for (const l of [-1, 1]) {
        const lado = malla(new THREE.CapsuleGeometry(0.075, 0.42, 8, 16), pelo, c, l * 0.315, -0.3, 0.1);
        lado.rotation.z = l * 0.06;
      }
      for (const l of [-1, 1]) {
        const p = malla(esfera(0.06, 14), lazo, h, 0.25 + l * 0.06, 0.61, 0.1);
        p.scale.set(1.25, 0.85, 0.6); p.rotation.z = l * 0.45 - 0.5;
      }
      malla(esfera(0.03, 12), lazo, h, 0.25, 0.61, 0.125);
    }
  }

  actualizar(dt: number, t: number) {
    const k = this.a, f = t + this.fase;
    // Objetivos de la pose
    const o = { b0x: 0, b0z: -0.16, b1x: 0, b1z: 0.16, c0: -0.18, c1: -0.18, p0: 0, p1: 0, r0: 0, r1: 0, y: 0, cab: 0, inc: 0, ladeo: Math.sin(f * 0.8) * 0.04 };
    let vel = 9;
    switch (this.pose) {
      case 'caminar': {
        const s = Math.sin(t * 7.5);
        o.p0 = s * 0.62; o.p1 = -s * 0.62;
        o.r0 = Math.max(0, -Math.cos(t * 7.5)) * 0.75; o.r1 = Math.max(0, Math.cos(t * 7.5)) * 0.75;
        o.b0x = -s * 0.55; o.b1x = s * 0.55; o.c0 = o.c1 = -0.45;
        o.y = Math.abs(Math.cos(t * 7.5)) * 0.035; vel = 24; break;
      }
      case 'saludar': o.b1z = 2.55 + Math.sin(t * 7) * 0.22; o.c1 = -0.1; o.ladeo = 0.1; break;
      case 'mirar': o.cab = -0.32; o.b0x = 0.25; o.b1x = 0.25; o.c0 = o.c1 = -0.3; break;
      case 'sentado': o.p0 = o.p1 = -1.45; o.r0 = 1.35 + Math.sin(f * 1.6) * 0.16; o.r1 = 1.35 - Math.sin(f * 1.6) * 0.16; o.b0x = 0.35; o.b1x = 0.35; o.b0z = -0.3; o.b1z = 0.3; o.cab = -0.2; break;
      case 'manos': o.b0x = -1.15; o.b1x = -1.15; o.b0z = 0.12; o.b1z = -0.12; o.c0 = o.c1 = -0.25; o.inc = 0.05; break;
      case 'abrazo': o.b0x = -1.4; o.b1x = -1.4; o.b0z = -0.3; o.b1z = 0.3; o.c0 = o.c1 = -0.85; o.inc = 0.1; o.ladeo = 0.2; o.cab = 0.08; break;
      case 'celebrar': o.b0z = -2.6 + Math.sin(t * 9) * 0.2; o.b1z = 2.6 - Math.sin(t * 9) * 0.2; o.y = Math.abs(Math.sin(t * 5.5)) * 0.17; vel = 14; break;
    }
    for (const c of Object.keys(k) as (keyof typeof k)[]) k[c] = seguir(k[c], o[c], vel, dt);

    this.brazos[0].rotation.set(k.b0x, 0, k.b0z); this.brazos[1].rotation.set(k.b1x, 0, k.b1z);
    this.antebrazos[0].rotation.x = k.c0; this.antebrazos[1].rotation.x = k.c1;
    this.piernas[0].rotation.x = k.p0; this.piernas[1].rotation.x = k.p1;
    this.rodillas[0].rotation.x = k.r0; this.rodillas[1].rotation.x = k.r1;
    this.cuerpo.position.y = k.y;
    this.cuerpo.rotation.x = k.inc;
    const resp = 1 + Math.sin(f * 2.1) * 0.008;
    this.cuerpo.scale.set(1 / resp, resp, 1 / resp);
    this.cabeza.rotation.set(k.cab + Math.sin(f * 1.3) * 0.02, seguir(this.cabeza.rotation.y, this.giroCabeza, 5, dt), k.ladeo);
    if (this.cabello) this.cabello.rotation.x = -k.cab * 0.6 + Math.sin(f * 1.7) * 0.03;
    const ciclo = f % 3.7;
    const abierto = ciclo < 0.13 ? Math.abs(ciclo - 0.065) / 0.065 : 1;
    for (const p of this.parpados) p.scale.y = 0.12 + 1.04 * abierto;
  }
}
