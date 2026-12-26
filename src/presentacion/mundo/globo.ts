import { THREE, V, malla, grupo, mate, caja, esfera, lienzo, escribir, extruir, formaEstrella, limitar, mezclar, rebote, seguir, suave, tramo } from './base';
import { Persona } from './persona';
import { casa, corazon3d, flores, isla, pasto, saman } from './piezas';
import { geoAvion } from './aviones';
import { Confeti } from './reparto';
import { ritmo } from './ritmo';
import type { Mundo } from './mundos';
import { HITOS, PAREJA, type Icono } from '../../contenido/historia';

export const PASO_HITO = 11;
export const xHito = (i: number) => (i - (HITOS.length - 1) / 2) * PASO_HITO;

/** Figura que representa cada momento importante. Todas miden cerca de 2 de alto. */
const FIGURAS: Record<Icono, () => THREE.Object3D> = {
  corazon: () => { const g = new THREE.Group(), c = corazon3d('#f0705c', 1.7); c.position.y = 1.15; g.add(c); return g; },
  estrella: () => { const g = new THREE.Group(); malla(extruir(formaEstrella(1.7), 0.3, 0.1), mate('#ffd166', { emissive: '#ffb648', emissiveIntensity: 0.35 }), g, 0, 1.15, 0); return g; },
  casa: () => casa(),
  arbol: () => saman(77, 2.2, 1.3, ['#f2b04c', '#ffc874', '#e59a3f']),
  avion: () => {
    const g = new THREE.Group(), m = malla(geoAvion(), mate('#fff6e0', { side: THREE.DoubleSide }), g, 0, 1.35, 0);
    m.scale.setScalar(2.1); m.rotation.set(-0.35, 0.9, 0.2); return g;
  },
  musica: () => {
    const g = new THREE.Group(), mt = mate('#7d8fe8');
    for (const x of [-0.5, 0.5]) { malla(esfera(0.32, 22), mt, g, x - 0.18, 0.42, 0).scale.set(1.15, 0.82, 0.8); malla(caja(0.13, 1.5, 0.13, 0.05), mt, g, x + 0.1, 1.15, 0); }
    malla(caja(1.13, 0.3, 0.15, 0.05), mt, g, 0.1, 1.85, 0); return g;
  },
  torta: () => {
    const g = new THREE.Group();
    malla(new THREE.CylinderGeometry(0.95, 0.95, 0.65, 40), mate('#ffd9a8'), g, 0, 0.33, 0); malla(new THREE.CylinderGeometry(0.98, 0.98, 0.14, 40), mate('#fff6e4'), g, 0, 0.68, 0);
    malla(new THREE.CylinderGeometry(0.6, 0.6, 0.5, 36), mate('#f2a07c'), g, 0, 1, 0); malla(new THREE.CylinderGeometry(0.63, 0.63, 0.12, 36), mate('#fff6e4'), g, 0, 1.28, 0);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 6.283; malla(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 8), mate(i % 2 ? '#5cc8d7' : '#e4574c'), g, Math.cos(a) * 0.38, 1.5, Math.sin(a) * 0.38);
      malla(esfera(0.06, 10), new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffa83a', emissiveIntensity: 2 }), g, Math.cos(a) * 0.38, 1.74, Math.sin(a) * 0.38).castShadow = false;
    }
    return g;
  },
  playa: () => {
    const g = new THREE.Group(), n = 8;
    malla(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 10), mate('#fff1d6'), g, 0, 1.05, 0).rotation.z = 0.12;
    for (let i = 0; i < n; i++) malla(new THREE.SphereGeometry(1.25, 10, 10, (i / n) * Math.PI * 2, (Math.PI * 2) / n, 0, Math.PI * 0.42), mate(i % 2 ? '#fff1d6' : '#3f9fb0', { side: THREE.DoubleSide }), g, -0.12, 1.0, 0).rotation.z = 0.12;
    malla(esfera(0.3, 24), mate('#ff8a5c'), g, 1.05, 0.3, 0.6); return g;
  },
  regalo: () => {
    const g = new THREE.Group(), cinta = mate('#ffd166');
    malla(caja(1.35, 1.15, 1.35, 0.08), mate('#4d7fc4'), g, 0, 0.58, 0); malla(caja(1.5, 0.28, 1.5, 0.07), mate('#5f92d8'), g, 0, 1.25, 0);
    malla(caja(0.24, 1.44, 1.53, 0.03), cinta, g, 0, 0.71, 0); malla(caja(1.53, 1.44, 0.24, 0.03), cinta, g, 0, 0.71, 0);
    for (const l of [-1, 1]) { const o = malla(new THREE.TorusGeometry(0.23, 0.075, 12, 26), cinta, g, l * 0.25, 1.6, 0); o.rotation.z = l * 0.5; o.scale.y = 0.75; }
    return g;
  },
};

/** La pareja viaja en globo. Cada toma es un hito; se agregan o quitan en `HITOS`. */
export class ViajeEnGlobo implements Mundo {
  raiz = new THREE.Group();
  /** 0..1: cuánta gente mantiene viva la llama y qué tan alto llegó. Arriba espera una estrella. */
  calor = 0;
  altura = 0;
  private estrella: THREE.Mesh;
  private logro = 0;
  private confeti = new Confeti(90, 7, 8);
  private llama: THREE.Mesh;
  private globo = grupo(this.raiz);
  private alza = 0;
  private hitos: { fig: THREE.Object3D; cartel: THREE.Group; giro: number }[] = [];
  private el = new Persona(PAREJA.el);
  private ella = new Persona(PAREJA.ella);
  private x0 = 0;
  private x = xHito(0);
  private tomaPrevia = -1;

  constructor() {
    this.estrella = malla(extruir(formaEstrella(1.5), 0.2, 0.08), mate('#ffd166', { emissive: '#ffb648', emissiveIntensity: 0.4 }), this.raiz); this.estrella.castShadow = false; this.raiz.add(this.confeti.raiz);
    HITOS.forEach((h, i) => {
      const g = grupo(this.raiz, xHito(i) + 2.7, 0, 0), giro = h.icono === 'casa' ? -0.2 : 0;
      g.add(isla(2.5, 90 + i * 3)); pasto(g, 2.5, 80, 91 + i, 0.35, [[0, -0.1, 1.1]]); flores(g, 2.4, 18, 95 + i, ['#ffd166', '#fff3d6', '#8fc7ff'], 0.35, [[0, -0.1, 1.2]]);
      const fig = grupo(g, 0, 0.32, -0.1); fig.add(FIGURAS[h.icono]());
      const cartel = grupo(g, 0, -1.25, 2.75);
      // Cuelga del borde de la isla, para no tapar la figura
      for (const x of [-1.05, 1.05]) malla(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), mate('#f0ddb8'), cartel, x, 1.55, -0.03);
      malla(caja(2.9, 1.05, 0.12, 0.08), mate('#d6a06c'), cartel, 0, 0.85, 0);
      const letra = malla(new THREE.PlaneGeometry(2.75, 0.95), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: lienzo(1100, 380, (c, w, hh) => {
        c.fillStyle = '#7a3f28'; if (h.fecha) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 84px "Figtree Variable"'; c.fillText(h.fecha, w / 2, hh * 0.19, w * 0.9); }
        c.fillStyle = '#3d2036'; escribir(c, h.titulo, w / 2, h.fecha ? hh * 0.66 : hh / 2, w * 0.92, h.fecha ? 104 : 128, 2);
      }) }), cartel, 0, 0.85, 0.075); letra.castShadow = false;
      this.hitos.push({ fig, cartel, giro });
    });

    // Globo: gajos de dos colores
    const perfil = new THREE.SplineCurve([[0.42, -2.15], [0.95, -1.45], [1.75, -0.35], [1.98, 0.55], [1.6, 1.5], [0.75, 2.08], [0.001, 2.2]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(30).map((p) => new THREE.Vector2(Math.max(0.001, p.x), p.y));
    const tela = grupo(this.globo, 0, 5.1, 0), N = 12;
    for (let i = 0; i < N; i++) malla(new THREE.LatheGeometry(perfil, 6, (i / N) * Math.PI * 2, (Math.PI * 2) / N), mate(['#ffc65c', '#fff1d6', '#4f7fc0'][i % 3], { side: THREE.DoubleSide, borde: 0.45 }), tela);
    const mimbre = mate('#b87c4e'), claro = mate('#dcae78');
    malla(caja(1.6, 0.8, 1.05, 0.12), mimbre, this.globo, 0, 0.42, 0); malla(caja(1.74, 0.14, 1.18, 0.06), claro, this.globo, 0, 0.84, 0);
    for (const y of [0.2, 0.5]) malla(caja(1.64, 0.05, 1.09, 0.02), claro, this.globo, 0, y, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) malla(new THREE.TubeGeometry(new THREE.LineCurve3(V(x * 0.76, 0.85, z * 0.48), V(x * 0.34, 3.0, z * 0.3)), 1, 0.02, 5), mate('#6b4636'), this.globo);
    this.llama = malla(new THREE.SphereGeometry(0.2, 16, 14), new THREE.MeshBasicMaterial({ color: '#ffc05a', toneMapped: false }), this.globo, 0, 2.85, 0); this.llama.castShadow = false;
    for (const [p, x] of [[this.el, -0.36], [this.ella, 0.36]] as const) { p.raiz.position.set(x, 0.32, 0); p.raiz.scale.setScalar(0.92); this.globo.add(p.raiz); }
  }

  /** Dónde está la canasta, para que las luciérnagas la acompañen. */
  get canasta() { return this.globo.position; }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const en = escena === 'viaje', i = en ? Math.min(m, HITOS.length - 1) : escena === 'encuesta' || escena === 'final' ? HITOS.length - 1 : 0;
    if (en && m !== this.tomaPrevia) {
      // Si se salta de lejos no cruza todo el cielo: entra por el lado
      this.x0 = Math.abs(xHito(i) - this.x) > PASO_HITO * 1.2 || this.tomaPrevia < 0 ? xHito(i) - 7 : this.x;
    }
    this.tomaPrevia = en ? m : -1;
    const q = en ? suave(tramo(tm, 0.1, 3.4)) : 1;
    this.x = en ? mezclar(this.x0, xHito(i), q) : xHito(i);
    const jugando = en && this.altura >= 0; this.alza = seguir(this.alza, jugando ? this.altura * 2.1 - 0.75 : 0.2, 2.2, dt);
    const viaja = Math.sin(q * Math.PI);
    this.globo.position.set(this.x - 2.5 + Math.sin(t * 0.5) * 0.12, 0.7 + Math.sin(t * 0.9) * 0.14 + this.alza + viaja * 1.1, 0.4);
    this.globo.rotation.z = Math.sin(t * 0.8) * 0.02 - viaja * 0.09;
    const f = 0.35 + this.calor * 1.1 + viaja * 0.5 + Math.sin(t * 23) * 0.06;
    this.llama.scale.set(0.7 + f * 0.4, 0.8 + f * 1.5, 0.7 + f * 0.4); this.llama.position.y = 2.75 + f * 0.22;

    // La estrella se enciende cuando la canasta llega a su altura
    this.logro = seguir(this.logro, jugando && this.altura >= 1 ? 1 : 0, 4, dt);
    const ve = jugando ? rebote(tramo(tm, 3, 0.8)) : 0; this.estrella.visible = ve > 0.01; this.estrella.scale.setScalar(Math.max(0.001, ve * (0.8 + this.logro * 0.7 + Math.sin(t * 3) * 0.04)));
    this.estrella.position.set(xHito(i) - 0.75 - this.logro * 0.35, 3.75 + Math.sin(t * 1.3) * 0.06, 0.9); this.estrella.rotation.set(0, Math.sin(t * 0.9) * 0.5, this.logro * t * 0.6); (this.estrella.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.35 + this.altura * 0.4 + this.logro * 1.4;
    this.confeti.raiz.position.x = xHito(i) - 1.5; this.confeti.activo = seguir(this.confeti.activo, this.logro > 0.5 ? 1 : 0, 2, dt); this.confeti.actualizar(dt, t);
    this.hitos.forEach((h, k) => {
      const ya = !en ? 1 : k < i ? 1 : k > i ? 0 : -1;
      const s = ya >= 0 ? ya : rebote(tramo(tm, Math.max(1.6, ritmo.en(0.15)), 0.8)), c = ya >= 0 ? ya : rebote(tramo(tm, Math.max(2.2, ritmo.en(0.3)), 0.7));
      h.fig.scale.setScalar(Math.max(0.001, s * (1 + Math.sin(t * 2 + k) * 0.015))); h.fig.rotation.y = h.giro + Math.sin(t * 0.7 + k) * 0.22 + (1 - limitar(s)) * 3;
      h.cartel.scale.setScalar(Math.max(0.001, c));
    });
    this.el.pose = tm % 7 < 2.4 && en ? 'saludar' : 'quieto'; this.ella.pose = this.calor > 0.5 ? 'celebrar' : 'quieto';
    this.el.giroCabeza = 0.45; this.ella.giroCabeza = 0.35;
    this.el.actualizar(dt, t); this.ella.actualizar(dt, t + 0.5);
  }
}
