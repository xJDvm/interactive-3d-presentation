import { THREE, V, malla, grupo, mate, caja, esfera, lienzo, escribir, azar, limitar, mezclar, rebote, seguir, suave, tramo } from './base';
import { Persona } from './persona';
import { flores, isla, pasto } from './piezas';
import { ritmo } from './ritmo';
import { etiqueta } from './lanzados';
import type { Mundo } from './mundos';
import { MENSAJES, PAREJA } from '../../contenido/historia';

/** Avioncito de papel con la punta hacia +z. */
export function geoAvion() {
  const p = { n: [0, 0, 0.55], i: [-0.36, 0.1, -0.4], d: [0.36, 0.1, -0.4], ci: [-0.05, 0.03, -0.4], cd: [0.05, 0.03, -0.4], q: [0, -0.17, -0.36] };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([p.n, p.i, p.ci, p.n, p.cd, p.d, p.n, p.ci, p.q, p.n, p.q, p.cd].flat(), 3));
  g.computeVertexNormals();
  return g;
}

const LADO = 5.1, TECHO = 2.75, FOCOS = 25;
const cuerda = (q: number) => V(mezclar(-LADO + 1.2, LADO - 1.2, q), TECHO + 0.95 - Math.sin(q * Math.PI) * 1.25, 0.55);
/** Contorno de corazón recorrido a paso parejo, para que los aviones no se amontonen en las puntas. */
const CORAZON = (() => {
  const c = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, k) => { const a = (k / 90) * Math.PI * 2; return V(16 * Math.sin(a) ** 3 * 0.16, 6.1 + (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.14, 0); }), true);
  c.arcLengthDivisions = 400; return c;
})();
const corazon = (q: number) => CORAZON.getPointAt(((q % 1) + 1) % 1);

interface Vuelo { m: THREE.Mesh; nom?: THREE.Sprite; a: THREE.Vector3; b: THREE.Vector3; alto: number; fondo: number; q: number; dura: number }

/**
 * Dos azoteas de noche. Tomas: 0 = van y vienen los primeros mensajes; 1 = la sala lanza aviones
 * y enciende la guirnalda; 2 = todos los aviones dibujan un corazón.
 */
export class Azoteas implements Mundo {
  raiz = new THREE.Group();
  /** 0..1: focos encendidos por los teléfonos. */
  progreso = 0;
  private visto = 0;
  private el = new Persona(PAREJA.el);
  private ella = new Persona(PAREJA.ella);
  private geo = geoAvion();
  private papel = this.material('#fff6e0', 0.5);
  private vuelos: Vuelo[] = [];
  private coro: THREE.Mesh[] = [];
  private focos: THREE.MeshStandardMaterial[] = [];
  private globos: { g: THREE.Group; t: number; i: number }[] = [];
  private textos: THREE.Texture[];
  private siguiente = 0;
  private espera = 0;
  private tomaPrevia = -1;

  constructor() {
    for (const l of [-1, 1]) this.raiz.add(this.torre(l));
    for (const [p, l] of [[this.el, -1], [this.ella, 1]] as const) {
      p.raiz.position.set(l * (LADO - 0.25), TECHO + 0.02, 0.35); p.raiz.rotation.y = -l * 0.75; this.raiz.add(p.raiz);
    }
    const pts = Array.from({ length: 40 }, (_, i) => cuerda(i / 39));
    malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.018, 5), mate('#4a4568'), this.raiz).castShadow = false;
    for (let i = 0; i < FOCOS; i++) {
      const m = new THREE.MeshStandardMaterial({ color: '#6d6a8c', emissive: ['#ffb648', '#ff8a5c', '#7bd3e0'][i % 3], emissiveIntensity: 0 });
      const p = cuerda((i + 0.5) / FOCOS); malla(esfera(0.1, 14), m, this.raiz, p.x, p.y - 0.13, p.z).castShadow = false; this.focos.push(m);
    }
    for (let i = 0; i < 24; i++) { const m = malla(this.geo, this.papel, this.raiz); m.visible = false; this.coro.push(m); }
    this.textos = MENSAJES.map((x) => lienzo(760, 400, (c, w, h) => {
      c.fillStyle = x.de === 'el' ? '#d9f1f2' : '#ffe9c9';
      c.beginPath(); c.roundRect(12, 12, w - 24, h - 92, 74); c.fill();
      const px = x.de === 'el' ? w * 0.3 : w * 0.7;
      c.beginPath(); c.moveTo(px - 44, h - 90); c.lineTo(px + 44, h - 90); c.lineTo(px, h - 14); c.fill();
      c.fillStyle = '#2c2547'; escribir(c, x.texto, w / 2, (h - 80) / 2 + 6, w * 0.8, 84, 3);
    }));
    for (const l of [-1, 1]) {
      const g = grupo(this.raiz, l * (LADO - 0.55), TECHO + 2.85, 0.5);
      const m = malla(new THREE.PlaneGeometry(3.05, 1.6), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, fog: false }), g); m.castShadow = m.receiveShadow = false;
      g.visible = false; this.globos.push({ g, t: 99, i: -1 });
    }
  }

  private material(c: string, luz = 0.28) { return mate(c, { side: THREE.DoubleSide, roughness: 0.75, emissive: c, emissiveIntensity: luz }); }

  private torre(l: number) {
    const g = grupo(undefined, l * LADO, 0, 0), pared = mate(l < 0 ? '#7f93c9' : '#d99a86'), borde = mate('#f6e6cc');
    const s = isla(2.7, 60 + l, { pasto: '#56836a', pasto2: '#416b60', tierra: '#5d4a68' }); g.add(s);
    pasto(g, 2.7, 80, 61 + l, 0.35, [[0, 0, 1.4]], '#6a9a72'); flores(g, 2.6, 18, 70 + l, ['#b9ccff', '#fff3d6', '#ffd166'], 0.35, [[0, 0, 1.5]]);
    malla(caja(2.5, 2.6, 2, 0.1), pared, g, 0, 1.4, 0);
    malla(caja(2.8, 0.16, 2.3, 0.05), borde, g, 0, TECHO - 0.07, 0);
    const luz = new THREE.MeshStandardMaterial({ color: '#ffd98a', emissive: '#ffb648', emissiveIntensity: 1.1 });
    for (const x of [-0.62, 0.62]) { malla(caja(0.62, 0.72, 0.08, 0.04), borde, g, x, 1.75, 1); malla(caja(0.48, 0.58, 0.08, 0.03), luz, g, x, 1.75, 1.03); malla(caja(0.04, 0.58, 0.1, 0.01), borde, g, x, 1.75, 1.04); }
    malla(caja(0.6, 0.95, 0.08, 0.05), mate(l < 0 ? '#f2b04c' : '#3f7f8c'), g, 0, 0.75, 1.02);
    // Baranda por detrás y a los lados: deja libre el frente
    for (const x of [-1.25, -0.42, 0.42, 1.25]) malla(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), borde, g, x, TECHO + 0.3, -0.98);
    malla(caja(2.6, 0.06, 0.07, 0.02), borde, g, 0, TECHO + 0.6, -0.98);
    // Matero y farol
    malla(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 16), mate('#c9785a'), g, l * 1.0, TECHO + 0.16, 0.7);
    malla(esfera(0.25, 18), mate('#5f9a68'), g, l * 1.0, TECHO + 0.46, 0.7);
    malla(new THREE.CylinderGeometry(0.03, 0.04, 1.0, 8), borde, g, -l * 1.2, TECHO + 0.5, 0.55);
    malla(esfera(0.13, 16), luz, g, l * 1.0, TECHO + 1.0, -0.98).castShadow = false;
    return g;
  }

  /** Un avión cruza de una azotea a la otra. Lo llaman los mensajes y cada teléfono. */
  lanzar(de: 'el' | 'ella', color?: string, nombre?: string) {
    if (this.vuelos.length > 45) return;
    const l = de === 'el' ? -1 : 1, r = () => Math.random() - 0.5, m = malla(this.geo, color ? this.material(color) : this.papel, this.raiz);
    m.castShadow = false; m.scale.setScalar(color ? 0.8 : 1.15);
    // Con el nombre de la luciérnaga que lo mandó
    const nom = color && nombre ? etiqueta(nombre, color) : undefined; if (nom) { nom.scale.set(2.6, 0.65, 1); nom.position.set(l * (LADO - 0.8), TECHO + 0.7, 0.7); this.raiz.add(nom); }
    this.vuelos.push({ m, nom, a: V(l * (LADO - 0.8), TECHO + 1.1, 0.7), b: V(-l * (LADO - 0.7), TECHO + 1.0 + r() * 0.5, 0.6), alto: color ? 0.3 + Math.random() * 1.3 : 1.2, fondo: color ? r() * 2.4 : 0.5, q: 0, dura: color ? 2 + Math.random() * 0.8 : 2.3 });
  }

  private decir() {
    const i = this.siguiente++ % MENSAJES.length, de = MENSAJES[i].de, b = this.globos[de === 'el' ? 0 : 1];
    this.lanzar(de); b.i = i; b.t = 0;
    const mt = (b.g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial; mt.map = this.textos[i]; mt.needsUpdate = true;
  }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const en = escena === 'mensajes', toma = en ? m : -1;
    if (toma !== this.tomaPrevia) {
      if (toma === 0) { this.siguiente = 0; this.espera = 0; }
      if (toma < 1) this.visto = 0;
      this.tomaPrevia = toma;
    }
    // Primera toma: los mensajes se reparten a lo largo de la frase. Después siguen a su aire.
    if (toma === 0 && MENSAJES.length) {
      const n = Math.min(MENSAJES.length, Math.max(2, Math.floor(ritmo.dura / 2.6)));
      if (this.siguiente < n ? tm > ritmo.en(0.2 + (0.8 * this.siguiente) / n) : (this.espera += dt) > 4) { this.espera = 0; this.decir(); }
    } else if (toma === 1 && MENSAJES.length && (this.espera += dt) > 5) { this.espera = 0; this.decir(); }

    for (const b of this.globos) {
      b.t += dt;
      const s = toma === 0 || toma === 1 ? rebote(tramo(b.t, 0, 0.45)) * (1 - suave(tramo(b.t, 6.5, 0.4))) : 0;
      b.g.visible = s > 0.01 && b.i >= 0; b.g.scale.setScalar(Math.max(0.001, s)); b.g.position.y = TECHO + 2.85 + Math.sin(t * 1.2 + b.i) * 0.05;
    }

    this.vuelos = this.vuelos.filter((v) => {
      v.q += dt / v.dura;
      if (v.q >= 1) { this.raiz.remove(v.m); if (v.nom) this.raiz.remove(v.nom); if (v.m.material !== this.papel) (v.m.material as THREE.Material).dispose(); return false; }
      const donde = (q: number) => V().lerpVectors(v.a, v.b, q).add(V(0, Math.sin(q * Math.PI) * v.alto + Math.sin(q * 9) * 0.1, Math.sin(q * Math.PI) * v.fondo));
      v.m.position.copy(donde(v.q)); v.m.lookAt(this.raiz.localToWorld(donde(v.q + 0.02))); v.m.rotateZ(Math.sin(v.q * 7) * 0.35);
      if (v.nom) { v.nom.position.copy(v.m.position); v.nom.position.y -= 0.5; }
      return true;
    });

    this.visto = seguir(this.visto, toma === 2 ? 1 : toma === 1 ? this.progreso : 0, 3, dt);
    this.focos.forEach((f, i) => { f.emissiveIntensity = limitar(this.visto * (FOCOS + 0.5) - i) * (1.9 + Math.sin(t * 2.2 + i) * 0.35); });

    // Corazón: despegan de las dos azoteas y se acomodan antes de que termine la frase
    const dura = ritmo.parte(0.6, 3, 7);
    this.coro.forEach((a, i) => {
      const n = this.coro.length, q = toma === 2 ? suave(tramo(tm, 0.3 + (i / n) * dura * 0.5, dura * 0.5)) : 0;
      a.visible = q > 0; if (!a.visible) return;
      const f = (i / n + t * 0.025) % 1, l = f < 0.5 ? 1 : -1, d = V(l * (LADO - 0.8), TECHO + 0.8, 0.5);
      const p = corazon(f), sig = corazon(f + 0.01);
      a.position.copy(d.lerp(p, q)); a.lookAt(this.raiz.localToWorld(sig.sub(p).add(a.position))); a.scale.setScalar(0.95 * Math.min(1, q * 4));
    });

    const lanzo = (i: number) => this.globos[i].t < 0.9;
    this.el.pose = toma === 2 ? 'celebrar' : lanzo(0) ? 'saludar' : 'mirar'; this.ella.pose = toma === 2 ? 'celebrar' : lanzo(1) ? 'saludar' : 'mirar';
    this.el.actualizar(dt, t); this.ella.actualizar(dt, t + 0.6);
  }
}
