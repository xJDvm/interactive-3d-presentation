import { THREE, V, esfera, extruir, grupo, lienzo, malla, mate, rebote, suave, tramo } from './base';
import type { Luna } from './luna';

const rotulos = new Map<string, THREE.SpriteMaterial>();
/** Letrero con el nombre de quien lanzó algo. Cada nombre se dibuja una sola vez. */
export function etiqueta(nombre: string, color: string) {
  const clave = color + nombre; let m = rotulos.get(clave);
  if (!m) {
    rotulos.set(clave, (m = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, map: lienzo(512, 128, (c, w, h) => {
      c.font = '700 60px "Figtree Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const a = Math.min(w - 12, c.measureText(nombre).width + 56);
      c.fillStyle = 'rgba(18,26,68,.88)'; c.strokeStyle = color; c.lineWidth = 6; c.beginPath(); c.roundRect((w - a) / 2, 20, a, 88, 44); c.fill(); c.stroke();
      c.fillStyle = '#fff6e4'; c.fillText(nombre, w / 2, h / 2 + 2, w - 60);
    }) })));
  }
  const s = new THREE.Sprite(m); s.renderOrder = 17; return s;
}

/** Mancha de bordes redondos, con salpicaduras de distinto largo. */
function formaMancha() {
  const n = 9, p = Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * 6.283, r = k % 2 ? 0.125 : 0.165 + 0.055 * Math.sin(k * 2.4); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); });
  return new THREE.Shape(new THREE.SplineCurve([...p, p[0]]).getPoints(90));
}

const VUELO = 0.62, PEGADO = 1.0, BORRA = 0.4;
interface Tomate { g: THREE.Group; entero: THREE.Group; mancha: THREE.Group; gotas: THREE.Mesh[]; nom: THREE.Sprite; q: number; desde: THREE.Vector3; punto: THREE.Vector3; choco: boolean; giro: number }

/**
 * Tomates que vuelan hasta la Luna, chocan, se le quedan pegados un momento y se borran.
 * Todo va en el espacio de la cámara, donde también está ella.
 */
export class Tomates {
  raiz = new THREE.Group();
  alChocar?: () => void;
  private lista: Tomate[] = [];
  private bola = esfera(0.15, 24);
  private hoja = new THREE.ConeGeometry(0.035, 0.13, 6);
  private charco = extruir(formaMancha(), 0.02, 0.02);
  private pulpa = esfera(0.095, 20);
  private semilla = esfera(0.016, 8);
  private gota = esfera(0.035, 10);
  private rojo = mate('#e4473c', { roughness: 0.35, emissive: '#c22a20', emissiveIntensity: 0.4, borde: 0.5 });
  private claro = mate('#ff8a5e', { roughness: 0.35, emissive: '#e0562f', emissiveIntensity: 0.4 });
  private crema = mate('#ffe6a0', { emissive: '#ffd26a', emissiveIntensity: 0.4 });
  private verde = mate('#5f9a4c', { emissive: '#3f7a34', emissiveIntensity: 0.4 });
  constructor(private luna: Luna) {}

  private crear(nombre: string, color: string): Tomate {
    const g = grupo(this.raiz), entero = grupo(g), mancha = grupo(g);
    malla(this.bola, this.rojo, entero).scale.set(1, 0.86, 1);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283, h = malla(this.hoja, this.verde, entero, Math.cos(a) * 0.055, 0.128, Math.sin(a) * 0.055); h.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); }
    malla(this.charco, this.rojo, mancha); malla(this.pulpa, this.claro, mancha, 0, 0, 0.02).scale.z = 0.35;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; malla(this.semilla, this.crema, mancha, Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.048).scale.set(1, 1.5, 0.6); }
    const tallo = malla(this.hoja, this.verde, mancha, 0.09, 0.1, 0.05); tallo.rotation.z = -0.8; tallo.scale.setScalar(1.2);
    const gotas = Array.from({ length: 7 }, () => malla(this.gota, this.rojo, g));
    g.traverse((o) => { o.castShadow = o.receiveShadow = false; });
    const nom = etiqueta(nombre, color); nom.scale.set(1.1, 0.275, 1); g.add(nom);
    return { g, entero, mancha, gotas, nom, q: 0, desde: V(), punto: V(), choco: false, giro: Math.random() * 6 };
  }
  /** Uno a la vista, para prepararlo antes de empezar. Devuelve cómo quitarlo. */
  muestra() { const o = this.crear('Luz', '#fff'); return () => { this.raiz.remove(o.g); }; }

  /** `x`, `y`: de dónde sale en la pantalla, de -1 a 1. */
  lanzar(x: number, y: number, camara: THREE.PerspectiveCamera, nombre: string, color: string) {
    if (this.lista.length >= 40) return;
    const o = this.crear(nombre, color), z = 4, hh = Math.tan((camara.fov * Math.PI) / 360) * z, a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.6;
    o.desde.set(x * hh * camara.aspect, y * hh, -z);
    o.punto.set(Math.cos(a) * r, Math.sin(a) * r * 0.8 - 0.1, 0); o.punto.z = Math.sqrt(1 - o.punto.lengthSq()); o.punto.multiplyScalar(0.5);
    this.colocar(o); this.lista.push(o);
  }

  /** Lleva un punto de la cara de la Luna al espacio de la cámara. */
  private enLuna(p: THREE.Vector3) { return p.clone().applyMatrix4(this.luna.cuerpo.matrix).applyMatrix4(this.luna.raiz.matrix); }
  private colocar(o: Tomate) {
    const v = Math.min(1, o.q / VUELO), pega = o.q - VUELO;
    o.entero.visible = pega < 0; o.mancha.visible = pega >= 0; for (const d of o.gotas) d.visible = pega >= 0 && pega < 0.5;
    if (pega < 0) {
      o.g.position.lerpVectors(o.desde, this.enLuna(o.punto), v); o.g.position.y += Math.sin(v * Math.PI) * 0.45;
      o.g.scale.setScalar(1); o.entero.rotation.set(o.q * 11 + o.giro, 0, o.q * 6); o.nom.position.set(0, -0.3, 0);
      return;
    }
    // Pegado: sigue a la cara, escurre un poco y se encoge hasta desaparecer
    const escurre = tramo(pega, 0.25, PEGADO + BORRA - 0.25), p = o.punto.clone(); p.y -= escurre * 0.07; p.setLength(0.5);
    const c = this.enLuna(p), fuera = c.clone().sub(this.enLuna(V())).normalize(), borra = 1 - suave(tramo(pega, PEGADO, BORRA)), e = Math.max(0.001, borra);
    o.g.position.copy(c); o.g.scale.setScalar(e);
    const plano = rebote(tramo(pega, 0, 0.2));
    o.mancha.quaternion.setFromUnitVectors(V(0, 0, 1), fuera); o.mancha.rotateZ(o.giro); o.mancha.scale.set(0.5 + 0.5 * plano, (0.5 + 0.5 * plano) * (1 + escurre * 0.3), 1);
    o.nom.position.set(0, -0.32, 0.3);
    o.gotas.forEach((d, k) => { const a = (k / o.gotas.length) * 6.283 + o.giro, l = pega * (1.1 + (k % 3) * 0.4); d.position.set(Math.cos(a) * l, Math.sin(a) * l - pega * pega * 2.4, 0.15 + l * 0.4); d.scale.setScalar(Math.max(0.001, 1 - pega * 2)); });
  }
  actualizar(dt: number) {
    if (!this.lista.length) return;
    this.luna.raiz.updateMatrix(); this.luna.cuerpo.updateMatrix();
    this.lista = this.lista.filter((o) => {
      o.q += dt;
      if (!o.choco && o.q >= VUELO) { o.choco = true; this.luna.recibir(o.punto.x < 0 ? -1 : 1); this.alChocar?.(); }
      if (o.q >= VUELO + PEGADO + BORRA) { this.raiz.remove(o.g); return false; }
      this.colocar(o); return true;
    });
  }
}
