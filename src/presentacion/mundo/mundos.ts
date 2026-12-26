import { THREE, V, malla, grupo, mate, esfera, masa, nube, caja, lienzo, escribir, extruir, formaCorazon, formaEstrella, limitar, mezclar, rebote, seguir, suave, tramo, azar } from './base';
import { Persona } from './persona';
import { alturaIsla, Brote, casa, corazon3d, flores, isla, pasto, saman } from './piezas';
import { ritmo } from './ritmo';
import { FOTOS, PAREJA, TITULO, ENCUESTAS, type Encuesta } from '../../contenido/historia';
import type { Deseo } from '../../compartido/protocolo';
import { borrarTrazo, fotoCuadrada, ilustracion, limpiarCuadro, pintarNiebla, type Rect } from '../../compartido/mural';

/** `m` = momento dentro de la escena (desde 0); `tm` = segundos desde que empezó ese momento. */
export interface Mundo { raiz: THREE.Group; actualizar(dt: number, t: number, escena: string, m: number, tm: number): void }

// ───────────────────────── Portada: un libro que se abre ─────────────────────────

export class Libro implements Mundo {
  raiz = new THREE.Group();
  private tapa: THREE.Group;
  private hojas: THREE.Group[] = [];
  private dibujos: { g: THREE.Group; d: number }[] = [];
  private apertura = 0;
  private nube: THREE.Group;

  constructor() {
    const L = (this.nube = grupo(this.raiz));
    const nm = mate('#c3cffa', { borde: 0.5 });
    [[0, -1.5, 0, 4.2], [-4.2, -1.7, 0.4, 2.7], [4.3, -1.7, 0.2, 2.8], [-2, -1.6, 2.1, 2.4], [2.4, -1.65, 2, 2.5], [-6.3, -1.9, -0.6, 1.6], [6.5, -1.9, -0.4, 1.7]]
      .forEach(([x, y, z, r], i) => { malla(nube(i * 4 + 2, 10), nm, L, x, y, z).scale.set(r * 1.08, r * 0.62, r * 1.08); });

    const W = 4, H = 5, cuero = mate('#2c3c8f', { roughness: 0.6 }), papel = mate('#fff4dd'), canto = mate('#ecd6ae');
    const libro = grupo(L, 0, 0.28, 0);
    malla(caja(W + 0.2, 0.12, H + 0.3, 0.05), cuero, libro, W / 2 + 0.05, 0, 0);
    malla(caja(W, 0.34, H, 0.05), canto, libro, W / 2, 0.22, 0);
    const lomo = malla(new THREE.CylinderGeometry(0.3, 0.3, H + 0.3, 24), cuero, libro, 0, 0.2, 0);
    lomo.rotation.x = Math.PI / 2; lomo.scale.x = 0.45;

    this.tapa = grupo(libro, 0, 0.42, 0);
    malla(caja(W + 0.2, 0.12, H + 0.3, 0.05), cuero, this.tapa, W / 2 + 0.05, 0.08, 0);
    malla(caja(W, 0.05, H, 0.02), papel, this.tapa, W / 2, 0.0, 0);
    const cara = malla(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({
      roughness: 0.6, transparent: true,
      map: lienzo(1024, 1280, (c, w, h) => {
        c.strokeStyle = c.fillStyle = '#ffd98a'; c.lineWidth = 9; c.lineJoin = 'round';
        const marco = (m: number, r: number) => { c.beginPath(); c.roundRect(m, m, w - 2 * m, h - 2 * m, r); c.stroke(); };
        marco(52, 60); c.lineWidth = 3; marco(78, 44);
        escribir(c, TITULO, w / 2, h * 0.4, w * 0.72, 190, 2);
        // Corazón de trazo entre dos hojas
        c.save(); c.translate(w / 2, h * 0.7); c.beginPath(); c.moveTo(0, 62);
        c.bezierCurveTo(-24, 34, -90, 8, -90, -38); c.bezierCurveTo(-90, -96, -16, -98, 0, -44);
        c.bezierCurveTo(16, -98, 90, -96, 90, -38); c.bezierCurveTo(90, 8, 24, 34, 0, 62); c.fill();
        for (const l of [-1, 1]) for (let i = 0; i < 4; i++) {
          c.save(); c.translate(l * (150 + i * 52), -10 + i * i * 4); c.rotate(l * (0.5 + i * 0.1));
          c.beginPath(); c.ellipse(0, -18, 11, 27, 0, 0, 7); c.fill(); c.restore();
        }
        c.restore();
      }),
    }), this.tapa, W / 2 + 0.05, 0.146, 0);
    cara.rotation.x = -Math.PI / 2; cara.castShadow = false;
    for (let i = 0; i < 5; i++) {
      const h = grupo(libro, 0, 0.41 - i * 0.006, 0);
      malla(new THREE.BoxGeometry(W - 0.06, 0.012, H - 0.08), papel, h, W / 2, 0, 0);
      this.hojas.push(h);
    }

    // Dibujos de cartón que se levantan de las páginas
    const pop = grupo(libro, 0, 0.42, 0);
    const carton = (f: THREE.Shape, c: string, x: number, z: number, s: number, d: number, y = 0) => {
      const g = grupo(pop, x, 0.02, z);
      const m = malla(extruir(f, 0.05, 0.025), mate(c), g, 0, y, 0); m.scale.setScalar(s);
      this.dibujos.push({ g, d }); return g;
    };
    const loma = (a: number, h: number) => { const f = new THREE.Shape(); f.moveTo(-a, 0); f.bezierCurveTo(-a * 0.6, h * 1.35, a * 0.5, h * 1.3, a, 0); f.lineTo(-a, 0); return f; };
    const redondo = (r: number, k = 8) => { const f = new THREE.Shape(); for (let i = 0; i <= 80; i++) { const a = (i / 80) * 6.2832, q = r * (1 + 0.07 * Math.abs(Math.sin((a * k) / 2))); i ? f.lineTo(Math.cos(a) * q, Math.sin(a) * q) : f.moveTo(q, 0); } return f; };
    carton(loma(1.9, 1.5), '#7fb3a4', -2.0, -1.9, 1, 0.1); carton(loma(1.9, 1.9), '#6aa394', 1.9, -1.95, 1, 0.16);
    carton(loma(1.7, 0.95), '#a9c96a', -1.95, -1.15, 1, 0.3); carton(loma(1.7, 0.8), '#97bb5b', 1.95, -1.1, 1, 0.34);
    const sol = carton(redondo(0.55, 16), '#ffc65c', 0.05, -2.2, 1, 0.5, 2.35);
    malla(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8), mate('#e9c894'), sol, 0, 0.9, 0);
    for (const [x, z, s, c, d] of [[-3.1, -0.4, 1, '#5f9a56', 0.5], [-2.5, 0.35, 0.72, '#7fb551', 0.62], [3.15, -0.35, 1.05, '#5f9a56', 0.55], [2.6, 0.5, 0.7, '#8bb955', 0.66]] as const) {
      const a = carton(redondo(0.52), c, x, z, s, d, 1.15 * s);
      malla(caja(0.13, 1, 0.07, 0.03), mate('#8a5a44'), a, 0, 0.45 * s, 0).scale.setScalar(s);
    }
    const cas = carton(new THREE.Shape([[-0.5, 0], [0.5, 0], [0.5, 0.65], [0.62, 0.65], [0, 1.25], [-0.62, 0.65], [-0.5, 0.65]].map(([x, y]) => new THREE.Vector2(x, y))), '#fbe0b8', -1.45, 0.1, 1.05, 0.58);
    malla(caja(0.24, 0.42, 0.05, 0.03), mate('#d9604c'), cas, 0, 0.21, 0.07);
    for (const [x, c, d] of [[-0.42, PAREJA.el, 0.74], [0.42, PAREJA.ella, 0.8]] as const) {
      const p = grupo(pop, x, 0, 0.95), mu = new Persona(c); mu.raiz.scale.setScalar(0.78); p.add(mu.raiz);
      mu.pose = x < 0 ? 'saludar' : 'mirar'; mu.giroCabeza = x < 0 ? 0.35 : -0.45;
      this.parejita.push(mu); this.dibujos.push({ g: p, d });
    }
    const cor = carton(formaCorazon(0.75), '#f0705c', 0, 0.55, 1, 0.92, 2.15);
    malla(new THREE.CylinderGeometry(0.022, 0.022, 1.8, 8), mate('#e9c894'), cor, 0, 0.9, 0);
  }
  private parejita: Persona[] = [];

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const meta = escena === 'portada' ? (m >= 2 ? tramo(tm, 0.2, ritmo.parte(0.6, 5, 10)) : 0) : 1;
    this.apertura = meta === 0 ? seguir(this.apertura, 0, 6, dt) : meta;
    const a = this.apertura;
    this.nube.position.y = Math.sin(t * 0.7) * 0.09;
    this.nube.rotation.y = Math.sin(t * 0.25) * 0.03;
    this.tapa.rotation.z = suave(tramo(a, 0, 0.32)) * (Math.PI - 0.04);
    this.hojas.forEach((h, i) => { h.rotation.z = suave(tramo(a, 0.07 + i * 0.035, 0.3)) * (Math.PI - 0.06 - i * 0.012); });
    for (const { g, d } of this.dibujos) {
      const s = tramo(a, 0.36 + d * 0.4, 0.2);
      g.rotation.x = -(1 - rebote(s)) * (Math.PI / 2);
      g.scale.setScalar(Math.max(0.001, suave(s * 1.6)));
      g.visible = s > 0;
    }
    for (const p of this.parejita) p.actualizar(dt, t);
  }
}

// ───────────────────────── Dos islas y un puente ─────────────────────────

const R = 3.6, TABLAS = 13, MITAD = 2.95;
const yPuente = (x: number) => 0.06 - 0.34 * (1 - (x / MITAD) ** 2);

export class DosIslas implements Mundo {
  raiz = new THREE.Group();
  progreso = 0;
  /** 0..1 según los toques de los teléfonos; null para que caminen solos. */
  caminata: number | null = null;
  private andado = 0;
  private camina = 0;
  private visto = 0;
  private sep = 8.4;
  private izq = grupo(this.raiz);
  private der = grupo(this.raiz);
  private el = new Persona(PAREJA.el);
  private ella = new Persona(PAREJA.ella);
  private tablas: THREE.Group[] = [];
  private cuerdas = grupo(this.raiz);
  private brote = new Brote();
  private humo: THREE.Mesh[] = [];
  private cometa: THREE.Group;
  private mariposas: THREE.Group[] = [];

  constructor() {
    // Isla de él
    this.izq.add(isla(R, 1));
    const c = casa(); c.position.set(-1.35, 0.24, -1.05); c.rotation.y = 0.35; this.izq.add(c);
    const s1 = saman(4, 3.1, 1.75); s1.position.set(1.1, 0.22, -1.75); this.izq.add(s1);
    pasto(this.izq, R, 150, 3, 0.35, [[-1.35, -1.05, 1.35]]);
    flores(this.izq, R, 16, 21, ['#ffd166', '#fff3d6'], 0.35, [[-1.35, -1.05, 1.4], [0.4, 0.9, 1]]);
    for (let i = 0; i < 4; i++) { const h = malla(masa(0.16, i, 0.2, 3), mate('#fff6e8', { transparent: true }), c); h.castShadow = false; this.humo.push(h); }
    const tr = mate('#c98a6a');
    malla(caja(1.1, 0.09, 0.36, 0.03), tr, this.izq, -0.1, 0.62, 2.1).rotation.y = 0.12;
    for (const x of [-0.45, 0.25]) malla(caja(0.09, 0.4, 0.3, 0.02), tr, this.izq, x - 0.05, 0.4, 2.1 - x * 0.12);

    // Isla de ella
    this.der.add(isla(R, 6, { pasto: '#a4c766', pasto2: '#7eb06a', tierra: '#b3705a' }));
    const s2 = saman(9, 2.6, 1.5, ['#b7a8f0', '#cfc4f8', '#9d8fe2']); s2.position.set(1.55, 0.2, -1.2); this.der.add(s2);
    const c2 = casa('#f3e6d8', '#3f7f8c', '#e8a13c'); c2.position.set(-1.0, 0.24, -1.7); c2.rotation.y = -0.15; c2.scale.setScalar(0.92); this.der.add(c2);
    pasto(this.der, R, 110, 8, 0.35, [[-1, -1.7, 1.3]], '#93bd58');
    flores(this.der, R, 64, 31, ['#ffb45c', '#8fc3ff', '#ffd166', '#fff3d6', '#c3a8f5'], 0.35, [[-1, -1.7, 1.35], [-0.5, 0.9, 0.75]]);
    // Cometa que ella vuela
    this.cometa = grupo(this.der);
    const rombo = new THREE.Shape([[0, 0.62], [0.42, 0.05], [0, -0.62], [-0.42, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
    malla(extruir(rombo, 0.02, 0.02), mate('#ffd166'), this.cometa);
    malla(extruir(formaCorazon(0.4), 0.04, 0.02), mate('#f0705c'), this.cometa, 0, 0.05, 0.03);
    for (let i = 0; i < 5; i++) { const l = malla(caja(0.17, 0.09, 0.03, 0.02), mate(i % 2 ? '#5cc8d7' : '#ff8a5c'), this.cometa, 0, -0.8 - i * 0.2, 0); l.userData.i = i; }
    // Mariposas
    const ala = formaCorazon(0.2);
    for (let i = 0; i < 5; i++) {
      const g = grupo(this.raiz), mt = mate(['#ffd166', '#ff8a5c', '#5cc8d7', '#fff3d6', '#e58fd0'][i], { side: THREE.DoubleSide });
      for (const l of [-1, 1]) { const a = grupo(g); const w = malla(new THREE.ShapeGeometry(ala), mt, a, l * 0.08, 0, 0); w.rotation.set(-Math.PI / 2, 0, l * 1.3); a.userData.l = l; }
      this.mariposas.push(g);
    }

    this.raiz.add(this.el.raiz, this.ella.raiz);

    // Puente
    const maderas = ['#c98f5e', '#b87c4e', '#d6a06c'], rnd = azar(12), farol = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffb648', emissiveIntensity: 2.2 });
    for (let i = 0; i < TABLAS; i++) {
      const x = mezclar(-MITAD, MITAD, (i + 0.5) / TABLAS), g = grupo(this.raiz, x, yPuente(x), 0.9);
      const m = malla(caja(0.4, 0.1, 1.35, 0.035), mate(maderas[i % 3]), g); m.rotation.y = (rnd() - 0.5) * 0.08;
      for (const l of [-1, 1]) malla(new THREE.CylinderGeometry(0.03, 0.035, 0.78, 8), mate('#8a5a44'), g, 0, 0.38, l * 0.64);
      // Farolitos en un poste sí y otros no
      if (i % 3 === 0) for (const l of [-1, 1]) malla(esfera(0.085, 14), farol, g, 0, 0.84, l * 0.64).castShadow = false;
      this.tablas.push(g);
    }
    for (const l of [-1, 1]) for (const h of [0.42, 0.75]) {
      const pts = Array.from({ length: 25 }, (_, i) => { const x = mezclar(-MITAD, MITAD, i / 24); return V(x, yPuente(x) + h + Math.sin((i / 24) * TABLAS * Math.PI) ** 2 * -0.04, 0.9 + l * 0.64); });
      malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.022, 6), mate('#f0ddb8'), this.cuerdas);
    }
    this.raiz.add(this.brote.raiz);
    this.brote.raiz.position.set(0, 1.5, 0.9);
  }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const puente = escena === 'puente';
    const despues = escena === 'recuerdos' || escena === 'encuesta' || escena === 'final';
    const paso = despues ? 2 : puente ? m : -1;
    this.sep = seguir(this.sep, puente || despues ? MITAD + R * 0.965 : 8.4, 1.8, dt);
    const s = this.sep;
    this.izq.position.set(-s, Math.sin(t * 0.7) * 0.1 * (paso < 0 ? 1 : 0.0), 0);
    this.der.position.set(s, Math.sin(t * 0.7 + 1.8) * 0.1 * (paso < 0 ? 1 : 0.0), 0);

    // Tablas: van apareciendo con los toques, y se completan solas al avanzar
    const meta = paso >= 1 ? 1 : paso === 0 ? this.progreso : 0;
    this.visto = seguir(this.visto, meta, paso >= 1 ? 6 : 4, dt);
    this.tablas.forEach((g, i) => {
      const q = limitar((this.visto * 1.02 * TABLAS - i) / 1), e = rebote(q);
      g.visible = q > 0.01;
      g.scale.setScalar(Math.max(0.001, e));
      const x = mezclar(-MITAD, MITAD, (i + 0.5) / TABLAS);
      g.position.y = yPuente(x) + (1 - e) * 1.6 + Math.sin(t * 1.4 + i * 0.5) * 0.012;
    });
    this.cuerdas.visible = this.visto > 0.985;

    // Pareja
    const casaEl = -s + 0.5, casaElla = s - 0.5, z0 = 0.95;
    let xe = casaEl, xa = casaElla, ge = 0.15, ga = -0.15;
    const alto = (x: number, cx: number) => (Math.abs(x) < MITAD ? yPuente(x) + 0.05 : alturaIsla(Math.hypot(x - cx, z0), R) - 0.01);
    this.el.giroCabeza = this.ella.giroCabeza = 0;
    if (paso < 0) {
      this.el.pose = escena === 'mundos' && m === 0 ? 'saludar' : 'quieto';
      this.ella.pose = escena === 'mundos' && m === 1 ? 'saludar' : 'mirar';
      if (escena === 'qr' || (escena === 'mundos' && m === 2)) { this.el.pose = this.ella.pose = 'mirar'; ge = 0.5; ga = -0.5; }
    } else if (paso === 0) {
      this.el.pose = this.ella.pose = tm % 6 < 3 ? 'saludar' : 'mirar'; ge = 1.1; ga = -1.1;
    } else {
      if (paso === 1 && tm <= dt * 1.5) this.andado = 0;
      const antes = this.andado, hasta = this.caminata === null ? tramo(tm, 0.7, ritmo.parte(0.65, 4.4, 9)) : this.caminata;
      this.andado = paso === 1 ? Math.min(hasta, antes + dt * 0.3) : 1;
      this.camina = paso === 1 ? seguir(this.camina, this.andado - antes > dt * 0.02 ? 1 : 0, 8, dt) : 0;
      const w = this.andado, fin = paso === 1 ? 0.55 : 0.25;
      const k = w < 1 ? w : 1;
      xe = mezclar(casaEl, -fin, k); xa = mezclar(casaElla, fin, k);
      if (paso === 2) { const j = suave(tramo(tm, 0, 0.8)); xe = -mezclar(0.55, 0.29, despues ? 1 : j); xa = -xe; }
      ge = Math.PI / 2 - (w >= 1 ? 0.35 : 0); ga = -ge;
      this.el.pose = this.ella.pose = paso === 2 ? 'abrazo' : this.camina > 0.35 && w < 1 ? 'caminar' : w >= 1 ? 'manos' : 'quieto';
    }
    this.el.raiz.position.set(xe, alto(xe, -s) + (paso < 0 ? this.izq.position.y : 0), z0);
    this.ella.raiz.position.set(xa, alto(xa, s) + (paso < 0 ? this.der.position.y : 0), z0);
    this.el.raiz.rotation.y = seguir(this.el.raiz.rotation.y, ge, 5, dt);
    this.ella.raiz.rotation.y = seguir(this.ella.raiz.rotation.y, ga, 5, dt);
    this.el.actualizar(dt, t); this.ella.actualizar(dt, t + 0.4);

    this.brote.activo = seguir(this.brote.activo, paso === 2 ? 1 : 0, 2.5, dt);
    this.brote.actualizar(t);
    this.humo.forEach((h, i) => { const c = (t * 0.22 + i / 4) % 1; h.position.set(0.55 + Math.sin(c * 5) * 0.12, 2.1 + c * 1.3, -0.25); h.scale.setScalar(0.4 + c * 1.1); (h.material as THREE.MeshStandardMaterial).opacity = Math.sin(c * Math.PI) * 0.7; });
    this.cometa.position.set(1.7 + Math.sin(t * 0.8) * 0.35, 4.6 + Math.sin(t * 1.1) * 0.25, -0.4);
    this.cometa.rotation.set(-0.2, 0, -0.35 + Math.sin(t * 0.8) * 0.18);
    this.cometa.children.forEach((l) => { if (l.userData.i !== undefined) l.position.x = Math.sin(t * 3 - l.userData.i * 0.9) * 0.05 * (l.userData.i + 1); });
    this.mariposas.forEach((g, i) => {
      const b = i % 2 ? this.izq.position.x : this.der.position.x, f = t * 0.35 + i * 2.1;
      g.position.set(b + Math.sin(f) * 2.2, 1.3 + Math.sin(f * 2.3) * 0.45, 1.2 + Math.cos(f * 1.3) * 1.3);
      g.rotation.set(0.5, -f * 1.2, 0);
      g.children.forEach((a) => { a.rotation.z = a.userData.l * (0.25 + Math.sin(t * 15 + i) * 0.75); });
    });
  }
}

// ───────────────────────── Tendedero de recuerdos ─────────────────────────

export const PASO_FOTO = 5.2;
export const xFoto = (i: number) => (i - (FOTOS.length - 1) / 2) * PASO_FOTO;

/** Lado en píxeles de la foto y de su niebla. */
const LADO = 1024;

export class Tendedero implements Mundo {
  raiz = new THREE.Group();
  private polas: THREE.Group[] = [];
  private nieblas: { c: CanvasRenderingContext2D; tx: THREE.CanvasTexture; nm: THREE.MeshBasicMaterial; niebla: THREE.Mesh; puesta: boolean }[] = [];
  private el = new Persona(PAREJA.el);
  private ella = new Persona(PAREJA.ella);

  constructor() {
    const n = FOTOS.length, largo = ((n - 1) * PASO_FOTO) / 2 + 4.4, mad = mate('#8a5a44');
    const suelo = isla(5, 14, { pasto: '#7f9ad0', pasto2: '#5a76b4', tierra: '#4c5590', loma: 0.5 });
    const deco = grupo(this.raiz);
    suelo.scale.set((largo + 1.5) / 5, 1, 1); deco.add(suelo);
    const rnd = azar(4), col = ['#ffb648', '#ffd166', '#fff3d6', '#9fc4ff'];
    for (let i = 0; i <= n; i++) {
      const g = grupo(deco, mezclar(-largo + 1.6, largo - 1.6, i / n), 0.12, 0.6);
      pasto(g, 2.2, 55, i + 50, 0.2, [], '#7f9ad0'); flores(g, 2.1, 17, i + 80, col, 0.2);
    }
    for (const l of [-1, 1]) {
      const a = saman(20 + l, 4.3, 2.3, ['#5f86b8', '#7199c8', '#4d70a4']); a.position.set(l * largo * 0.93, 0.05, -1.9); deco.add(a);
      malla(new THREE.CylinderGeometry(0.09, 0.12, 5.2, 12), mad, deco, l * (largo - 1.1), 2.5, 0);
      malla(esfera(0.17, 18), mate('#ffd166'), deco, l * (largo - 1.1), 5.15, 0);
    }
    const yc = (x: number) => 4.95 - 0.4 * (1 - (x / (largo - 1.1)) ** 2);
    const pts = Array.from({ length: 40 }, (_, i) => { const x = mezclar(-(largo - 1.1), largo - 1.1, i / 39); return V(x, yc(x), 0); });
    malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.025, 6), mate('#fff0d0'), deco);
    // Bombillitos entre fotos
    for (let i = 0; i < n * 7; i++) {
      const x = mezclar(-(largo - 1.6), largo - 1.6, (i + 0.5) / (n * 7));
      if (FOTOS.some((_, k) => Math.abs(xFoto(k) - x) < 1.5)) continue;
      malla(esfera(0.085, 14), new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffb648', emissiveIntensity: 1.7 }), deco, x, yc(x) - 0.13, 0).castShadow = false;
    }

    FOTOS.forEach((f, i) => {
      const x = xFoto(i), g = grupo(this.raiz, x, yc(x), 0.02);
      malla(caja(2.75, 3.25, 0.05, 0.02), mate('#fffaf0', { borde: 0.1 }), g, 0, -1.72, 0);
      const mat = new THREE.MeshBasicMaterial({ map: lienzo(LADO, LADO, (c, w) => ilustracion(c, i, w)), toneMapped: false });
      const foto = malla(new THREE.PlaneGeometry(2.45, 2.45), mat, g, 0, -1.48, 0.032); foto.castShadow = false;
      const pie = malla(new THREE.PlaneGeometry(2.45, 0.5), new THREE.MeshBasicMaterial({ transparent: true, map: lienzo(980, 200, (c, w, h) => { c.fillStyle = '#1f2656'; escribir(c, f.pie, w / 2, h / 2, w * 0.92, 92); }) }), g, 0, -3.0, 0.032);
      pie.castShadow = false;
      if (f.src) void fotoCuadrada(f.src, i, LADO).then((cv) => { (mat.map as THREE.CanvasTexture).image = cv; mat.map!.needsUpdate = true; });
      const cv = document.createElement('canvas'); cv.width = cv.height = LADO;
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
      const nm = new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false, opacity: 0 });
      const niebla = malla(new THREE.PlaneGeometry(2.45, 2.45), nm, g, 0, -1.48, 0.045); niebla.castShadow = niebla.receiveShadow = false; niebla.visible = false;
      this.nieblas.push({ c: cv.getContext('2d')!, tx, nm, niebla, puesta: false });
      for (const l of [-0.95, 0.95]) malla(caja(0.11, 0.36, 0.13, 0.03), mate('#e4574c'), g, l, -0.12, 0.02);
      this.polas.push(g);
    });
    rnd();
    this.el.raiz.scale.setScalar(0.95); this.raiz.add(this.el.raiz, this.ella.raiz);
  }

  empanar(i: number, cuadros: { r: Rect; color: string; nombre?: string }[]) {
    const n = this.nieblas[i]; n.c.clearRect(0, 0, LADO, LADO);
    for (const q of cuadros) pintarNiebla(n.c, q.r, LADO, q.color, q.nombre);
    n.tx.needsUpdate = true; n.puesta = true; n.niebla.visible = true; n.nm.opacity = 1;
  }
  repintar(i: number, q: { r: Rect; color: string; nombre?: string }) { const n = this.nieblas[i]; limpiarCuadro(n.c, q.r, LADO); pintarNiebla(n.c, q.r, LADO, q.color, q.nombre); n.tx.needsUpdate = true; }
  borrar(i: number, r: Rect, pts: number[]) { borrarTrazo(this.nieblas[i].c, r, LADO, pts); this.nieblas[i].tx.needsUpdate = true; }
  limpiar(i: number, r: Rect) { limpiarCuadro(this.nieblas[i].c, r, LADO); this.nieblas[i].tx.needsUpdate = true; }
  despejar() { for (const n of this.nieblas) n.puesta = false; }
  /** Punto de la foto (0..1) en coordenadas del mundo. */
  punto(i: number, x: number, y: number) { return this.polas[i].localToWorld(V((x - 0.5) * 2.45, -1.48 + (0.5 - y) * 2.45, 0.3)); }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const activa = escena === 'recuerdos' ? m : -1;
    this.polas.forEach((g, i) => {
      g.rotation.x = Math.sin(t * 0.9 + i * 1.7) * 0.05;
      g.rotation.z = Math.sin(t * 0.7 + i) * 0.018;
      g.scale.setScalar(seguir(g.scale.x, i === activa ? 1.16 : 0.94, 4, dt));
    });
    for (const n of this.nieblas) { n.nm.opacity = seguir(n.nm.opacity, n.puesta ? 1 : 0, 4, dt); n.niebla.visible = n.nm.opacity > 0.01; }
    // Caminan de foto en foto
    const meta = xFoto(Math.max(0, activa)) + 3.05, p = this.el.raiz.position;
    const antes = p.x;
    if (tm < 0.05 && Math.abs(p.x - meta) > PASO_FOTO * 1.5) p.x = meta;
    const falta = meta - p.x;
    p.x += Math.sign(falta) * Math.min(Math.abs(falta), 2.3 * dt);
    const anda = Math.abs(p.x - antes) > 1e-4, dir = Math.sign(falta) || 1;
    p.y = 0.42; p.z = 1.2;
    this.ella.raiz.position.set(p.x - 0.75, 0.42, 1.25);
    for (const q of [this.el, this.ella]) {
      q.pose = anda ? 'caminar' : 'mirar';
      q.raiz.rotation.y = seguir(q.raiz.rotation.y, anda ? dir * 1.35 : -2.5, 6, dt);
      q.actualizar(dt, t);
    }
  }
}

// ───────────────────────── Encuesta: columnas que crecen ─────────────────────────

export class Votacion implements Mundo {
  raiz = new THREE.Group();
  /** Votos de cada pregunta, por su id. */
  conteos: Record<string, number[]> = {};
  private torres = ENCUESTAS.map((e) => new Torres(e));
  private esc = ENCUESTAS.map(() => 0);

  constructor() {
    const n = Math.max(...ENCUESTAS.map((e) => e.opciones.length)), paso = n > 3 ? 3.1 : 3.9;
    const suelo = isla(5, 30, { pasto: '#7f9ad0', pasto2: '#5a76b4', tierra: '#4c5590', loma: 0.3 });
    suelo.scale.x = (paso * n) / 9; this.raiz.add(suelo, ...this.torres.map((k) => k.raiz));
  }

  /** Tomas en pares: la 2k abre la pregunta k y la 2k+1 muestra el resultado. */
  actualizar(dt: number, t: number, escena: string, m: number) {
    const cual = escena === 'encuesta' ? Math.min(ENCUESTAS.length - 1, Math.floor(m / 2)) : escena === 'final' ? ENCUESTAS.length - 1 : 0;
    this.torres.forEach((k, i) => {
      // La anterior se hunde antes de que suba la nueva
      const otra = this.esc.some((x, j) => j !== i && x > 0.05);
      this.esc[i] = i === cual ? (otra ? this.esc[i] : Math.min(1, this.esc[i] + dt * 1.6)) : Math.max(0, this.esc[i] - dt * 3);
      k.raiz.visible = this.esc[i] > 0.01;
      k.raiz.scale.setScalar(Math.max(0.001, i === cual ? rebote(this.esc[i]) : suave(this.esc[i])));
      k.conteo = this.conteos[ENCUESTAS[i].id] ?? k.conteo;
      if (k.raiz.visible) k.actualizar(dt, t, escena === 'encuesta' && m % 2 === 1);
    });
  }
}

/** Una pregunta: su letrero y una torre por opción. */
class Torres {
  raiz = new THREE.Group();
  conteo: number[];
  private cols: { g: THREE.Group; cuerpo: THREE.Mesh; arriba: THREE.Group; alto: number; gente: Persona[]; num: THREE.Mesh; n: number; brote: Brote }[] = [];

  constructor(private e: Encuesta) {
    const n = e.opciones.length, paso = n > 3 ? 3.1 : 3.9;
    this.conteo = e.opciones.map(() => 0);
    const letrero = grupo(this.raiz, 0, 7.75, -1.6);
    malla(caja(8.6, 1.25, 0.16, 0.12), mate('#26306b'), letrero);
    for (const l of [-1, 1]) malla(new THREE.CylinderGeometry(0.05, 0.07, 8, 10), mate('#26306b'), letrero, l * 4.05, -4.3, -0.1);
    malla(new THREE.PlaneGeometry(8.2, 1.1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: lienzo(1640, 220, (c, w, h) => { c.fillStyle = '#fff1d0'; escribir(c, e.pregunta, w / 2, h / 2 + 4, w * 0.95, 130); }) }), letrero, 0, 0, 0.1).castShadow = false;
    e.opciones.forEach((op, i) => {
      const x = (i - (n - 1) / 2) * paso, g = grupo(this.raiz, x, 0.2, 0.2);
      const c = ['#3f8f9c', '#f0705c', '#f2b04c', '#8a6bbd'][i % 4];
      const geo = caja(1.9, 1, 1.7, 0.16); geo.translate(0, 0.5, 0);
      const cuerpo = malla(geo, mate(c), g);
      const arriba = grupo(g);
      malla(caja(2.15, 0.2, 1.95, 0.09), mate('#fff1d6'), arriba, 0, 0.08, 0);
      const cartel = malla(new THREE.PlaneGeometry(1.8, 0.62), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: lienzo(900, 310, (k, w, h) => { k.fillStyle = '#fff8e8'; escribir(k, op, w / 2, h / 2, w * 0.92, 150, 2); }) }), arriba, 0, -0.4, 0.88);
      cartel.castShadow = false;
      const num = malla(new THREE.PlaneGeometry(1.1, 0.85), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }), g, 0, 0.45, 1.13); num.castShadow = false;
      malla(caja(1.1, 0.8, 0.2, 0.1), mate('#1f2656'), g, 0, 0.42, 1.0);
      const gente: Persona[] = [], fig = e.figuras[i];
      if (fig !== 'ella') gente.push(new Persona(PAREJA.el));
      if (fig !== 'el') gente.push(new Persona(PAREJA.ella));
      gente.forEach((p, k) => { p.raiz.position.set(gente.length > 1 ? (k ? 0.42 : -0.42) : 0, 0.18, 0); arriba.add(p.raiz); });
      const brote = new Brote(14); arriba.add(brote.raiz); brote.raiz.position.y = 1.9;
      this.cols.push({ g, cuerpo, arriba, alto: 1, gente, num, n: -1, brote });
    });
  }

  actualizar(dt: number, t: number, cerrada: boolean) {
    const max = Math.max(1, ...this.conteo), gana = this.e.correcta;
    const lider = Math.max(...this.conteo);
    this.cols.forEach((c, i) => {
      const v = this.conteo[i] ?? 0, k = cerrada ? 1 : 0.7;
      c.alto = seguir(c.alto, 1.95 + (v / Math.max(max, 3)) * 2.6 * k, 3, dt);
      c.cuerpo.scale.y = c.alto; c.arriba.position.y = c.alto;
      const premiada = cerrada && (gana === null ? v === lider && lider > 0 : i === gana);
      for (const p of c.gente) { p.pose = premiada ? 'celebrar' : cerrada ? 'mirar' : 'quieto'; p.actualizar(dt, t + i); }
      c.brote.activo = seguir(c.brote.activo, premiada ? 1 : 0, 2, dt); c.brote.actualizar(t + i);
      if (v !== c.n) {
        c.n = v;
        const mt = c.num.material as THREE.MeshBasicMaterial; mt.map?.dispose();
        mt.map = lienzo(256, 200, (q, w, h) => { q.fillStyle = '#ffe2a0'; escribir(q, String(v), w / 2, h / 2 + 6, w * 0.8, 160); }); mt.needsUpdate = true;
        c.num.scale.setScalar(1.35);
      }
      c.num.scale.setScalar(seguir(c.num.scale.x, 1, 7, dt));
    });
  }
}

// ───────────────────────── Final: linternas y constelación ─────────────────────────

export class Final implements Mundo {
  raiz = new THREE.Group();
  private el = new Persona(PAREJA.el);
  private ella = new Persona(PAREJA.ella);
  private deseos = new Map<string, { g: THREE.Group; d: Deseo; nac: number; mat: THREE.MeshBasicMaterial }>();
  private adornos: THREE.Group[] = [];
  private orden: string[] = [];
  private estrellas: THREE.Mesh[] = [];
  private trazo: THREE.Mesh;
  private subida = 0;
  /** Parte de los invitados que ya encendió su luz (0..1); null si no hay nadie conectado. */
  luces: number | null = null;
  private encendido = 0;
  private fin: THREE.Mesh;
  private reloj = 0;

  constructor() {
    this.raiz.add(isla(6.4, 41, { pasto: '#4f7a5e', pasto2: '#3d6457', tierra: '#5a4460', loma: 1.0 }));
    pasto(this.raiz, 6.4, 260, 44, 1.0, [], '#5b8a66');
    flores(this.raiz, 6.2, 36, 45, ['#b9ccff', '#fff3d6', '#c3a8f5'], 1.0, [[0, 1, 1.5]]);
    const a = saman(33, 4.6, 2.7, ['#3f6b56', '#4f7f62', '#355c50']); a.position.set(-3.1, 0.6, -1.4); this.raiz.add(a);
    const tr = malla(new THREE.CapsuleGeometry(0.24, 1.5, 8, 18), mate('#7b4f3c'), this.raiz, 0, 1.18, 0.75); tr.rotation.z = Math.PI / 2;
    this.el.raiz.position.set(-0.36, 0.88, 0.85); this.ella.raiz.position.set(0.36, 0.88, 0.85);
    this.el.pose = this.ella.pose = 'sentado'; this.el.giroCabeza = 0.35; this.ella.giroCabeza = -0.35;
    this.raiz.add(this.el.raiz, this.ella.raiz);
    const rnd = azar(8);
    for (let i = 0; i < 22; i++) {
      const g = linterna(null).g; g.userData = { x: (rnd() - 0.5) * 34, z: -9 - rnd() * 16, f: rnd(), v: 0.6 + rnd() * 0.6 };
      g.scale.setScalar(0.6 + rnd() * 0.5); this.raiz.add(g); this.adornos.push(g);
    }
    // Constelación en forma de corazón
    const sg = extruir(formaEstrella(0.5), 0.05, 0.03), pts: THREE.Vector3[] = [];
    for (let i = 0; i < 16; i++) {
      const q = (i / 16) * Math.PI * 2, x = 16 * Math.sin(q) ** 3, y = 13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q);
      const p = V(x * 0.21, 12.2 + y * 0.21, -7); pts.push(p);
      const s = malla(sg, new THREE.MeshStandardMaterial({ color: '#ffe9b8', emissive: '#ffc766', emissiveIntensity: 3.2 }), this.raiz, p.x, p.y, p.z); s.castShadow = false;
      this.estrellas.push(s);
    }
    this.trazo = malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.2), 260, 0.022, 5, true), new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0.75, fog: false }), this.raiz);
    this.trazo.castShadow = false;
    this.fin = malla(new THREE.PlaneGeometry(5.2, 1.7), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false, map: lienzo(1024, 335, (c, w, h) => { c.fillStyle = '#fff1d0'; escribir(c, 'Continuará', w / 2, h / 2, w * 0.95, 190); }) }), this.raiz, 0, 12.35, -7);
    this.fin.castShadow = false;
  }

  ponerDeseos(lista: Deseo[]) {
    const vivos = new Set(lista.map((d) => d.id));
    for (const [id, l] of this.deseos) if (!vivos.has(id)) { this.raiz.remove(l.g); l.mat.map?.dispose(); this.deseos.delete(id); }
    this.orden = this.orden.filter((i) => vivos.has(i));
    for (const d of lista) {
      const ya = this.deseos.get(d.id);
      if (ya && ya.d.texto === d.texto) continue;
      if (ya) this.raiz.remove(ya.g);
      const l = linterna(d);
      this.raiz.add(l.g);
      this.deseos.set(d.id, { ...l, d, nac: this.reloj });
      if (!ya) this.orden.push(d.id);
    }
  }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    this.reloj = t;
    const en = escena === 'final';
    this.subida = seguir(this.subida, en && m >= 1 ? 1 : 0, 0.5, dt);
    this.el.pose = this.ella.pose = 'sentado';
    this.el.actualizar(dt, t); this.ella.actualizar(dt, t + 0.7);

    // Los deseos hacen fila en arco; al avanzar, suben
    const n = this.orden.length;
    const porFila = Math.min(6, Math.max(1, n));
    this.orden.forEach((id, i) => {
      const l = this.deseos.get(id)!, fila = Math.floor(i / porFila), enFila = Math.min(porFila, n - fila * porFila), c = (i % porFila) - (enFila - 1) / 2;
      const nace = rebote(tramo(t - l.nac, 0, 0.9)), u = this.subida;
      const x = c * 2.35, y = 4.35 + fila * 2.15 - Math.abs(c) * 0.12;
      // Arriba rodean la constelación, mitad a cada lado, sin tapar el centro
      const lado = i % 2 ? 1 : -1, k = Math.floor(i / 2), porLado = Math.ceil(n / 2), ang = porLado > 1 ? (k / (porLado - 1) - 0.5) * 1.9 : 0;
      const ux = lado * (Math.cos(ang) * 3.4 + 4.6 + (k % 2) * 1.5), uy = 11.4 + Math.sin(ang) * 3.6;
      l.g.position.set(mezclar(x, ux, u), mezclar(mezclar(1.4, y, nace), uy, u) + Math.sin(t * 0.9 + i) * 0.1, mezclar(1.1 - fila * 0.6, -6, u));
      l.g.rotation.set(0, Math.sin(t * 0.5 + i) * 0.12, Math.sin(t * 0.8 + i * 2) * 0.035);
      l.g.scale.setScalar(Math.max(0.001, nace) * mezclar(1, 0.85, u));
    });
    for (const g of this.adornos) {
      const { x, z, f, v } = g.userData, c = (t * 0.028 * v + f) % 1;
      g.position.set(x + Math.sin(t * 0.3 + f * 9) * 0.6, -6 + c * 30, z);
      g.visible = en;
    }
    // El corazón se va encendiendo con las luces de la gente
    const parte = !en || m < 2 ? 0 : m >= 3 ? 1 : this.luces ?? tramo(tm, 3, 6);
    this.encendido = seguir(this.encendido, parte, 1.8, dt);
    this.estrellas.forEach((s, i) => {
      const q = s.userData.q = seguir(s.userData.q ?? 0, this.encendido * 16.4 > i + 0.3 ? 1 : 0, 5, dt);
      s.scale.setScalar(Math.max(0.001, q * (1 + Math.sin(t * 2 + i) * 0.12))); s.rotation.z = Math.sin(t + i) * 0.3;
    });
    const g = this.trazo.geometry, total = g.index!.count;
    g.setDrawRange(0, Math.floor((total * Math.min(1, this.encendido * 1.01)) / 30) * 30); this.trazo.visible = this.encendido > 0.01;
    const cie = en && m >= 3;
    (this.fin.material as THREE.MeshBasicMaterial).opacity = cie ? suave(tramo(tm, 1.4, 1.4)) : 0;
    this.fin.visible = cie;
  }
}

function linterna(d: Deseo | null) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    toneMapped: false, fog: false,
    map: lienzo(d ? 640 : 64, d ? 560 : 56, (c, w, h) => {
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f79a4e'); gr.addColorStop(0.55, '#ffc56e'); gr.addColorStop(1, '#ffeab0');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      if (!d) return;
      c.fillStyle = '#5a2a1c'; escribir(c, d.texto, w / 2, h * 0.42, w * 0.86, 78, 4);
      c.font = '700 50px "Figtree Variable"'; c.fillText(d.nombre, w / 2, h * 0.87, w * 0.8);
    }),
  });
  const w = 1.95, h = 1.7;
  const geo = new THREE.CylinderGeometry(0.5, 0.42, 1, 4, 1, true); geo.rotateY(Math.PI / 4);
  const lado = new THREE.MeshBasicMaterial({ color: '#f3a65a', side: THREE.DoubleSide, toneMapped: false, fog: false });
  if (d) {
    const m = malla(new THREE.PlaneGeometry(w, h), mat, g, 0, 0, 0.36);
    m.castShadow = m.receiveShadow = false;
    const c = malla(caja(w + 0.06, h + 0.04, 0.68, 0.1), lado, g); c.castShadow = false;
  } else { const c = malla(geo, mat, g); c.scale.set(1, 1.15, 1); c.castShadow = false; }
  const marco = mate('#a8553c');
  if (d) { malla(caja(w * 0.8, 0.07, 0.56, 0.03), marco, g, 0, -h / 2 - 0.04, 0); malla(caja(w * 0.8, 0.07, 0.56, 0.03), marco, g, 0, h / 2 + 0.04, 0); }
  return { g, mat };
}
