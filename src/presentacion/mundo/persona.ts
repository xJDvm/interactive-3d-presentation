import { THREE, V, malla, grupo, mate, esfera, mezclar, seguir } from './base';

import { peinar } from './peinados';
import { tela } from './ropa';
import type { Aspecto } from '../../contenido/tipos';
export type { Aspecto };
export type Pose = 'quieto' | 'caminar' | 'saludar' | 'mirar' | 'sentado' | 'manos' | 'celebrar' | 'abrazo' | 'cargar' | 'raqueta' | 'pesas' | 'sentadilla';

const NEGRO = new THREE.MeshStandardMaterial({ color: '#2a1c22', roughness: 0.35 });
const BLANCO = new THREE.MeshBasicMaterial({ color: '#ffffff' });

const joya = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.55, emissive: c, emissiveIntensity: 0.18 });

/** Muñeco de plastilina, 1.75 de alto, mirando hacia +z. */
export class Persona {
  raiz = new THREE.Group();
  pose: Pose = 'quieto';
  /** Hacia dónde gira la cabeza (radianes). */
  giroCabeza = 0;
  /** 'raqueta': de -1 a 0 lleva el brazo atrás, en 0 golpea y hasta 1 termina. 'pesas' y 'sentadilla': 0 abajo, 1 arriba. */
  golpe = 1;
  private cuerpo: THREE.Group;
  private cabeza: THREE.Group;
  private brazos: THREE.Group[] = [];
  private antebrazos: THREE.Group[] = [];
  private piernas: THREE.Group[] = [];
  private rodillas: THREE.Group[] = [];
  private parpados: THREE.Object3D[] = [];
  private cabello?: THREE.Group;
  private pala?: THREE.Group;
  private fase = Math.random() * 6;
  private a = { b0x: 0, b0z: 0, b1x: 0, b1z: 0, c0: 0, c1: 0, p0: 0, p1: 0, r0: 0, r1: 0, y: 0, cab: 0, inc: 0, ladeo: 0 };

  constructor(o: Aspecto) {
    const piel = mate(o.piel), pelo = mate(o.pelo, { roughness: 0.7 }), ropa = mate(o.mangas === 'sin' ? o.piel : o.ropa), pant = mate(o.pantalon), zap = mate(o.zapatos);
    const ella = o.ella ?? ['largo', 'liso', 'ondas'].includes(o.peinado), falda = o.vestido ?? ella;
    this.cuerpo = grupo(this.raiz);

    // Piernas con rodilla
    for (const l of [-1, 1]) {
      const p = grupo(this.cuerpo, l * 0.125, 0.52, 0);
      malla(new THREE.CapsuleGeometry(0.095, 0.16, 6, 14), falda ? piel : pant, p, 0, -0.12, 0);
      const r = grupo(p, 0, -0.24, 0);
      malla(new THREE.CapsuleGeometry(0.088, 0.13, 6, 14), falda || o.pantalonCorto ? piel : pant, r, 0, -0.09, 0);
      const z = malla(esfera(0.125), zap, r, 0, -0.215, 0.045);
      z.scale.set(0.9, 0.58, 1.3);
      this.piernas.push(p); this.rodillas.push(r);
    }

    // Torso: silueta torneada
    const perfil = falda
      ? [[0, 0.44], [0.33, 0.45], [0.345, 0.49], [0.27, 0.68], [0.205, 0.82], [0.215, 0.95], [0.175, 1.07], [0.08, 1.12], [0, 1.12]]
      : ella && o.cara ? [[0, 0.46], [0.2, 0.47], [0.228, 0.55], [0.205, 0.71], [0.183, 0.84], [0.203, 0.95], [0.17, 1.06], [0.08, 1.12], [0, 1.12]]
      : [[0, 0.46], [0.2, 0.47], [0.245, 0.53], [0.25, 0.7], [0.245, 0.88], [0.215, 1.02], [0.14, 1.1], [0.07, 1.13], [0, 1.13]];
    const curva = new THREE.SplineCurve(perfil.map(([x, y]) => new THREE.Vector2(x, y)));
    const torso = malla(new THREE.LatheGeometry(curva.getPoints(36).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), o.estampado ? 64 : 32), o.estampado ? mate('#ffffff', { map: tela(o.estampado, o.ropa, o.acento ?? '#ffffff', o.pantalon, o.cintura, o.ombligo || o.estampado === 'corse' ? o.piel : undefined) }) : mate(o.ropa), this.cuerpo);
    torso.scale.z = 0.82;
    if (falda) {
      if (o.cadena || o.perlas) malla(esfera(0.105, 24), piel, this.cuerpo, 0, 1.055, 0.072).scale.set(1.25, 0.85, 0.95);
      else malla(new THREE.TorusGeometry(0.105, 0.035, 10, 28), pant, this.cuerpo, 0, 1.08, 0).rotation.x = Math.PI / 2;
    } else {
      // Bolsillo y cuello, para que no sea un cilindro liso
      malla(new THREE.TorusGeometry(0.1, 0.038, 10, 28), mate(o.ropa), this.cuerpo, 0, 1.09, 0).rotation.x = Math.PI / 2;
      if (o.solapas) {
        // Cuello de camisa abierto: un triángulo de piel y dos solapas
        const v = new THREE.Shape([new THREE.Vector2(-0.075, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0, -0.15)]);
        malla(new THREE.ShapeGeometry(v), piel, this.cuerpo, 0, 1.085, 0.152).rotation.x = -0.42;
        const tela = mate(new THREE.Color(o.ropa).lerp(new THREE.Color(o.solapas), 0.5));
        for (const l of [-1, 1]) { const s = malla(new THREE.CapsuleGeometry(0.03, 0.1, 6, 12), tela, this.cuerpo, l * 0.066, 1.035, 0.165); s.scale.z = 0.45; s.rotation.set(-0.42, 0, -l * 0.5); }
      }
      if (!o.solapas && !o.estampado) {
        const bol = malla(new THREE.BoxGeometry(0.11, 0.1, 0.02), mate(new THREE.Color(o.ropa).multiplyScalar(0.8)), this.cuerpo, 0.09, 0.9, 0.193);
        bol.rotation.x = -0.05;
      }
    }

    // Lo que va por encima de la ropa busca el radio del torso a cada altura
    const borde = curva.getPoints(90).filter((p) => p.y > 0.5), radio = (y: number) => borde.reduce((m, p) => (Math.abs(p.y - y) < Math.abs(m.y - y) ? p : m)).x;
    if (o.tirantes) {
      const m = mate(o.tirantes), x = 0.115;
      for (const l of [-1, 1]) for (const f of [-1, 1]) {
        const pts = Array.from({ length: 12 }, (_, i) => { const y = 0.52 + (i / 11) * 0.53, a = radio(y); return V(l * Math.min(x, a * 0.94), y, f * (Math.sqrt(Math.max(0, a * a - Math.min(x, a * 0.94) ** 2)) * 0.82 + 0.002)); });
        malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.019, 8), m, this.cuerpo);
        if (f > 0) malla(new THREE.BoxGeometry(0.046, 0.028, 0.02), joya('#d9c08a'), this.cuerpo, l * x, 0.72, pts[4].z + 0.014);
      }
    }
    if (o.perlas) {
      // Una gargantilla y un collar largo
      const col: THREE.Vector3[] = [];
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; col.push(V(Math.sin(a) * 0.1, 1.125 - 0.02 * Math.cos(a), Math.cos(a) * 0.098 + 0.012)); }
      for (let i = 0; i <= 44; i++) { const u = (i / 44) * 2 - 1, y = 1.09 - 0.31 * (1 - Math.abs(u) ** 2.2), x = Math.sin(u * 1.45) * 0.125, a = radio(y); col.push(V(x, y, Math.sqrt(Math.max(0, a * a - x * x)) * 0.82 + 0.014)); }
      this.sarta(col, new THREE.SphereGeometry(0.0125, 12, 9), new THREE.MeshStandardMaterial({ color: o.perlas, roughness: 0.25, metalness: 0.1, emissive: o.perlas, emissiveIntensity: 0.18 }));
    }
    if (o.boa) {
      // Estola de plumas: pasa por detrás del cuello y cae por delante, sin tapar los brazos
      const c = new THREE.CatmullRomCurve3([V(-0.19, 0.5, 0.29), V(-0.17, 0.7, 0.235), V(-0.175, 0.92, 0.2), V(-0.19, 1.08, 0.03), V(-0.08, 1.1, -0.14), V(0.08, 1.1, -0.14), V(0.19, 1.08, 0.03), V(0.175, 0.92, 0.2), V(0.17, 0.7, 0.235), V(0.19, 0.5, 0.29)]);
      this.sarta(c.getSpacedPoints(84), new THREE.IcosahedronGeometry(0.047, 1), mate(o.boa, { flatShading: true }), 0.6);
    }

    if (o.cadena) {
      const pts = Array.from({ length: 28 }, (_, i) => { const an = (i / 28) * Math.PI * 2, f = Math.max(0, Math.cos(an)), y = 1.105 - 0.115 * f ** 1.5; return V(Math.sin(an) * (0.128 + 0.03 * f), y, f > 0 ? mezclar(0.02, radio(y) * 0.82 + 0.022, f) : Math.cos(an) * 0.12 + 0.02); });
      malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 90, 0.0085, 8, true), joya(o.cadena), this.cuerpo);
    }

    // Brazos
    const guante = o.guantes ? new THREE.MeshStandardMaterial({ color: o.guantes, roughness: 0.32, metalness: 0.5, emissive: o.guantes, emissiveIntensity: 0.22 }) : undefined;
    for (const l of [-1, 1]) {
      const b = grupo(this.cuerpo, l * 0.215, 1.0, 0);
      malla(new THREE.CapsuleGeometry(0.073, 0.16, 6, 14), ropa, b, 0, -0.1, 0);
      const c = grupo(b, 0, -0.21, 0);
      malla(new THREE.CapsuleGeometry(0.058, 0.14, 6, 14), guante ?? (o.mangas === 'larga' ? ropa : piel), c, 0, -0.08, 0).scale.setScalar(o.mangas === 'larga' ? 1.1 : 1);
      if (o.munequera) malla(new THREE.CylinderGeometry(0.066, 0.066, 0.05, 20), mate(o.munequera), c, 0, -0.135, 0);
      malla(esfera(0.078, 18), guante ?? piel, c, 0, -0.2, 0);
      if (guante) malla(new THREE.CylinderGeometry(0.081, 0.074, 0.13, 22), guante, b, 0, -0.165, 0);
      this.brazos.push(b); this.antebrazos.push(c);
    }

    // Cabeza
    const h = (this.cabeza = grupo(this.cuerpo, 0, 1.12, 0));
    malla(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 16), piel, h, 0, 0.0, 0);
    const gc = esfera(0.335, 40);
    if (o.cara) {
      // Mentón más fino que la frente
      const q = gc.attributes.position, k = ella ? 0.2 : 0.13;
      for (let i = 0; i < q.count; i++) { const b = Math.max(0, -q.getY(i) / 0.335); q.setXYZ(i, q.getX(i) * (1 - k * b ** 1.4), q.getY(i), q.getZ(i) * (1 - k * 0.35 * b ** 2)); }
      gc.computeVertexNormals();
    }
    const cr = malla(gc, piel, h, 0, 0.31, 0);
    cr.scale.set(1.04, 0.97, 0.98);
    for (const l of [-1, 1]) malla(esfera(0.066, 16), piel, h, l * 0.345, 0.28, -0.01).scale.set(0.6, 1, 0.9);
    if (o.aritos) for (const l of [-1, 1]) malla(esfera(0.0135, 14), joya(o.aritos), h, l * 0.366, 0.228, 0.036).castShadow = false;

    const enCara = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, r = 0.332) => {
      const d = V(x, y, 0); d.z = Math.sqrt(Math.max(0.01, 1 - x * x - y * y));
      const o2 = malla(g, m, h);
      o2.position.copy(d).multiplyScalar(r).add(V(0, 0.31, 0));
      o2.quaternion.setFromUnitVectors(V(0, 0, 1), d);
      o2.castShadow = false;
      return o2;
    };
    if (o.cara) this.rostro(o, ella, piel, pelo, h, enCara);
    else {
    for (const l of [-1, 1]) {
      const ojo = enCara(esfera(0.054, 20), NEGRO, l * 0.35, -0.02, 0.341);
      ojo.scale.set(0.84, 1.16, 0.45);
      malla(esfera(0.014, 10), BLANCO, ojo, 0.014, 0.018, 0.043).castShadow = false;
      this.parpados.push(ojo);
      const ceja = enCara(new THREE.CapsuleGeometry(0.012, 0.055, 4, 8), pelo, l * 0.36, 0.29, 0.345);
      ceja.rotateZ(Math.PI / 2 - l * 0.2);
      const cach = enCara(esfera(0.052, 18), new THREE.MeshStandardMaterial({ color: '#f07f72', roughness: 1, transparent: true, opacity: 0.55 }), l * 0.57, -0.25, 0.336);
      cach.scale.set(1.1, 0.75, 0.22);
      if (ella) for (const k of [0, 1]) {
        const p = enCara(new THREE.CapsuleGeometry(0.006, 0.028, 3, 6), NEGRO, l * (0.5 + k * 0.02), 0.09 - k * 0.07, 0.348);
        p.rotateZ(-l * (0.9 + k * 0.35));
      }
    }
    malla(esfera(0.032, 16), piel, h, 0, 0.265, 0.332).scale.set(1.1, 0.85, 0.8);
    if (o.risa) {
      const media = new THREE.Shape(); media.absarc(0, 0, 0.088, Math.PI, Math.PI * 2, false); media.closePath();
      const boca = enCara(new THREE.ShapeGeometry(media, 20), new THREE.MeshStandardMaterial({ color: '#8c3040', roughness: 0.7 }), 0, -0.22, 0.352);
      const dientes = malla(new THREE.CapsuleGeometry(0.0125, 0.122, 4, 10), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.5 }), boca, 0, -0.013, 0.002);
      dientes.rotation.z = Math.PI / 2; dientes.scale.z = 0.5; dientes.castShadow = false;
    } else enCara(new THREE.TorusGeometry(0.06, o.labios ? 0.015 : 0.0115, 8, 24, Math.PI * 0.8), o.labios ? mate(o.labios) : NEGRO, 0, -0.27, 0.349).rotateZ(Math.PI * 1.1);
    }
    if (o.lentes) {
      const m = new THREE.MeshStandardMaterial({ color: o.lentes, roughness: 0.4, metalness: 0.5 });
      for (const l of [-1, 1]) {
        const aro = malla(new THREE.TorusGeometry(0.084, 0.0075, 8, 32), m, h, l * 0.12, 0.292, 0.345); aro.scale.set(1.08, 0.95, 1); aro.rotation.y = l * 0.34;
        malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(l * 0.206, 0.32, 0.315), V(l * 0.31, 0.33, 0.2), V(l * 0.365, 0.325, 0.02)]), 14, 0.0065, 6), m, h);
      }
      for (const y of [0.302, 0.352]) malla(new THREE.CapsuleGeometry(0.0065, y > 0.33 ? 0.12 : 0.05, 4, 8), m, h, 0, y, 0.372).rotation.z = Math.PI / 2;
    }

    if (['corto', 'flequillo', 'copete', 'largo', 'liso', 'ondas'].includes(o.peinado)) this.peinar(o.peinado, pelo, h, ropa);
    else this.cabello = peinar(o.peinado as any, pelo, h, mate(o.acento ?? '#ffffff'));
    this.vestir(o, h);
  }

  /** Caras con más detalle: 'dulce' (ojos grandes y brillantes), 'viva' (ojos con blanco) y 'sencilla' (ojos pequeños). */
  private rostro(o: Aspecto, ella: boolean, piel: THREE.Material, pelo: THREE.Material, h: THREE.Group, enCara: (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, r?: number) => THREE.Mesh) {
    const c = o.cara!, iris = new THREE.MeshStandardMaterial({ color: '#6b3f27', roughness: 0.3, emissive: '#6b3f27', emissiveIntensity: 0.25 }), sin = (m: THREE.Mesh) => { m.castShadow = false; return m; };
    const arco = (padre: THREE.Object3D, r: number, g: number, ancho: number, x: number, y: number, z: number, giro = 0) => { const a = sin(malla(new THREE.TorusGeometry(r, g, 8, 26, ancho), NEGRO, padre, x, y, z)); a.rotation.z = Math.PI / 2 - ancho / 2 + giro; return a; };
    for (const l of [-1, 1]) {
      const x = l * (c === 'sencilla' ? 0.4 : 0.36), y = c === 'viva' ? 0.0 : -0.04;
      if (c === 'viva') {
        const ojo = enCara(esfera(0.061, 24), new THREE.MeshStandardMaterial({ color: '#fffdf8', roughness: 0.4 }), x, y, 0.336); ojo.scale.set(0.98, 1.16, 0.42);
        sin(malla(esfera(0.047, 22), iris, ojo, -l * 0.005, -0.002, 0.036)); sin(malla(esfera(0.031, 18), NEGRO, ojo, -l * 0.005, -0.002, 0.059)); sin(malla(esfera(0.011, 10), BLANCO, ojo, 0.013, 0.02, 0.082));
        arco(ojo, 0.06, ella ? 0.0135 : 0.0105, Math.PI * 0.8, 0, -0.003, 0.03);
        this.parpados.push(ojo);
      } else {
        const r = c === 'dulce' ? 0.059 : 0.04, ojo = enCara(esfera(r, 22), NEGRO, x, y, 0.338); ojo.scale.set(0.86, 1.16, 0.42);
        if (c === 'dulce') { const i = sin(malla(esfera(0.038, 18), iris, ojo, 0, -0.019, 0.026)); i.scale.set(1, 0.75, 1); sin(malla(esfera(0.0085, 10), BLANCO, ojo, -0.017, -0.02, 0.06)); }
        sin(malla(esfera(r * 0.28, 10), BLANCO, ojo, r * 0.3, r * 0.38, r * 0.86));
        this.parpados.push(ojo);
      }
      if (ella) for (const k of [0, 1]) { const p = enCara(new THREE.CapsuleGeometry(0.0062, 0.032, 3, 6), NEGRO, x + l * (0.155 + k * 0.012) * (c === 'sencilla' ? 0.72 : 1), y + (0.155 - k * 0.075) * (c === 'sencilla' ? 0.7 : 1), 0.343); p.rotateZ(-l * (0.85 + k * 0.35)); }
      // Cejas: rectas y pobladas en él, finas y arqueadas en ella
      const ce = enCara(new THREE.CapsuleGeometry(ella ? 0.0095 : 0.0145, ella ? 0.075 : 0.085, 5, 10), pelo, x * 1.02, (c === 'sencilla' ? 0.2 : 0.27) + (ella ? 0.045 : 0), 0.342); ce.rotateZ(Math.PI / 2 + l * (ella ? -0.05 : 0.04)); ce.scale.z = 0.6;
      const ca = enCara(esfera(0.055, 18), new THREE.MeshStandardMaterial({ color: '#f08a7c', roughness: 1, transparent: true, opacity: ella ? 0.5 : 0.32 }), l * 0.58, -0.27, 0.331); ca.scale.set(1.15, 0.72, 0.16);
    }
    sin(malla(esfera(0.027, 16), piel, h, 0, 0.262, 0.333)).scale.set(1.15, 0.8, 0.75);
    if (ella) {
      // Labios llenos: dos lóbulos arriba y uno abajo
      const lab = mate(o.labios ?? '#c4506a', { roughness: 0.45 }), b = enCara(esfera(0.001, 6), lab, 0, -0.33, 0.334);
      if (c === 'sencilla') { const s = arco(b, 0.05, 0.0125, Math.PI * 0.7, 0, 0.035, 0.006, Math.PI); s.material = lab; }
      else { for (const l of [-1, 1]) { const k = sin(malla(esfera(0.026, 16), lab, b, l * 0.019, 0.008, 0)); k.scale.set(1.25, 0.55, 0.5); k.rotation.z = l * 0.28; } sin(malla(esfera(0.03, 16), lab, b, 0, -0.008, 0)).scale.set(1.25, 0.52, 0.55); }
    } else {
      const b = enCara(esfera(0.001, 6), NEGRO, 0, -0.3, 0.341), s = arco(b, c === 'viva' ? 0.075 : 0.06, 0.0095, Math.PI * (c === 'viva' ? 0.6 : 0.5), c === 'viva' ? 0.008 : 0, 0.04, 0.004, Math.PI);
      if (c === 'viva') s.rotation.z += 0.16;
    }
  }

  /** Muchas piezas iguales a lo largo de una línea: perlas o plumas. `azar` les cambia el tamaño y el giro. */
  private sarta(pts: THREE.Vector3[], g: THREE.BufferGeometry, m: THREE.Material, azar = 0) {
    const s = new THREE.InstancedMesh(g, m, pts.length), o = new THREE.Object3D(); s.castShadow = azar > 0; s.receiveShadow = true;
    pts.forEach((p, i) => { o.position.copy(p); if (azar) { o.rotation.set(i * 1.7, i * 2.3, i * 0.9); o.scale.setScalar(1 + Math.sin(i * 12.9) * azar * 0.6); } o.updateMatrix(); s.setMatrixAt(i, o.matrix); });
    this.cuerpo.add(s);
  }

  /** Accesorios de fiesta: corbatín, boina, sombrero, vincha con pluma. */
  private vestir(o: Aspecto, h: THREE.Group) {
    if (o.corbatin) {
      const m = mate(o.corbatin);
      for (const l of [-1, 1]) { const k = malla(new THREE.ConeGeometry(0.045, 0.08, 16), m, this.cuerpo, l * 0.042, 1.055, 0.2); k.rotation.z = l * Math.PI / 2; k.scale.z = 0.5; }
      malla(esfera(0.02, 12), m, this.cuerpo, 0, 1.055, 0.207);
    }
    if (o.cinta) { const a = malla(new THREE.CylinderGeometry(0.372, 0.388, 0.06, 48, 1, true), mate(o.cinta, { side: THREE.DoubleSide }), h, 0, 0.5, 0); a.rotation.x = -0.12; }
    if (o.visera) {
      const m = mate(o.visera, { side: THREE.DoubleSide }), g = grupo(h, 0, 0.49, 0); g.rotation.x = -0.1;
      malla(new THREE.CylinderGeometry(0.368, 0.385, 0.07, 48, 1, true), m, g);
      const ala = malla(new THREE.CylinderGeometry(0.39, 0.4, 0.02, 40, 1, false, -1.05, 2.1), m, g, 0, -0.02, 0.15); ala.rotation.x = 0.16; ala.scale.z = 0.95;
    }
    if (o.boina) {
      const m = mate(o.boina), g = grupo(h, 0, 0.6, -0.03); g.rotation.set(-0.2, 0, 0.05);
      malla(esfera(0.43, 36), m, g, 0, 0.05, -0.03).scale.set(1.03, 0.46, 1.04); malla(esfera(0.03, 14), m, g, 0, 0.25, -0.03).scale.y = 0.6;
      malla(new THREE.CylinderGeometry(0.39, 0.395, 0.07, 44, 1, true), m, g, 0, -0.04, 0);
      const ala = malla(esfera(0.27, 28), m, g, 0, -0.03, 0.3); ala.scale.set(1.12, 0.09, 0.72); ala.rotation.x = 0.28;
    }
    if (o.sombrero) {
      const m = mate(o.sombrero), g = grupo(h, 0.02, 0.68, -0.03); g.rotation.set(-0.12, 0, -0.1);
      malla(new THREE.CylinderGeometry(0.43, 0.43, 0.025, 40), m, g); malla(new THREE.CylinderGeometry(0.27, 0.3, 0.2, 36), m, g, 0, 0.1, 0);
      malla(new THREE.CylinderGeometry(0.303, 0.306, 0.055, 36), mate('#e8c46a'), g, 0, 0.045, 0);
    }
    if (o.vincha) {
      const oro = joya(o.vincha), g = grupo(h, 0, 0.5, 0);
      const aro = malla(new THREE.TorusGeometry(0.385, 0.017, 8, 48), oro, g); aro.rotation.x = Math.PI / 2 + 0.12;
      malla(esfera(0.04, 16), oro, g, 0.26, 0.03, 0.3);
      for (const [a, k] of [[-0.35, 1], [-0.62, 0.8]]) { const p = malla(esfera(0.06, 16), mate('#fff6e4'), g, 0.27 - Math.sin(a) * 0.17 * k, 0.05 + Math.cos(a) * 0.17 * k, 0.28); p.scale.set(0.6, 2.9 * k, 0.25); p.rotation.z = a; }
    }
  }

  /** Pone o quita una pala de pádel en la mano derecha del muñeco. */
  conPala(si: boolean, color = '#5cc8d7') {
    if (!this.pala && si) {
      const g = (this.pala = grupo(this.antebrazos[0], 0, -0.21, 0.02)); g.rotation.set(-2.0, 0, -0.75);
      malla(new THREE.CapsuleGeometry(0.022, 0.13, 6, 12), mate('#262b45'), g, 0, -0.06, 0);
      const cara = malla(new THREE.CylinderGeometry(0.15, 0.15, 0.035, 36), mate(color), g, 0, -0.28, 0); cara.rotation.x = Math.PI / 2; cara.scale.z = 1.15;
      malla(new THREE.TorusGeometry(0.15, 0.02, 10, 36), mate('#262b45'), g, 0, -0.28, 0).scale.y = 1.15;
      for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.033 * Math.sqrt(i); malla(new THREE.CylinderGeometry(0.009, 0.009, 0.038, 10), mate('#262b45'), g, Math.cos(a) * q, -0.28 + Math.sin(a) * q, 0).rotation.x = Math.PI / 2; }
    }
    if (this.pala) this.pala.visible = si;
  }

  /** Punto de la mano (0 derecha, 1 izquierda) en las coordenadas de `raiz`. */
  mano(i: 0 | 1) { this.raiz.updateWorldMatrix(true, true); return this.raiz.worldToLocal(this.antebrazos[i].localToWorld(V(0, -0.23, 0.02))); }

  /** Sostiene algo pequeño (por ejemplo un gato) entre los brazos. */
  cargar(cosa: THREE.Object3D, escala = 0.75) { cosa.scale.setScalar(escala); cosa.position.set(0, 0.53, 0.31); this.cuerpo.add(cosa); this.pose = 'cargar'; }

  private peinar(tipo: Aspecto['peinado'], pelo: THREE.Material, h: THREE.Group, lazo: THREE.Material) {
    // Casco: media esfera inclinada hacia atrás para dejar la frente libre
    const casco = malla(new THREE.SphereGeometry(0.362, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.53), pelo, h, 0, 0.325, -0.018);
    casco.rotation.x = -0.42;
    casco.scale.set(1.05, 1.0, 1.02);
    const mechon = (x: number, y: number, z: number, r: number, sx: number, sy: number, sz: number, rz = 0, rx = 0) => {
      const m = malla(esfera(r, 20), pelo, h, x, y, z);
      m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz);
      return m;
    };
    /** Mechón que sigue una curva y se afina hacia la punta (`fin` es el grosor al final, de 0 a 1). */
    const hebra = (padre: THREE.Object3D, r: number, pts: [number, number, number][], fin = 0.2) => {
      const v = pts.map((q) => V(...q)), curva = new THREE.CatmullRomCurve3(v), n = 30, lados = 14, g = new THREE.TubeGeometry(curva, n, r, lados), p = g.attributes.position, c = V(), q = V();
      for (let i = 0; i <= n; i++) {
        const u = i / n, k = Math.min(1, 0.35 + u * 4) * (u < 0.45 ? 1 : mezclar(1, fin, ((u - 0.45) / 0.55) ** 1.4)); curva.getPointAt(u, c);
        for (let j = 0; j <= lados; j++) { const w = i * (lados + 1) + j; q.fromBufferAttribute(p, w).sub(c).multiplyScalar(k).add(c); p.setXYZ(w, q.x, q.y, q.z); }
      }
      g.computeVertexNormals(); malla(g, pelo, padre);
      malla(esfera(r * fin, 12), pelo, padre, v[v.length - 1].x, v[v.length - 1].y, v[v.length - 1].z);
    };
    /** Punto sobre la cabeza, a `r` del centro. */
    const sobre = (x: number, y: number, r = 0.352): [number, number, number] => [x, y, Math.sqrt(Math.max(0, r * r - x * x - (y - 0.31) ** 2))];
    if (tipo === 'corto') {
      mechon(-0.12, 0.585, 0.2, 0.13, 1.35, 0.72, 0.9, 0.35, 0.5);
      mechon(0.07, 0.615, 0.2, 0.14, 1.4, 0.75, 0.9, -0.12, 0.5);
      mechon(0.2, 0.56, 0.17, 0.1, 1.1, 0.8, 0.9, -0.6, 0.4);
      mechon(-0.02, 0.62, 0.0, 0.2, 1.45, 0.55, 1.3, 0.06);
      mechon(0, 0.25, -0.2, 0.24, 1.25, 1.0, 0.8);
      for (const l of [-1, 1]) mechon(l * 0.335, 0.36, 0.02, 0.07, 0.5, 1.35, 1.1);
    } else if (tipo === 'flequillo') {
      // Volumen revuelto arriba y mechones que caen sobre la frente
      mechon(0, 0.47, -0.07, 0.3, 1.13, 0.92, 1.05);
      mechon(-0.17, 0.66, 0.05, 0.13, 1.3, 0.7, 1.2, 0.45); mechon(0.17, 0.67, 0.03, 0.14, 1.3, 0.75, 1.2, -0.45); mechon(0, 0.73, 0.02, 0.14, 1.4, 0.55, 1.3, 0.1);
      // Flequillo peinado de un lado al otro
      for (const [x0, x1, x2, y2, r] of [[0.2, 0.31, 0.335, 0.4, 0.07], [0.16, 0.2, 0.225, 0.415, 0.078], [0.12, 0.08, 0.07, 0.42, 0.082], [0.08, -0.04, -0.09, 0.415, 0.082], [0.05, -0.15, -0.22, 0.4, 0.08], [0.0, -0.24, -0.325, 0.36, 0.075]])
        hebra(h, r, [[x0, 0.72, 0.04], [x1 * 0.75 + x0 * 0.2, 0.655, 0.2], sobre(x1, 0.54, 0.38), sobre(x2, y2, 0.372)], 0.16);
      mechon(0, 0.22, -0.2, 0.25, 1.25, 1.1, 0.8);
      for (const l of [-1, 1]) { mechon(l * 0.335, 0.37, 0.03, 0.075, 0.5, 1.5, 1.2); mechon(l * 0.2, 0.08, -0.2, 0.09, 1.2, 1.1, 0.7, l * 0.4); }
    } else if (tipo === 'copete') {
      // Lados cortos y copete partido, peinado hacia atrás
      mechon(0, 0.56, -0.03, 0.27, 1.12, 0.85, 1.12);
      for (const [x0, x1, r] of [[-0.05, -0.27, 0.085], [-0.03, -0.17, 0.095], [0.0, -0.05, 0.095], [0.04, 0.1, 0.1], [0.07, 0.2, 0.095], [0.1, 0.28, 0.085]])
        hebra(h, r, [sobre(x1 * 0.55 + x0, 0.53, 0.335), [x1 * 0.8 + x0 * 0.4, 0.71 - Math.abs(x1) * 0.12, 0.2], [x1, 0.745 - Math.abs(x1) * 0.42, 0.03], [x1 * 1.12, 0.6 - Math.abs(x1) * 0.35, -0.16]], 0.35);
      mechon(0, 0.27, -0.2, 0.23, 1.25, 0.9, 0.8);
      for (const l of [-1, 1]) mechon(l * 0.335, 0.38, 0.02, 0.06, 0.45, 1.3, 1.1);
    } else if (tipo === 'liso' || tipo === 'ondas') {
      // Raya al medio y melena larga hasta la mitad de la espalda
      const c = (this.cabello = grupo(h, 0, 0.42, -0.1));
      for (const l of [-1, 1]) {
        hebra(h, 0.072, [[l * 0.045, 0.665, 0.12], [l * 0.15, 0.595, 0.235], [l * 0.275, 0.46, 0.215], [l * 0.345, 0.27, 0.13], [l * 0.355, 0.02, 0.09], [l * 0.35, -0.2, 0.07]], 0.5);
        hebra(h, 0.085, [[l * 0.06, 0.67, 0.0], [l * 0.25, 0.585, 0.1], [l * 0.35, 0.4, 0.08], [l * 0.36, 0.1, 0.02], [l * 0.345, -0.2, 0]], 0.5);
        if (tipo === 'ondas' && l > 0) {
          // Este lado cae ondulado hacia adelante
          for (const k of [0, 1, 2]) hebra(c, 0.055, Array.from({ length: 9 }, (_, i) => { const a = i * 1.15 + k * 2.1; return [0.3 + Math.cos(a) * 0.045 * Math.min(1, i / 3), -0.18 - i * 0.082, 0.2 + Math.min(i, 3) * 0.02 + Math.sin(a) * 0.045] as [number, number, number]; }), 0.3);
        } else for (const k of [0, 1]) hebra(c, 0.066, [[l * (0.35 - k * 0.03), -0.2, 0.14 - k * 0.12], [l * 0.345, -0.5, 0.15 - k * 0.12], [l * (0.31 - k * 0.03), -0.8 - k * 0.04, 0.13 - k * 0.12]], 0.35);
      }
      const atras = malla(new THREE.CapsuleGeometry(0.27, 0.58, 10, 28), pelo, c, 0, -0.42, -0.06); atras.scale.set(1.2, 1, 0.6);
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
      case 'cargar': o.b0x = o.b1x = -0.55; o.b0z = 0.1; o.b1z = -0.1; o.c0 = o.c1 = -1.15; o.cab = 0.12; break;
      case 'raqueta': {
        const g = this.golpe; o.b0x = g < 0 ? -0.8 - g * 1.5 : -0.8 - Math.sin(Math.min(1, g * 1.4) * Math.PI) * 1.5; o.b0z = -0.35; o.c0 = -0.5;
        o.b1x = -0.6; o.c1 = -0.7; o.p0 = -0.22; o.p1 = 0.16; o.r0 = 0.35; o.r1 = 0.3; o.y = -0.03 + Math.abs(Math.sin(f * 4)) * 0.03; o.inc = 0.12; vel = 22; break;
      }
      case 'pesas': o.b0x = o.b1x = mezclar(-0.35, -1.75, this.golpe); o.c0 = o.c1 = mezclar(-0.3, -0.75, this.golpe); o.b0z = -0.08; o.b1z = 0.08; o.inc = mezclar(0.14, -0.08, this.golpe); o.p0 = -0.12; o.p1 = 0.12; vel = 18; break;
      case 'sentadilla': { const b = 1 - this.golpe; o.p0 = o.p1 = -1.25 * b; o.r0 = o.r1 = 1.45 * b; o.y = -0.19 * b; o.inc = 0.3 * b; o.b0x = o.b1x = -1.2 * b - 0.3; o.c0 = o.c1 = -0.5; vel = 18; break; }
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
