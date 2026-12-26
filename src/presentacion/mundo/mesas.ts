import { THREE, V, malla, grupo, mate, esfera, lienzo, escribir, mezclar, seguir, tramo, rebote } from './base';
import { Persona } from './persona';
import { Brote, flores, isla, pasto, saman } from './piezas';
import { Confeti, extra, guirnalda, mueble, Rotulo } from './reparto';
import { ritmo } from './ritmo';
import type { Mundo } from './mundos';
import { PADRINOS, vestidos } from '../../contenido/historia';

const RB = 0.085, MX = 1.75, MZ = 0.9, BOLSAS = [-1, 0, 1].flatMap((x) => [-1, 1].map((z) => [x * MX, z * MZ]));

/** Una mesa de pool de verdad: las bolas chocan, rebotan y caen en las troneras. */
export class Pool implements Mundo {
  raiz = new THREE.Group();
  alChoque?: () => void;
  private gente: Persona[];
  private bolas: { m: THREE.Mesh; x: number; z: number; vx: number; vz: number; cae: number }[] = [];
  private taco: THREE.Group;
  private tiro = false;
  private previo = 9;
  private brote = new Brote(10);

  constructor() {
    this.raiz.add(isla(5, 71, { pasto: '#6f8fc0', pasto2: '#4f6ba4', tierra: '#4c5590', loma: 0.2 })); pasto(this.raiz, 4.9, 90, 72, 0.2, [[0, 0, 2.6]], '#7f9ad0');
    const g = grupo(this.raiz, 0, 0.18, 0), mad = '#7b4a35';
    for (const x of [-1, 1]) for (const z of [-1, 1]) mueble(0.24, 0.85, 0.24, mad, g, x * 1.55, 0.42, z * 0.72, 0.07);
    mueble(MX * 2 + 0.5, 0.3, MZ * 2 + 0.5, mad, g, 0, 0.88, 0, 0.12); mueble(MX * 2, 0.05, MZ * 2, '#2f8f86', g, 0, 1.035, 0, 0.01);
    for (const z of [-1, 1]) for (const x of [-1, 1]) mueble(MX - 0.3, 0.13, 0.12, '#25756e', g, x * MX / 2, 1.09, z * (MZ + 0.05), 0.05);
    for (const x of [-1, 1]) mueble(0.12, 0.13, MZ * 2 - 0.34, '#25756e', g, x * (MX + 0.05), 1.09, 0, 0.05);
    for (const [x, z] of BOLSAS) malla(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 22), mate('#17171f'), g, x, 1.055, z).castShadow = false;
    // Lámpara baja, como en las películas
    mueble(2.3, 0.1, 0.5, '#26306b', g, 0, 3.75, 0); const luz = new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffc766', emissiveIntensity: 2 });
    malla(new THREE.BoxGeometry(2.1, 0.03, 0.36), luz, g, 0, 3.69, 0).castShadow = false; for (const x of [-0.9, 0.9]) malla(new THREE.CylinderGeometry(0.012, 0.012, 3, 6), mate('#26306b'), g, x, 5.3, 0);
    const col = ['#ffd166', '#4f7fc0', '#e4574c', '#8a6bbd', '#f0915c', '#5fa56a', '#a8493c', '#26262e'];
    for (let i = 0; i < 16; i++) {
      const mt = i ? new THREE.MeshStandardMaterial({ roughness: 0.22, map: lienzo(256, 128, (c, w, h) => { const k = col[(i - 1) % 8]; c.fillStyle = i > 8 ? '#fff8ea' : k; c.fillRect(0, 0, w, h); if (i > 8) { c.fillStyle = k; c.fillRect(0, h * 0.28, w, h * 0.44); } for (const x of [w / 4, (3 * w) / 4]) { c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(x, h / 2, 21, 0, 7); c.fill(); c.fillStyle = '#22222a'; escribir(c, String(i), x, h / 2 + 2, 34, 28, 1, 'Figtree Variable'); } }) }) : new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.2 });
      this.bolas.push({ m: malla(esfera(RB, 24), mt, g), x: 0, z: 0, vx: 0, vz: 0, cae: 0 });
    }
    this.gente = [vestidos('casual').el, vestidos('casual').ella, PADRINOS.el, PADRINOS.ella].map((a) => new Persona(a));
    ([[-3.0, 0.25, 1.5], [-2.35, -1.75, 0.8], [2.35, -1.75, -0.6], [3.1, -0.5, -1.3]] as const).forEach(([x, z, r], i) => { const p = this.gente[i]; p.raiz.position.set(x, 0.18, z); p.raiz.rotation.y = r; this.raiz.add(p.raiz); });
    this.taco = grupo(g); const palo = malla(new THREE.CylinderGeometry(0.014, 0.032, 2.1, 12), mate('#dcae78'), this.taco, -1.12, 0.13, 0); palo.rotation.z = -Math.PI / 2 + 0.12;
    this.raiz.add(this.brote.raiz); this.brote.raiz.position.set(-2.7, 1.9, -0.7); this.brote.raiz.scale.setScalar(0.6);
    this.armar();
  }
  private armar() {
    this.tiro = false; let k = 1;
    this.bolas.forEach((b) => Object.assign(b, { vx: 0, vz: 0, cae: 0 })); Object.assign(this.bolas[0], { x: -1.05, z: 0.03 });
    for (let f = 0; f < 5; f++) for (let c = 0; c <= f; c++) Object.assign(this.bolas[k++], { x: 0.55 + f * RB * 1.76, z: (c - f / 2) * RB * 2.03 });
  }
  private fisica(dt: number) {
    const B = this.bolas, n = 6, h = dt / n; let choque = false;
    for (let s = 0; s < n; s++) {
      for (const b of B) {
        if (b.cae) continue;
        b.x += b.vx * h; b.z += b.vz * h; const v = Math.hypot(b.vx, b.vz), f = Math.max(0, 1 - (0.55 * h) / Math.max(v, 1e-4) - 0.28 * h); b.vx *= f; b.vz *= f;
        if (BOLSAS.some(([x, z]) => Math.hypot(b.x - x, b.z - z) < 0.14) && b !== B[0]) { b.cae = 0.001; continue; }
        if (Math.abs(b.x) > MX - RB) { b.x = Math.sign(b.x) * (MX - RB); b.vx *= -0.8; } if (Math.abs(b.z) > MZ - RB) { b.z = Math.sign(b.z) * (MZ - RB); b.vz *= -0.8; }
      }
      for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) {
        const a = B[i], b = B[j]; if (a.cae || b.cae) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= RB * 2 || d < 1e-6) continue;
        const nx = dx / d, nz = dz / d, rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz, x = (RB * 2 - d) / 2; a.x -= nx * x; a.z -= nz * x; b.x += nx * x; b.z += nz * x;
        if (rel > 0) { a.vx -= rel * nx * 0.96; a.vz -= rel * nz * 0.96; b.vx += rel * nx * 0.96; b.vz += rel * nz * 0.96; if (rel > 0.35) choque = true; }
      }
    }
    if (choque) this.alChoque?.();
  }
  actualizar(dt: number, t: number, escena: string, _m: number, tm: number) {
    const en = escena === 'pool', saque = Math.max(2.4, ritmo.en(0.28));
    if (en && tm < this.previo) this.armar(); this.previo = en ? tm : 9;
    if (en && !this.tiro && tm > saque) { this.tiro = true; Object.assign(this.bolas[0], { vx: 6.4, vz: -0.12 }); this.alChoque?.(); }
    if (this.tiro) this.fisica(Math.min(dt, 0.05));
    for (const b of this.bolas) { if (b.cae) b.cae = Math.min(1, b.cae + dt * 4); b.m.position.set(b.x, 1.06 + RB - b.cae * 0.3, b.z); b.m.rotation.set(b.z / RB, 0, -b.x / RB); b.m.visible = b.cae < 1; }
    const q = tm - saque, va = q < 0 ? -0.22 * (0.5 - 0.5 * Math.cos(Math.max(0, tm - 0.8) * 4)) : 0.12 - Math.min(1, Math.max(0, q - 0.4)) * 1.4;
    this.taco.position.set(-1.17 + va, 1.06, 0.03); this.taco.visible = q < 1.4;
    const [el, ella, d, a] = this.gente, fiesta = en && tm > ritmo.en(0.55);
    el.pose = fiesta ? 'celebrar' : 'manos'; ella.pose = fiesta ? 'celebrar' : 'mirar'; d.pose = fiesta ? 'mirar' : 'quieto'; a.pose = fiesta ? 'saludar' : 'quieto';
    el.giroCabeza = fiesta ? 0.5 : 0; ella.giroCabeza = fiesta ? -0.6 : 0;
    this.gente.forEach((p, i) => p.actualizar(dt, t + i)); this.brote.activo = seguir(this.brote.activo, fiesta ? 1 : 0, 2, dt); this.brote.actualizar(t);
  }
}

const FAMILIA = 8, xSilla = (i: number) => -6.3 + i * 1.18, X_EL = 5.1;
/** Tomas: 0 la llegada, 1 todos voltean y la sala manda apoyo, 2 lo aceptan. */
export class Familia implements Mundo {
  raiz = new THREE.Group();
  /** 0..1 según las reacciones de la sala. */
  apoyo = 0;
  private gente: Persona[] = [];
  private el = new Persona(vestidos('salida').el);
  private ella = new Persona(vestidos('salida').ella);
  private dudas: THREE.Mesh[] = [];
  private luces: THREE.MeshStandardMaterial[] = [];
  private comida: THREE.Group[] = [];
  private tam = 0.74;
  private confeti = new Confeti(120, 14, 7);

  constructor() {
    const s = isla(6, 81, { pasto: '#5a78ac', pasto2: '#425d92', tierra: '#4c5590', loma: 0.15 }); s.scale.set(1.45, 1, 0.85); this.raiz.add(s);
    const deco = grupo(this.raiz); for (const x of [-7.6, 7.6]) { const a = saman(83 + x, 5, 2.3, ['#4d70a4', '#5f86b8', '#7199c8']); a.position.set(x, 0, -2.6); deco.add(a); }
    for (const x of [-5, 0, 5]) flores(grupo(deco, x, 0, 2.6), 1.7, 9, 85 + x, ['#ffd166', '#fff3d6', '#9fc4ff'], 0.05);
    // Mesa con mantel
    mueble(13.6, 0.12, 1.5, '#fff1d6', this.raiz, -0.5, 1.02, 0.55, 0.05); mueble(13.5, 0.4, 1.42, '#c9604f', this.raiz, -0.5, 0.8, 0.55, 0.04);
    for (let i = 0; i < 9; i++) for (const z of [-1, 1]) mueble(0.14, 0.85, 0.14, '#7b4a35', this.raiz, -6.9 + i * 1.6, 0.42, 0.55 + z * 0.55);
    const silla = (x: number) => { mueble(0.86, 1.75, 0.12, '#7b4a35', this.raiz, x, 1.0, -0.85, 0.1); mueble(0.86, 0.12, 0.72, '#93603f', this.raiz, x, 0.62, -0.52); };
    for (let i = 0; i < FAMILIA; i++) {
      const p = new Persona(extra(20 + i * 3)), x = xSilla(i); silla(x); p.raiz.position.set(x, 0.42, -0.45); p.raiz.scale.setScalar(1.08); p.pose = 'sentado'; this.raiz.add(p.raiz); this.gente.push(p);
      const d = new Rotulo(0.7, 0.8, '#ffd98a'); d.poner('?'); d.malla.position.set(x + 0.42, 2.75, -0.2); this.raiz.add(d.malla); this.dudas.push(d.malla);
    }
    for (const [p, x] of [[this.ella, 3.6], [this.el, X_EL]] as const) { silla(x); p.raiz.position.set(x, 0.42, -0.45); p.pose = 'sentado'; this.raiz.add(p.raiz); }
    // La comida llega cuando ya es de la familia
    const barro = mate('#c8875a'), arepa = mate('#f4d9a0');
    for (let i = 0; i < 10; i++) {
      const g = grupo(this.raiz, -6.3 + i * 1.28, 1.08, 0.6 + (i % 2) * 0.22); malla(new THREE.CylinderGeometry(0.36, 0.28, 0.07, 26), barro, g, 0, 0.035, 0);
      if (i % 2) for (let k = 0; k < 3; k++) malla(new THREE.CylinderGeometry(0.15, 0.15, 0.075, 22), arepa, g, Math.cos(k * 2.1) * 0.15, 0.11 + k * 0.02, Math.sin(k * 2.1) * 0.13);
      else for (let k = 0; k < 2; k++) { mueble(0.46, 0.13, 0.2, '#5f8f4c', g, 0, 0.13 + k * 0.13, (k - 0.5) * 0.09, 0.05); malla(new THREE.TorusGeometry(0.1, 0.009, 6, 20), mate('#fff1d6'), g, (k - 0.5) * 0.12, 0.14 + k * 0.13, (k - 0.5) * 0.09).rotation.y = Math.PI / 2; }
      this.comida.push(g);
    }
    for (const [a, b] of [[-7.4, 0], [0, 7.4]]) this.luces.push(guirnalda(this.raiz, V(a, 5.0, -1.4), V(b, 5.0, -1.4), 12, 0.5));
    this.raiz.add(this.confeti.raiz);
  }
  animar(n: number) { this.apoyo = Math.min(1, this.apoyo + n); }
  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const en = escena === 'familia', k = en ? m : 0; if (k === 0 || (k === 1 && tm < 0.1)) this.apoyo = 0;
    const giro = k === 1 ? ritmo.en(0.3) : 0, miran = k >= 1 && tm > giro, bien = k === 2 || this.apoyo >= 1;
    this.gente.forEach((p, i) => {
      const lejos = 1 - i / FAMILIA; p.giroCabeza = seguir(p.giroCabeza, miran && !(k === 2) ? 0.95 + lejos * 0.12 : Math.sin(t * 0.6 + i) * 0.3, 9, dt);
      p.raiz.rotation.y = seguir(p.raiz.rotation.y, miran && k === 1 ? 0.5 : 0, 9, dt); p.pose = k === 2 && tm > 0.8 ? 'celebrar' : 'sentado'; p.raiz.position.y = k === 2 && tm > 0.8 ? 0.5 : 0.42; p.actualizar(dt, t + i * 1.3);
      const q = k === 1 ? rebote(tramo(tm, giro + 0.5 + i * 0.12, 0.5)) * (bien ? 0 : 1) : 0; this.dudas[i].scale.setScalar(Math.max(0.001, seguir(this.dudas[i].scale.x, q, 12, dt))); this.dudas[i].rotation.z = Math.sin(t * 3 + i) * 0.12;
    });
    // Se encoge del susto y crece con el apoyo
    this.tam = seguir(this.tam, k === 0 ? 1 : k === 2 ? 1.12 : miran ? mezclar(0.62, 1.05, this.apoyo) : 1, 4, dt); this.el.raiz.scale.setScalar(this.tam);
    const susto = k === 1 && miran ? 1 - this.apoyo : 0; this.el.raiz.position.x = X_EL + Math.sin(t * 38) * 0.018 * susto; this.el.raiz.position.y = mezclar(0.42, 0.66, tramo(1 - this.tam, 0, 0.38));
    this.el.giroCabeza = k === 1 ? Math.sin(t * 2.2) * 0.5 * susto - 0.3 : -0.5; this.ella.giroCabeza = k === 0 ? Math.sin(t) * 0.4 : 0.6;
    this.el.pose = k === 2 && tm > 1 ? 'saludar' : 'sentado'; this.ella.pose = k === 2 && tm > 1 ? 'celebrar' : 'sentado'; this.el.actualizar(dt, t); this.ella.actualizar(dt, t + 0.6);
    this.comida.forEach((g, i) => { const q = k === 2 ? rebote(tramo(tm, 0.5 + i * 0.1, 0.5)) : 0; g.visible = q > 0.01; g.scale.setScalar(Math.max(0.001, q)); });
    const brillo = k === 2 ? 2.2 : k === 1 ? this.apoyo * 2.2 : 0.15; for (const l of this.luces) l.emissiveIntensity = seguir(l.emissiveIntensity, brillo, 3, dt);
    this.confeti.activo = seguir(this.confeti.activo, k === 2 && tm > 1 ? 1 : 0, 2, dt); this.confeti.actualizar(dt, t);
  }
}
