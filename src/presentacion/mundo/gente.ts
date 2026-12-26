import { THREE, V, malla, grupo, mate, lienzo, seguir, extruir, formaCorazon, formaEstrella, esfera } from './base';
import { COLORES, type Persona, type Reaccion } from '../../compartido/protocolo';

const halo = () => lienzo(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});

/** Cada invitado es una luciérnaga con su nombre. */
export class Luciernagas {
  raiz = new THREE.Group();
  /** Dónde se posa la número `i` de `n`. Lo define cada escena. */
  nido: (i: number, n: number, t: number, id: string) => THREE.Vector3 = () => V();
  /** Sitio fijo que manda sobre el nido: por ejemplo, el punto de la foto que esa persona está limpiando. */
  destino = new Map<string, THREE.Vector3>();
  private tex = halo();
  private vivas = new Map<string, { g: THREE.Group; base: THREE.Vector3; alas: THREE.Mesh[]; aura: THREE.Sprite; nom: THREE.Sprite; p: Persona; salto: number; esc: number; sale: boolean; f: number; mx: number; my: number; dx: number; dy: number; quieta: number }>();

  poner(lista: Persona[]) {
    const ids = new Set(lista.filter((p) => p.conectada).map((p) => p.id));
    for (const [id, l] of this.vivas) l.sale = !ids.has(id);
    for (const p of lista) {
      if (!p.conectada) continue;
      const ya = this.vivas.get(p.id);
      if (ya && ya.p.nombre === p.nombre && ya.p.color === p.color) {
        if (p.listo && !ya.p.listo) ya.salto = 1;
        ya.p = p; continue;
      }
      if (ya) this.raiz.remove(ya.g);
      this.crear(p, ya?.g.position);
    }
  }

  private crear(p: Persona, desde?: THREE.Vector3) {
    const col = COLORES[p.color] ?? COLORES[0], g = grupo(this.raiz);
    const cuerpo = malla(esfera(0.13, 20), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.1 }), g); cuerpo.castShadow = false;
    const cab = malla(esfera(0.085, 16), mate('#4b2b38'), g, 0, 0.13, 0.05); cab.castShadow = false;
    const alas = [-1, 1].map((l) => {
      const a = malla(esfera(0.12, 14), new THREE.MeshStandardMaterial({ color: '#fffbe8', transparent: true, opacity: 0.75, roughness: 0.3 }), g, l * 0.13, 0.09, -0.06);
      a.scale.set(1, 0.55, 0.2); a.userData.l = l; a.castShadow = false; return a;
    });
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
    aura.scale.setScalar(1.1); g.add(aura);
    const nom = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false, map: lienzo(512, 128, (c, w, h) => {
      c.font = '700 60px "Figtree Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const a = Math.min(w - 8, c.measureText(p.nombre).width + 56);
      c.fillStyle = 'rgba(18,26,68,.84)'; c.beginPath(); c.roundRect((w - a) / 2, 20, a, 88, 44); c.fill();
      c.fillStyle = '#fff6e4'; c.fillText(p.nombre, w / 2, h / 2 + 2, w - 50);
    }) }));
    nom.scale.set(1.8, 0.45, 1); nom.position.y = -0.4; g.add(nom);
    g.position.copy(desde ?? this.nido(this.vivas.size, this.vivas.size + 1, 0, p.id).add(V(3, -5, 2)));
    this.vivas.set(p.id, { g, base: g.position.clone(), alas, aura, nom, p, salto: 0, esc: 0, sale: false, f: Math.random() * 6, mx: 0, my: 0, dx: 0, dy: 0, quieta: 9 });
  }

  /** Brinco cuando esa persona hace algo en su teléfono. */
  brincar(id: string) { const l = this.vivas.get(id); if (l) l.salto = 1; }
  /** La lleva con el dedo; si la suelta, vuelve sola a su sitio. */
  mover(id: string, x: number, y: number) { const l = this.vivas.get(id); if (l) { l.mx = x; l.my = y; l.quieta = 0; } }
  /** Cuánto se puede alejar de su sitio, para que nunca tape a los protagonistas. */
  alcance = V(2, 1, 0);
  tam = 1;
  private tamA = 1;
  posicion(id: string) { return this.vivas.get(id)?.g.position; }

  actualizar(dt: number, t: number, visibles: boolean, nombres: boolean) {
    this.tamA = seguir(this.tamA, this.tam, 1.5, dt);
    const n = this.vivas.size; let i = 0;
    for (const [id, l] of this.vivas) {
      const fijo = this.destino.get(id), sitio = this.nido(i++, n, t, id), d = fijo ? fijo.clone() : sitio, k = fijo ? 9 : l.base.distanceTo(d) > 25 ? 2.6 : 1.8;
      l.quieta += dt;
      const suelta = l.quieta > 3.5;
      l.dx = seguir(l.dx, suelta ? 0 : l.mx, suelta ? 1.5 : 9, dt); l.dy = seguir(l.dy, suelta ? 0 : l.my, suelta ? 1.5 : 9, dt);
      d.x += Math.sin(t * 0.9 + l.f) * 0.16; d.y += Math.sin(t * 1.5 + l.f * 2) * 0.14;
      // El recorrido del dedo va aparte del vuelo hacia el sitio, para que responda al momento
      l.base.lerp(d, 1 - Math.exp(-k * dt));
      l.g.position.set(l.base.x + l.dx * this.alcance.x, l.base.y - l.dy * this.alcance.y, l.base.z);
      l.salto = seguir(l.salto, 0, 3.5, dt);
      l.esc = seguir(l.esc, visibles && !l.sale ? 1 : 0, 4, dt);
      l.g.scale.setScalar(Math.max(0.001, l.esc * this.tamA * (1 + l.salto * 0.55)));
      l.aura.material.opacity = 0.5 + 0.22 * Math.sin(t * 2.4 + l.f) + l.salto * 0.4 + (l.p.listo ? 0.18 : 0);
      l.alas.forEach((a) => { a.rotation.z = a.userData.l * (0.5 + Math.sin(t * 34 + l.f) * 0.45); });
      l.nom.visible = nombres;
      if (l.sale && l.esc < 0.02) { this.raiz.remove(l.g); this.vivas.delete(id); }
    }
  }
}

/** Reacciones de los teléfonos: suben por delante de la cámara. */
export class Reacciones {
  raiz = new THREE.Group();
  private lista: { m: THREE.Mesh; v: number; x: number; f: number; e: number }[] = [];
  private geos: Record<Reaccion, THREE.BufferGeometry>;
  private mats: Record<Reaccion, THREE.Material[]>;
  constructor() {
    this.geos = { corazon: extruir(formaCorazon(0.42), 0.08, 0.04), estrella: extruir(formaEstrella(0.42), 0.08, 0.04), risa: esfera(0.2, 24) };
    const m = (c: string) => mate(c, { roughness: 0.5, emissive: c, emissiveIntensity: 0.3, borde: 0.5 });
    this.mats = { corazon: ['#f0705c', '#ff8f7a', '#e4574c'].map(m), estrella: ['#ffd166', '#ffc04a'].map(m), risa: ['#ffd45e'].map(m) };
  }
  lanzar(r: Reaccion, ancho: number) {
    if (this.lista.length > 70) return;
    const mats = this.mats[r], m = malla(this.geos[r], mats[Math.floor(Math.random() * mats.length)], this.raiz);
    m.castShadow = m.receiveShadow = false;
    if (r === 'risa') {
      const n = new THREE.MeshBasicMaterial({ color: '#4b2b38' });
      for (const l of [-1, 1]) { const o = malla(new THREE.TorusGeometry(0.036, 0.011, 6, 14, Math.PI), n, m, l * 0.075, 0.035, 0.185); o.castShadow = false; }
      const b = malla(new THREE.CircleGeometry(0.09, 20, Math.PI, Math.PI), n, m, 0, -0.01, 0.203); b.castShadow = false;
    }
    this.lista.push({ m, v: 0, x: (Math.random() - 0.5) * ancho * 1.7, f: Math.random() * 6, e: 0.7 + Math.random() * 0.6 });
  }
  actualizar(dt: number, t: number, alto: number) {
    this.lista = this.lista.filter((o) => {
      o.v += dt / (3.1 + o.e);
      if (o.v >= 1) { this.raiz.remove(o.m); return false; }
      o.m.position.set(o.x + Math.sin(t * 2 + o.f) * 0.22, -alto - 0.4 + o.v * alto * 1.9, 0);
      o.m.rotation.set(0, Math.sin(t * 2.2 + o.f) * 0.7, Math.sin(t * 1.7 + o.f) * 0.3);
      o.m.scale.setScalar(o.e * Math.min(1, o.v * 9) * Math.min(1, (1 - o.v) * 4));
      return true;
    });
  }
}
