import { THREE, V, malla, grupo, mate, esfera, mezclar, seguir, suave, tramo, rebote } from './base';
import { Persona } from './persona';
import { Brote, isla, pasto } from './piezas';
import { Confeti, extra, mueble, Rotulo } from './reparto';
import { ritmo } from './ritmo';
import type { Mundo } from './mundos';
import { vestidos, TEXTOS } from '../../contenido/historia';

const LARGO = 6.6, ANCHO = 3.5;
/** Momento (0..1), x, z y, si se detiene ahí, hacia dónde mira. */
type Tramo = [u: number, x: number, z: number, mira?: number];
const FRENTE = 4.75;
/** Cada quien camina hasta el lado abierto, se despide y se va por su acera. Nadie cruza un vidrio ni la red. */
const SALE_EL: Tramo[] = [[0, -2.75, 0.72], [0.2, -2.3, FRENTE], [0.2, -2.3, FRENTE, 1.2], [0.42, -2.3, FRENTE, 1.2], [1, -14.5, FRENTE]];
const SALE_ELLA: Tramo[] = [[0, -2.75, -0.72], [0.12, -1.0, 1.2], [0.28, -0.9, FRENTE], [0.28, -0.9, FRENTE, -1.2], [0.42, -0.9, FRENTE, -1.2], [1, 14.5, FRENTE]];

/** Un jugador: hacia dónde mira (1 = derecha), su sitio y cuánto le falta para golpear (-1..1). */
interface Jugador { p: Persona; lado: 1 | -1; casa: THREE.Vector3; meta: THREE.Vector3; g: number }

/**
 * Cancha de pádel vista de lado: la pareja a la izquierda y los rivales a la derecha.
 * Tomas: 0 llegada, 1 peloteo con toques, 2 cámara lenta, 3 punto perdido, 4 cada quien a su casa, 5 se devuelven, 6 revancha.
 */
export class Cancha implements Mundo {
  raiz = new THREE.Group();
  /** 0..1 según los toques de los teléfonos. */
  progreso = 0;
  /** Cuánto está ayudando la sala: en 0 el partido se queda congelado en el aire. Sin teléfonos, null. */
  fuerza: number | null = null;
  alGolpe?: () => void;
  private jug: Jugador[] = [];
  private bola: THREE.Mesh;
  private estela: THREE.Mesh[] = [];
  private rastro: THREE.Vector3[] = [];
  private de = V(3.6, 1.1, 1);
  private a = V(-3.6, 1.1, 1);
  private u = 0;
  private quien = 0;
  private turno = 0;
  private reloj = 0;
  private previa = -1;
  private tinte = new THREE.Color('#e6ff6a');
  private marcador: [Rotulo, Rotulo];
  private brote = new Brote(12);
  private confeti = new Confeti(120, 12, 7);

  constructor() {
    const suelo = isla(6, 61, { pasto: '#5f86b8', pasto2: '#46699c', tierra: '#4c5590', loma: 0.1 }); suelo.scale.set(1.55, 1, 1.05); this.raiz.add(suelo);
    pasto(this.raiz, 5.6, 80, 62, 0.1, [[0, 0, 4.6]], '#7f9ad0');
    const c = grupo(this.raiz, 0, 0.16, 0);
    mueble(LARGO * 2 + 0.5, 0.16, ANCHO * 2 + 0.5, '#26306b', c, 0, 0, 0); mueble(LARGO * 2, 0.06, ANCHO * 2, '#2f6fb0', c, 0, 0.09, 0, 0.02);
    const linea = mate('#fff6e4');
    for (const x of [-4.6, 4.6]) malla(new THREE.BoxGeometry(0.08, 0.012, ANCHO * 2), linea, c, x, 0.126, 0).castShadow = false;
    malla(new THREE.BoxGeometry(9.2, 0.012, 0.08), linea, c, 0, 0.126, 0).castShadow = false;
    // Red
    const malla2 = new THREE.MeshBasicMaterial({ color: '#dfe7ff', wireframe: true, transparent: true, opacity: 0.42 });
    const red = malla(new THREE.PlaneGeometry(ANCHO * 2, 0.82, 34, 6), malla2, c, 0, 0.52, 0); red.rotation.y = Math.PI / 2; red.castShadow = false;
    mueble(0.07, 0.09, ANCHO * 2, '#fff6e4', c, 0, 0.96, 0, 0.03);
    for (const z of [-1, 1]) malla(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 12), mate('#26306b'), c, 0, 0.55, z * ANCHO);
    // Vidrios: fondo y los dos extremos; el lado de la cámara queda abierto
    const vidrio = new THREE.MeshPhysicalMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0, side: THREE.DoubleSide, depthWrite: false }), poste = mate('#26306b');
    const pared = (x0: number, z0: number, x1: number, z1: number, n: number) => {
      const l = Math.hypot(x1 - x0, z1 - z0), m = malla(new THREE.PlaneGeometry(l, 2.5), vidrio, c, (x0 + x1) / 2, 1.37, (z0 + z1) / 2); m.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); m.castShadow = m.receiveShadow = false;
      for (let i = 0; i <= n; i++) malla(new THREE.CylinderGeometry(0.045, 0.045, 2.6, 8), poste, c, mezclar(x0, x1, i / n), 1.4, mezclar(z0, z1, i / n));
      const v = malla(new THREE.CylinderGeometry(0.04, 0.04, l, 8), poste, c, (x0 + x1) / 2, 2.68, (z0 + z1) / 2); if (Math.abs(x1 - x0) > 1) v.rotation.z = Math.PI / 2; else v.rotation.x = Math.PI / 2;
    };
    pared(-LARGO, -ANCHO, LARGO, -ANCHO, 6); pared(-LARGO, -ANCHO, -LARGO, ANCHO, 3); pared(LARGO, -ANCHO, LARGO, ANCHO, 3);
    const foco = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffdf9a', emissiveIntensity: 2.6 });
    // Aceras que salen de la isla hacia los dos lados, con sus farolas
    const losa = ['#6f7fc0', '#7d8ccb', '#6474b4'];
    for (let i = 0; i < 26; i++) { const x = -15.6 + i * 1.25; mueble(1.12, 0.16, 1.5, losa[i % 3], this.raiz, x, 0.1, FRENTE, 0.06); }
    for (const x of [-13.4, -9.2, 9.2, 13.4]) { malla(new THREE.CylinderGeometry(0.05, 0.07, 2.4, 10), poste, this.raiz, x, 1.3, FRENTE - 0.95); malla(esfera(0.2, 18), foco, this.raiz, x, 2.6, FRENTE - 0.95).castShadow = false; }
    // Torres de luz de estadio
    for (const x of [-1, 1]) {
      malla(new THREE.CylinderGeometry(0.07, 0.11, 6.4, 12), poste, c, x * (LARGO + 0.7), 3, -ANCHO - 0.6);
      const b = grupo(c, x * (LARGO + 0.7), 6.3, -ANCHO - 0.5); b.rotation.set(0.45, -x * 0.5, 0); mueble(1.5, 0.75, 0.16, '#26306b', b, 0, 0, 0);
      for (let i = 0; i < 6; i++) malla(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 18), foco, b, (i % 3 - 1) * 0.46, i < 3 ? 0.18 : -0.18, 0.1).rotation.x = Math.PI / 2;
    }
    // Marcador
    const m = grupo(c, 0, 4.15, -ANCHO - 0.25); mueble(5.4, 1.7, 0.18, '#1b2458', m, 0, 0, 0, 0.1);
    for (const x of [-2.2, 2.2]) malla(new THREE.CylinderGeometry(0.06, 0.06, 3.4, 10), poste, m, x, -2.4, -0.05);
    TEXTOS.marcador.forEach((nombre, i) => { const r = new Rotulo(3.7, 0.62); r.poner(nombre); r.malla.position.set(-0.65, i ? -0.38 : 0.38, 0.1); m.add(r.malla); });
    this.marcador = [new Rotulo(0.95, 0.66, '#ffd98a'), new Rotulo(0.95, 0.66, '#ffd98a')];
    this.marcador.forEach((r, i) => { r.poner('0'); r.malla.position.set(2.0, i ? -0.38 : 0.38, 0.1); m.add(r.malla); });

    const sumar = (p: Persona, lado: 1 | -1, x: number, z: number, pala: string) => { p.conPala(true, pala); this.raiz.add(p.raiz); this.jug.push({ p, lado, casa: V(x, 0.28, z), meta: V(x, 0.28, z), g: 1 }); };
    sumar(new Persona(vestidos('padel').el), 1, -4.0, 1.5, '#5cc8d7'); sumar(new Persona(vestidos('padel').ella), 1, -4.0, -1.5, '#f0a63a');
    sumar(new Persona(extra(3)), -1, 4.0, 1.5, '#c8e06b'); sumar(new Persona(extra(8)), -1, 4.0, -1.5, '#ff8a5c');
    this.bola = malla(esfera(0.13, 20), new THREE.MeshStandardMaterial({ color: '#e6ff6a', emissive: '#d8ff4a', emissiveIntensity: 0.9 }), this.raiz);
    for (let i = 0; i < 9; i++) { const e = malla(esfera(0.12, 12), new THREE.MeshBasicMaterial({ color: '#e6ff6a', transparent: true, opacity: 0.45 - i * 0.045, depthWrite: false }), this.raiz); e.castShadow = false; e.scale.setScalar(1 - i * 0.085); this.estela.push(e); }
    this.raiz.add(this.brote.raiz, this.confeti.raiz);
  }

  /** Un toque de un teléfono pinta la pelota del color de esa persona. */
  golpear(color: string) { this.tinte.set(color); }

  /** Punto del recorrido en `u` (0..1). Devuelve si camina, hacia dónde mira y si está saludando. */
  private camino(ruta: Tramo[], u: number, en: THREE.Vector3): [boolean, number, boolean] {
    const i = Math.max(0, ruta.findIndex((r, j) => j === ruta.length - 1 || u < ruta[j + 1][0])), a = ruta[i], b = ruta[Math.min(ruta.length - 1, i + 1)];
    const q = b === a ? 0 : tramo(u, a[0], b[0] - a[0]), quieto = a[1] === b[1] && a[2] === b[2];
    en.set(mezclar(a[1], b[1], q), 0.28 - 0.1 * tramo(mezclar(a[2], b[2], q), 3.4, 0.5), mezclar(a[2], b[2], q));
    return [u > 0 && u < 1 && !quieto, quieto ? a[3] ?? 0 : Math.atan2(b[1] - a[1], b[2] - a[2]), quieto && u > 0 && u < 1];
  }
  private contacto(j: Jugador) { return V(j.meta.x + j.lado * 0.55, 1.25, j.meta.z + j.lado * 0.36); }
  private sacar(i: number) {
    const j = this.jug[i]; this.quien = i; this.turno++;
    j.meta.copy(j.casa).add(V(Math.sin(this.turno * 2.3) * 0.8, 0, Math.sin(this.turno * 1.7 + i) * 0.6));
    this.de.copy(this.bola.position); this.a.copy(this.contacto(j)); this.u = 0;
  }
  private peloteo(dt: number, vel: number, k0 = false) {
    this.u += (dt / 1.15) * vel;
    if (this.u >= 1) {
      this.bola.position.copy(this.a); this.jug[this.quien].g = 0; this.alGolpe?.();
      const izq = this.quien < 2; this.sacar(izq ? 2 + (this.turno >> 1) % 2 : (this.turno >> 1) % 2);
    }
    this.bola.position.lerpVectors(this.de, this.a, this.u); this.bola.position.y += 4 * (k0 ? 1.75 : 1.75 / Math.max(0.8, vel ** 0.5)) * this.u * (1 - this.u);
    this.jug.forEach((j, i) => {
      if (i === this.quien && this.u > 0.55) j.g = -(this.u - 0.55) / 0.45; else if (j.g >= 0) j.g = Math.min(1, j.g + dt * 2.6);
      const q = j.p.raiz.position, falta = Math.hypot(j.meta.x - q.x, j.meta.z - q.z);
      q.x = seguir(q.x, j.meta.x, 4 * vel, dt); q.z = seguir(q.z, j.meta.z, 4 * vel, dt); q.y = 0.28;
      j.p.pose = falta > 0.22 && j.g > 0.5 ? 'caminar' : 'raqueta'; j.p.golpe = j.g; j.p.giroCabeza = 0;
      j.p.raiz.rotation.y = seguir(j.p.raiz.rotation.y, j.lado * (Math.PI / 2 - 0.3), 6, dt);
    });
  }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const en = escena === 'cancha', k = en ? m : 0, [el, ella, r1, r2] = this.jug;
    if (k !== this.previa) {
      if (k === 0 || k === 1 && this.previa !== 0 || k === 6) { this.bola.position.set(3.4, 1.4, 1.2); for (const j of this.jug) j.p.raiz.position.copy(j.casa); this.turno = 0; this.sacar(0); }
      this.marcador[0].poner(k === 6 ? '40' : '0'); this.marcador[1].poner(k === 6 ? '40' : k > 3 ? '15' : '0');
      this.previa = k;
    }
    let vel = 1, ritmoCuerpo = 1, corazones = 0;
    if (k <= 1) { vel = k && this.fuerza !== null ? 0.025 + this.fuerza * 1.45 : 0.85; ritmoCuerpo = Math.min(1, vel * 1.1); this.peloteo(dt, vel, true); }
    else if (k === 6) { vel = 1.75; this.tinte.set('#ff9e7a'); this.peloteo(dt, vel); }
    else if (k === 2) {
      // La pelota tarda toda la frase en pasar entre los dos
      const d = ritmo.parte(0.96, 6, 14), q = tramo(tm, 0.3, d), s = suave(q * 1.1); ritmoCuerpo = 0.22;
      this.bola.position.set(mezclar(3.4, -4.6, q), 1.5 + Math.sin(q * Math.PI) * 1.5, mezclar(0.9, 0, q));
      el.p.raiz.position.set(mezclar(-4.6, -2.75, s), 0.28, mezclar(2.0, 0.72, s)); ella.p.raiz.position.set(mezclar(-4.6, -2.75, s), 0.28 + Math.sin(tramo(q, 0.3, 0.55) * Math.PI) * 0.85, mezclar(-2.0, -0.72, s));
      const mira = suave(tramo(q, 0.5, 0.25));
      el.p.pose = q < 0.6 ? 'caminar' : 'raqueta'; ella.p.pose = q > 0.28 && q < 0.8 ? 'celebrar' : 'raqueta'; el.p.golpe = ella.p.golpe = 1;
      el.p.raiz.rotation.y = mezclar(Math.PI / 2 - 0.3, Math.PI - 0.75, mira); ella.p.raiz.rotation.y = mezclar(Math.PI / 2 - 0.3, 0.55, mira);
      for (const j of [r1, r2]) { j.p.pose = 'raqueta'; j.p.golpe = 1; j.p.raiz.position.copy(j.casa); }
      corazones = mira;
    } else {
      // Punto perdido: la pelota pica dos veces y se queda
      const q = tm, b = k === 3 ? q : 9; ritmoCuerpo = 1;
      this.bola.position.set(mezclar(-4.6, -6.0, tramo(b, 0, 1.4)), 0.42 + Math.abs(Math.cos(b * 5)) * 1.1 * Math.exp(-b * 1.7), 0.1);
      // Se despiden, salen por el lado abierto y cada quien toma su camino
      const van = k === 4 ? tramo(tm, 0.5, ritmo.parte(0.85, 6, 8.5)) : k === 5 ? 0.42 * (1 - suave(tramo(tm, 0.2, 2.2))) : 0, vuelve = k === 5;
      const nota = k === 3 && tm > 0.5 && tm < ritmo.en(0.42);
      const [ea, eg, em] = this.camino(SALE_EL, van, el.p.raiz.position), [aa, ag, am] = this.camino(SALE_ELLA, van, ella.p.raiz.position);
      el.p.pose = ea ? 'caminar' : em ? 'saludar' : nota ? 'mirar' : 'quieto'; ella.p.pose = aa ? 'caminar' : am ? 'saludar' : nota ? 'mirar' : 'quieto';
      el.p.raiz.rotation.y = seguir(el.p.raiz.rotation.y, van > 0 ? eg + (vuelve ? Math.PI : 0) : nota ? -1.5 : Math.PI - 0.75, 7, dt); ella.p.raiz.rotation.y = seguir(ella.p.raiz.rotation.y, van > 0 ? ag + (vuelve ? Math.PI : 0) : nota ? -1.7 : 0.55, 7, dt);
      if (k >= 4) { el.p.giroCabeza = van > 0.62 && van < 0.86 ? 0.9 : 0; ella.p.giroCabeza = van > 0.66 && van < 0.9 ? -0.9 : 0; }
      for (const j of [r1, r2]) { j.p.pose = k === 3 ? 'celebrar' : 'quieto'; j.p.raiz.position.set(j.casa.x, 0.28 - (k > 3 ? 0 : 0), j.casa.z); }
      if (k === 3 && tm > 0.6) this.marcador[1].poner('15');
      this.marcador[1].malla.scale.setScalar(k === 3 ? 1 + 0.35 * Math.max(0, Math.sin(tramo(tm, 0.6, 1.2) * Math.PI)) : 1);
      corazones = k === 3 && !nota && tm > 1 ? rebote(tramo(tm, ritmo.en(0.55), 0.8)) : 0;
    }
    this.reloj += dt * ritmoCuerpo * Math.max(1, vel);
    this.jug.forEach((j, i) => j.p.actualizar(dt * Math.max(k === 1 ? 0.03 : 0.5, ritmoCuerpo), this.reloj + i * 0.7));
    // Pelota con estela
    const mat = this.bola.material as THREE.MeshStandardMaterial; mat.color.lerp(this.tinte, 0.12); mat.emissive.copy(mat.color);
    this.rastro.unshift(this.bola.position.clone()); this.rastro.length = Math.min(this.rastro.length, 20);
    this.estela.forEach((e, i) => { const p = this.rastro[Math.min(this.rastro.length - 1, (i + 1) * 2)]; e.position.copy(p); (e.material as THREE.MeshBasicMaterial).color.copy(mat.color); e.visible = k < 2 || k === 3; });
    this.bola.scale.setScalar(k === 2 ? 1.25 : 1);
    this.brote.raiz.position.set(-2.75, 1.7, 0); this.brote.raiz.scale.setScalar(0.62); this.brote.activo = seguir(this.brote.activo, corazones, 3, dt); this.brote.actualizar(this.reloj);
    this.confeti.activo = seguir(this.confeti.activo, k === 1 && this.progreso >= 1 ? 1 : 0, 2, dt); this.confeti.actualizar(dt, t);
  }
}
