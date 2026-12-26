import { THREE, V, malla, grupo, mate, caja, esfera, extruir, formaEstrella, azar, limitar, mezclar, rebote, seguir } from './base';
import { isla, pasto } from './piezas';
import { Confeti, guirnalda, mueble, reflector } from './reparto';
import type { Mundo } from './mundos';

export interface Competidor { id: string; color: string; /** 0..1 */ alto: number; gana: boolean }
const BASE = 0.5, ALTO = 4.3;

/** La arena de los minijuegos: cada luciérnaga va sobre una torre que crece con sus puntos. Tomas: 0-1 estrellas, 2-3 reflejos, 4-5 podio, 6-7 retratos. */
export class Arena implements Mundo {
  raiz = new THREE.Group();
  gente: Competidor[] = [];
  /** El podio ya dijo quién ganó. */
  revelado = false;
  private torres = new Map<string, { g: THREE.Group; cuerpo: THREE.Mesh; corona: THREE.Group; x: number; h: number; c: number }>();
  private estrellas: { m: THREE.Mesh; x: number; v: number; f: number }[] = [];
  private confeti = new Confeti(170, 15, 9.5);
  private focos = [reflector(), reflector('#cfe0ff')];
  private luces: THREE.MeshStandardMaterial[] = [];

  constructor() {
    const s = isla(6, 91, { pasto: '#7a6fb8', pasto2: '#5a5399', tierra: '#463f7d', loma: 0.1 }); s.scale.set(1.6, 1, 1); this.raiz.add(s); pasto(this.raiz, 5.7, 70, 92, 0.1, [[0, 0, 4.9]], '#9a90d6');
    mueble(16.4, 0.3, 4.4, '#26306b', this.raiz, 0, 0.12, 0, 0.12); mueble(16.6, 0.1, 4.6, '#f2c25c', this.raiz, 0, 0.27, 0, 0.05); mueble(16.2, 0.1, 4.2, '#8e2f45', this.raiz, 0, 0.33, 0, 0.05);
    // Estandartes a los lados del estrado
    for (const x of [-8.6, 8.6]) {
      malla(new THREE.CylinderGeometry(0.06, 0.09, 6.6, 12), mate('#d9b25a'), this.raiz, x, 3.2, -1.7); malla(esfera(0.17, 16), mate('#f2c25c'), this.raiz, x, 6.6, -1.7);
      const f = new THREE.Shape([[-0.75, 0], [0.75, 0], [0.75, -2.7], [0, -2.1], [-0.75, -2.7]].map(([a, b]) => new THREE.Vector2(a, b)));
      malla(extruir(f, 0.04, 0.02), mate('#8e2f45'), this.raiz, x * 0.915, 6.1, -1.65); malla(extruir(formaEstrella(0.85), 0.05, 0.02), mate('#f2c25c'), this.raiz, x * 0.915, 5.15, -1.58);
    }
    this.luces.push(guirnalda(this.raiz, V(-8.6, 6.5, -1.7), V(0, 7.4, -1.7), 12, 0.5), guirnalda(this.raiz, V(0, 7.4, -1.7), V(8.6, 6.5, -1.7), 12, 0.5));
    const r = azar(5), oro = mate('#ffd166', { emissive: '#ffb648', emissiveIntensity: 0.8 }), roja = mate('#ff5a5a', { emissive: '#ff2a3a', emissiveIntensity: 0.7 }), geo = extruir(formaEstrella(0.55), 0.09, 0.03);
    for (let i = 0; i < 20; i++) { const m = malla(geo, i % 5 === 4 ? roja : oro, this.raiz); m.castShadow = false; this.estrellas.push({ m, x: (r() - 0.5) * 17, v: 0.16 + r() * 0.12, f: r() }); }
    this.raiz.add(this.confeti.raiz, ...this.focos.map((f) => f.g));
  }

  private crear(c: Competidor) {
    const g = grupo(this.raiz, 0, 0.38, 0), geo = caja(1, 1, 1.25, 0.09); geo.translate(0, 0.5, 0);
    const cuerpo = malla(geo, mate(c.color), g), corona = grupo(g), oro = mate('#ffcf4d', { emissive: '#ffae2a', emissiveIntensity: 0.5, metalness: 0.4, roughness: 0.35 });
    malla(new THREE.CylinderGeometry(0.4, 0.34, 0.24, 24, 1, true), mate('#ffcf4d', { side: THREE.DoubleSide, emissive: '#ffae2a', emissiveIntensity: 0.5 }), corona);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; malla(new THREE.ConeGeometry(0.11, 0.3, 10), oro, corona, Math.cos(a) * 0.37, 0.25, Math.sin(a) * 0.37); malla(esfera(0.06, 12), mate(i % 2 ? '#e4574c' : '#5cc8d7'), corona, Math.cos(a) * 0.37, 0.43, Math.sin(a) * 0.37); }
    const t = { g, cuerpo, corona, x: 0, h: BASE, c: 0 }; this.torres.set(c.id, t); return t;
  }
  /** Donde se posa la luciérnaga de esa persona. */
  sitio(id: string) { const t = this.torres.get(id); return t ? V(t.x, 0.38 + t.h + 0.78, 0.3) : undefined; }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const en = escena === 'juego', k = en ? m : 0, n = this.gente.length, paso = Math.min(2.5, 15.2 / Math.max(1, n)), podio = k === 4 || k === 5;
    for (const [id, q] of this.torres) if (!this.gente.some((c) => c.id === id)) { this.raiz.remove(q.g); this.torres.delete(id); }
    this.gente.forEach((c, i) => {
      const q = this.torres.get(c.id) ?? this.crear(c), x = (i - (n - 1) / 2) * paso;
      q.x = q.h === BASE && !q.g.userData.ya ? x : seguir(q.x, x, 4, dt); q.g.userData.ya = true;
      // En el podio todas suben y bajan hasta que se sabe quién ganó
      const suspenso = podio && !this.revelado, meta = BASE + ALTO * (suspenso ? 0.45 + 0.3 * Math.sin(tm * 3.1 + i * 1.9) : c.alto);
      q.h = seguir(q.h, meta, suspenso ? 3 : 5, dt); q.g.position.x = q.x;
      q.cuerpo.scale.set(paso * 0.8, q.h, 1); (q.cuerpo.material as THREE.MeshStandardMaterial).color.set(c.color);
      q.c = limitar(q.c + dt * (podio && this.revelado && c.gana ? 1.4 : -3)); q.corona.visible = q.c > 0.01;
      q.corona.position.set(0, q.h + mezclar(4, 1.35, rebote(q.c)) + Math.sin(t * 2) * 0.04, 0.3); q.corona.rotation.set(0.12, t * 0.9, 0);
    });
    const llueve = en && k === 0 ? 1 : 0;
    for (const e of this.estrellas) {
      e.f = (e.f + dt * e.v) % 1; const s = llueve * Math.min(1, e.f * 8, (1 - e.f) * 8); e.m.visible = s > 0.02; if (!e.m.visible) continue;
      e.m.position.set(e.x, 9 - e.f * 8.6, -1.1); e.m.rotation.set(0, 0, t * 1.4 + e.x); e.m.scale.setScalar(s);
    }
    const g = this.gente.findIndex((c) => c.gana), gx = g < 0 ? 0 : (g - (n - 1) / 2) * paso;
    this.focos.forEach((f, i) => { const l = i ? 1 : -1, x = podio && this.revelado ? gx : Math.sin(tm * (podio ? 1.9 : 0.6) + i * 2.4) * 6; f.g.position.x = seguir(f.g.position.x, x, 5, dt); f.g.position.y = 0.4; f.g.rotation.z = l * 0.16; f.fuerza(podio ? 1 : 0.35); });
    this.luces.forEach((l, i) => { l.emissiveIntensity = 1.4 + Math.sin(t * 2.6 + i * 1.6) * 0.7; });
    this.confeti.activo = seguir(this.confeti.activo, podio && this.revelado && g >= 0 ? 1 : 0, 2, dt); this.confeti.actualizar(dt, t);
  }
}
