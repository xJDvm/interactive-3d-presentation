import { THREE, malla, grupo, mate, limitar, seguir, rebote, tramo } from './base';
import { Persona } from './persona';
import { isla, pasto } from './piezas';
import { Confeti, extra, mueble, Rotulo } from './reparto';
import { ritmo } from './ritmo';
import type { Mundo } from './mundos';
import { vestidos } from '../../contenido/historia';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const disco = (r: number, c: string, p: THREE.Object3D, x: number, y = 0) => { const m = malla(new THREE.CylinderGeometry(r, r, 0.09, 30), mate(c), p, x, y, 0); m.rotation.z = Math.PI / 2; return m; };

/** Tomas: 0 muy serios frente al espejo, 1 la serie con toques, 2 pasan los días y siguen. */
export class Gimnasio implements Mundo {
  raiz = new THREE.Group();
  progreso = 0;
  /** Repeticiones que lleva la sala. */
  cuenta = 0;
  private el = new Persona(vestidos('gym').el);
  private ella = new Persona(vestidos('gym').ella);
  private otro = new Persona(extra(5));
  private barra = grupo(this.raiz);
  private caidas: THREE.Group[] = [];
  private cartel = new Rotulo(4.3, 1.0);
  private empuje = 0;
  /** Cuánto está ayudando la sala; sin teléfonos, null. */
  fuerza: number | null = null;
  private fase = 0;
  private confeti = new Confeti(120, 11, 7);

  constructor() {
    const s = isla(5.4, 74, { pasto: '#6f8fc0', pasto2: '#4f6ba4', tierra: '#4c5590', loma: 0.1 }); s.scale.x = 1.25; this.raiz.add(s); pasto(this.raiz, 5.2, 60, 75, 0.1, [[0, 0, 4.4]], '#7f9ad0');
    const g = grupo(this.raiz, 0, 0.14, 0);
    mueble(10, 0.12, 5.4, '#2b3566', g, 0, 0, -0.1, 0.05);
    for (let i = 0; i < 6; i++) mueble(1.6, 0.02, 2.4, i % 2 ? '#35417a' : '#3d4a88', g, -4.1 + i * 1.64, 0.07, 0.9, 0.01);
    // Pared con espejo y barra de luz
    mueble(10, 4.7, 0.18, '#26306b', g, 0, 2.3, -2.6, 0.1);
    malla(new THREE.PlaneGeometry(9.2, 2.5), new THREE.MeshStandardMaterial({ color: '#7fa6d8', roughness: 0.12, metalness: 0.55 }), g, 0, 1.65, -2.5).castShadow = false;
    for (const [x, w] of [[-3.2, 0.5], [-2.4, 0.16], [2.6, 0.5], [3.4, 0.16]]) { const b = malla(new THREE.PlaneGeometry(w, 3), new THREE.MeshBasicMaterial({ color: '#dcecff', transparent: true, opacity: 0.13 }), g, x, 1.65, -2.49); b.rotation.z = -0.5; b.scale.y = 0.78; b.castShadow = false; }
    malla(new THREE.BoxGeometry(8.6, 0.09, 0.09), new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffc766', emissiveIntensity: 1.9 }), g, 0, 3.08, -2.46).castShadow = false;
    this.cartel.malla.position.set(0, 3.78, -2.48); g.add(this.cartel.malla);
    // Mancuernero
    for (const y of [0.45, 0.95]) { mueble(2.5, 0.09, 0.5, '#1f2656', g, 3.4, y, -1.9); for (let i = 0; i < 4; i++) { const m = grupo(g, 2.5 + i * 0.6, y + 0.17, -1.9); m.rotation.y = Math.PI / 2; this.mancuerna(m, 0.75 + i * 0.07, ['#f0a63a', '#5cc8d7', '#e4574c', '#c8e06b'][i]); } }
    // Banco
    mueble(1.7, 0.14, 0.5, '#e4574c', g, -3.5, 0.55, -1.5, 0.07); for (const x of [-4.1, -2.9]) mueble(0.1, 0.5, 0.4, '#1f2656', g, x, 0.27, -1.5);
    // Las que caen al piso en la primera toma
    for (let i = 0; i < 2; i++) { const m = grupo(this.raiz, -0.45 + i * 0.95, 0.4, 2.2); this.mancuerna(m, 1.15, i ? '#5cc8d7' : '#f0a63a'); this.caidas.push(m); }
    this.el.raiz.position.set(-1.25, 0.2, 0.5); this.ella.raiz.position.set(1.25, 0.2, 0.5); this.otro.raiz.position.set(-3.7, 0.2, -0.4); this.otro.raiz.rotation.y = 0.7;
    this.raiz.add(this.el.raiz, this.ella.raiz, this.otro.raiz, this.confeti.raiz);
    const palo = malla(new THREE.CylinderGeometry(0.028, 0.028, 1.9, 12), new THREE.MeshStandardMaterial({ color: '#cfd6e2', metalness: 0.5, roughness: 0.3 }), this.barra); palo.rotation.z = Math.PI / 2;
    for (const l of [-1, 1]) { disco(0.3, '#e4574c', this.barra, l * 0.72); disco(0.22, '#ffd166', this.barra, l * 0.83); }
    this.el.raiz.add(this.barra);
    for (const i of [0, 1]) { const m = grupo(this.ella.raiz); this.mancuerna(m, 0.62, '#5cc8d7'); this.pesitas.push(m); }
  }
  private pesitas: THREE.Group[] = [];
  private mancuerna(p: THREE.Object3D, k: number, c: string) {
    const g = grupo(p); g.scale.setScalar(k); malla(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 12), mate('#cfd6e2'), g).rotation.z = Math.PI / 2; for (const l of [-1, 1]) { disco(0.16, c, g, l * 0.2); disco(0.12, c, g, l * 0.28); }
  }
  empujar(n: number) { this.cuenta += n; }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const k = escena === 'gimnasio' ? m : 0; if (k === 0) this.cuenta = 0;
    this.empuje = this.fuerza ?? 0.25;
    const vel = k === 1 ? 0.02 + this.empuje * 1.5 : k === 2 ? 1.1 : 0; this.fase += dt * vel;
    const alza = (d: number) => 0.5 - 0.5 * Math.cos((this.fase + d) * Math.PI * 2), fin = k === 2 && tm > ritmo.en(0.6);
    this.el.pose = fin ? 'celebrar' : k ? 'pesas' : 'quieto'; this.ella.pose = fin ? 'celebrar' : k ? 'sentadilla' : 'quieto';
    this.el.golpe = alza(0); this.ella.golpe = alza(0.35);
    this.el.giroCabeza = k === 0 ? 0.55 * tramo(tm, ritmo.en(0.55), 0.5) : 0.15; this.ella.giroCabeza = k === 0 ? -0.55 * tramo(tm, ritmo.en(0.55), 0.5) : -0.15;
    this.otro.pose = k === 1 ? 'celebrar' : 'mirar'; this.otro.giroCabeza = 0.3;
    // Tiembla cuando la barra pesa
    const esfuerzo = k === 1 ? Math.sin(t * 45) * 0.012 * this.el.golpe : 0; this.el.raiz.rotation.z = esfuerzo;
    for (const [p, d] of [[this.el, 0], [this.ella, 0.5], [this.otro, 1]] as const) p.actualizar(dt, t + d);
    const a = this.el.mano(0), b = this.el.mano(1); this.barra.visible = !!k && !fin; this.barra.position.copy(a.add(b).multiplyScalar(0.5)); this.barra.position.z += 0.06;
    this.pesitas.forEach((q, i) => { q.visible = !!k && !fin; q.position.copy(this.ella.mano(i as 0 | 1)); });
    this.caidas.forEach((c, i) => { const q = Math.max(0, tm - 0.5 - i * 0.35), y = k ? 0.42 : 0.42 + Math.abs(Math.cos(Math.min(q, 1.6) * 5.2)) * 2.4 * Math.exp(-q * 3.2) * (q < 1.6 ? 1 : 0); c.position.y = y; c.rotation.set(0, 0.35 - i * 0.8, limitar(1 - q, 0, 1) * 0.5 * (k ? 0 : 1)); });
    if (k === 0) this.cartel.poner('Sin excusas');
    else if (k === 1) this.cartel.poner(this.cuenta ? `${this.cuenta} ${this.cuenta === 1 ? 'repetición' : 'repeticiones'}` : '¡A entrenar!');
    else this.cartel.poner(fin ? 'Y hoy también' : DIAS[Math.floor(tm / 0.42) % 7]);
    this.cartel.malla.scale.setScalar(seguir(this.cartel.malla.scale.x, 1 + (k === 1 ? this.empuje * 0.08 : fin ? 0.12 * rebote(tramo(tm, ritmo.en(0.6), 0.5)) : 0), 9, dt));
    this.confeti.activo = seguir(this.confeti.activo, fin || (k === 1 && this.progreso >= 1) ? 1 : 0, 2, dt); this.confeti.actualizar(dt, t);
  }
}
