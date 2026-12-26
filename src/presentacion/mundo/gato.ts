import { THREE, malla, grupo, mate, esfera, seguir } from './base';

export interface Pelaje { pelo: string; rayas: string; panza: string; ojos: string; chaleco?: string; lazo?: string; placa?: string }

/** Gato peludo de plastilina, sentado y mirando hacia +z. Mide 0.8 de alto. */
export class Gato {
  raiz = new THREE.Group();
  giroCabeza = 0;
  /** Brinca de contento. */
  feliz = false;
  private cuerpo: THREE.Group;
  private cabeza: THREE.Group;
  private cola: THREE.Group[] = [];
  private orejas: THREE.Mesh[] = [];
  private ojos: THREE.Group[] = [];
  private fase = Math.random() * 6;
  private salto = 0;

  constructor(o: Pelaje) {
    const pelo = mate(o.pelo), rayas = mate(o.rayas), panza = mate(o.panza), rosa = mate('#f2a7a0'), negro = new THREE.MeshStandardMaterial({ color: '#2a1c22', roughness: 0.3 });
    const e = (r: number, m: THREE.Material, p: THREE.Object3D, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => { const k = malla(esfera(r, 24), m, p, x, y, z); k.scale.set(sx, sy, sz); return k; };
    const c = (this.cuerpo = grupo(this.raiz));
    e(0.2, pelo, c, 0, 0.2, -0.04, 1.05, 1, 1.05);
    e(0.165, o.chaleco ? mate(o.chaleco) : pelo, c, 0, 0.34, 0.02, 1.08, 1.1, 0.98);
    e(0.12, panza, c, 0, 0.3, 0.105, 0.95, 1.35, 0.75);
    for (const l of [-1, 1]) {
      e(0.09, pelo, c, l * 0.17, 0.1, 0.03, 0.85, 1, 1.35);
      malla(new THREE.CapsuleGeometry(0.047, 0.17, 6, 12), panza, c, l * 0.075, 0.13, 0.15);
      e(0.056, panza, c, l * 0.075, 0.04, 0.18, 1, 0.75, 1.25);
    }
    // Cola en cadena para que ondee
    let p: THREE.Object3D = grupo(c, 0.1, 0.08, -0.2);
    for (let i = 0; i < 7; i++) { const g = grupo(p, i ? 0.055 : 0, i ? 0.05 : 0, 0); e(0.062 + Math.sin(i / 2) * 0.014, i === 6 ? panza : i % 2 ? rayas : pelo, g, 0, 0, 0); this.cola.push(g); p = g; }

    const h = (this.cabeza = grupo(c, 0, 0.6, 0.06));
    e(0.2, pelo, h, 0, 0, 0, 1.12, 0.95, 0.95);
    for (const l of [-1, 1]) e(0.1, pelo, h, l * 0.15, -0.06, 0.03, 1, 0.9, 0.8);
    // Melena del cuello
    for (const l of [-1, 0, 1]) e(0.09, panza, c, l * 0.075, 0.46, 0.1 - Math.abs(l) * 0.03, 1.1, 0.9, 0.8);
    // Máscara blanca: sube por la nariz
    for (const l of [-1, 1]) e(0.072, panza, h, l * 0.045, -0.065, 0.158, 1.05, 0.85, 0.75);
    e(0.05, panza, h, 0, 0.02, 0.166, 0.72, 1.7, 0.55); e(0.05, panza, h, 0, -0.115, 0.14, 1.1, 0.8, 0.8);
    e(0.02, rosa, h, 0, -0.025, 0.208, 1.25, 0.85, 0.8);
    for (const l of [-1, 1]) {
      const b = malla(new THREE.TorusGeometry(0.022, 0.005, 6, 14, Math.PI), negro, h, l * 0.021, -0.066, 0.213); b.rotation.z = Math.PI; b.castShadow = false;
      const ojo = grupo(h, l * 0.092, 0.03, 0.158); ojo.rotation.y = l * 0.24;
      e(0.042, mate(o.ojos, { roughness: 0.3 }), ojo, 0, 0, 0, 1, 1.05, 0.5); e(0.027, negro, ojo, 0, 0, 0.0145, 0.85, 1.15, 0.4); e(0.008, new THREE.MeshBasicMaterial({ color: '#fff' }), ojo, 0.01, 0.014, 0.025).castShadow = false;
      this.ojos.push(ojo);
      const or = malla(new THREE.ConeGeometry(0.082, 0.17, 20), pelo, h, l * 0.135, 0.2, 0); or.rotation.z = l * -0.3; or.scale.z = 0.55; this.orejas.push(or);
      malla(new THREE.ConeGeometry(0.052, 0.12, 16), rosa, or, 0, -0.012, 0.045).scale.z = 0.5;
      for (const k of [0, 1]) { const w = malla(new THREE.CapsuleGeometry(0.0028, 0.13, 3, 6), panza, h, l * 0.18, -0.055 - k * 0.028, 0.15); w.rotation.z = Math.PI / 2 + l * (0.12 - k * 0.25); w.castShadow = false; }
      e(0.02, rayas, h, l * 0.05, 0.158, 0.105, 0.6, 2, 0.6);
    }
    e(0.02, rayas, h, 0, 0.17, 0.105, 0.6, 2.2, 0.6);
    if (o.lazo) { const m = mate(o.lazo); for (const l of [-1, 1]) e(0.05, m, c, l * 0.055, 0.42, 0.185, 1.25, 0.85, 0.5).rotation.z = l * 0.3; e(0.024, m, c, 0, 0.42, 0.205); }
    if (o.placa) malla(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20), new THREE.MeshStandardMaterial({ color: o.placa, roughness: 0.35, metalness: 0.3 }), c, 0, 0.365, 0.21).rotation.x = Math.PI / 2;
  }

  actualizar(dt: number, t: number) {
    const f = t + this.fase, resp = 1 + Math.sin(f * 2.4) * 0.012;
    this.salto = seguir(this.salto, this.feliz ? 1 : 0, 6, dt);
    this.cuerpo.position.y = Math.abs(Math.sin(f * 6)) * 0.12 * this.salto; this.cuerpo.scale.set(1 / resp, resp, 1 / resp);
    this.cola.forEach((g, i) => { g.rotation.z = (i ? 0.12 : -0.1) + Math.sin(f * 1.8 - i * 0.6) * 0.16; });
    this.cabeza.rotation.set(Math.sin(f * 0.9) * 0.04, seguir(this.cabeza.rotation.y, this.giroCabeza + Math.sin(f * 0.5) * 0.12, 4, dt), Math.sin(f * 0.7) * 0.07);
    // De vez en cuando sacude una oreja
    this.orejas.forEach((o, i) => { const c = (f + i * 1.7) % 4.3; o.rotation.x = c < 0.25 ? Math.sin(c * 50) * 0.18 : 0; });
    const c = f % 4.1, abierto = c < 0.16 ? Math.abs(c - 0.08) / 0.08 : 1;
    for (const o of this.ojos) o.scale.y = 0.1 + 0.9 * abierto;
  }
}
