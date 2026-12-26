import { THREE, V, malla, grupo, mate, lienzo, limitar, mezclar, seguir, extruir, formaCorazon, formaEstrella, esfera } from './base';
import { armando } from '../../compartido/recursos';
import { ICONO } from '../../compartido/iconos';
import { COLORES, type Persona, type Reaccion } from '../../compartido/protocolo';

const halo = () => lienzo(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});

/** Polvo de luz que va quedando por donde pasa cada luciérnaga. */
class Estela {
  puntos: THREE.Points;
  private n = 900; private i = 0; private t = 0;
  private pos = new Float32Array(this.n * 3); private col = new Float32Array(this.n * 3); private dato = new Float32Array(this.n * 3);
  constructor() {
    this.dato.fill(-99); const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('dato', new THREE.BufferAttribute(this.dato, 3));
    // dato: cuándo nació, cuánto dura y qué tamaño tiene
    this.puntos = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, alto: { value: 800 } },
      vertexShader: 'attribute vec3 dato; attribute vec3 color; uniform float t, alto; varying vec3 c; varying float a; void main(){ float q = (t - dato.x) / dato.y; a = q < 0.0 || q > 1.0 ? 0.0 : 1.0 - q; c = color; vec3 p = position; p.y -= q * q * 0.35; p.x += sin(q * 5.0 + dato.x * 9.0) * 0.07; vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = a > 0.0 ? dato.z * (0.35 + 0.65 * a) * alto * projectionMatrix[1][1] * 0.5 / -v.z : 0.0; }',
      fragmentShader: 'varying vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float b = pow(1.0 - d, 2.2); gl_FragColor = vec4(mix(c, vec3(1.0), b * 0.6) * b * a * 1.5, 1.0); }',
    }));
    this.puntos.frustumCulled = false; this.puntos.renderOrder = 14;
  }
  soltar(p: THREE.Vector3, c: THREE.Color, tam: number, dura: number, riego: number) {
    const i = this.i++ % this.n, r = () => (Math.random() - 0.5) * riego;
    this.pos.set([p.x + r(), p.y + r(), p.z + r()], i * 3); this.col.set([c.r, c.g, c.b], i * 3); this.dato.set([this.t, dura, tam], i * 3);
  }
  actualizar(t: number, alto: number) { this.t = t; const m = this.puntos.material as THREE.ShaderMaterial; m.uniforms.t.value = t; m.uniforms.alto.value = alto; for (const k of ['position', 'color', 'dato']) this.puntos.geometry.attributes[k].needsUpdate = true; }
}

/** Cada invitado es una luciérnaga con su nombre. Se ven siempre: si su sitio queda fuera de cuadro, se arriman al borde. */
export class Luciernagas {
  raiz = new THREE.Group();
  /** Dónde se posa la número `i` de `n`. Lo define cada escena. */
  nido: (i: number, n: number, t: number, id: string) => THREE.Vector3 = () => V();
  /** Sitio fijo que manda sobre el nido: por ejemplo, el punto de la foto que esa persona está limpiando. */
  destino = new Map<string, THREE.Vector3>();
  /** Al votar los retratos van más pequeñas; las que ya se posaron en uno no muestran su nombre, para no tapar el dibujo. */
  posadas = new Map<string, { esc: number; nombre: boolean }>();
  private tex = halo();
  private vivas = new Map<string, { g: THREE.Group; base: THREE.Vector3; alas: THREE.Mesh[]; aura: THREE.Sprite; nom: THREE.Sprite; p: Persona; salto: number; esc: number; sale: boolean; f: number; mx: number; my: number; dx: number; dy: number; quieta: number; w: number; brillo: number; antes: THREE.Vector3; color: THREE.Color; polvo: number; posa: number }>();
  private estela = new Estela();
  /** Dos luces de verdad que siguen a las que más se mueven, para que alumbren lo que tocan. */
  private faros = [0, 1].map(() => new THREE.PointLight('#ffffff', 0, 9, 1.6));
  constructor() { this.raiz.add(this.estela.puntos, ...this.faros); }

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
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color: col, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); aura.renderOrder = 13;
    aura.scale.setScalar(1.1); g.add(aura);
    const nom = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, map: lienzo(512, 128, (c, w, h) => {
      c.font = '700 60px "Figtree Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const a = Math.min(w - 8, c.measureText(p.nombre).width + 56);
      c.fillStyle = 'rgba(18,26,68,.84)'; c.beginPath(); c.roundRect((w - a) / 2, 20, a, 88, 44); c.fill();
      c.fillStyle = '#fff6e4'; c.fillText(p.nombre, w / 2, h / 2 + 2, w - 50);
    }) }));
    nom.scale.set(1.8, 0.45, 1); nom.position.y = -0.4; nom.renderOrder = 15; g.add(nom);
    g.position.copy(desde ?? this.nido(this.vivas.size, this.vivas.size + 1, 0, p.id).add(V(3, -5, 2)));
    this.vivas.set(p.id, { g, base: g.position.clone(), alas, aura, nom, p, salto: 0, esc: 0, sale: false, f: Math.random() * 6, mx: 0, my: 0, dx: 0, dy: 0, quieta: 99, w: 0, brillo: 0, antes: g.position.clone(), color: new THREE.Color(col), polvo: 0, posa: 1 });
  }

  /** Brinco cuando esa persona hace algo en su teléfono. */
  brincar(id: string) { const l = this.vivas.get(id); if (l) l.salto = 1; }
  /** La lleva con el dedo por toda la pantalla; si la suelta, vuelve sola a su sitio. */
  mover(id: string, x: number, y: number) { const l = this.vivas.get(id); if (l) { l.mx = x; l.my = y; l.quieta = 0; } }
  /** Mientras se vota se quedan donde cada quien las puso. */
  fijas = false;
  tam = 1;
  private tamA = 1;
  posicion(id: string) { return this.vivas.get(id)?.g.position; }
  /** Dónde se ve en la pantalla: -1..1 en los dos ejes. */
  enPantalla(id: string, camara: THREE.Camera) { const p = this.posicion(id)?.clone().project(camara); return { x: limitar(p?.x ?? 0, -1, 1), y: limitar(p?.y ?? -0.6, -1, 1) }; }

  actualizar(dt: number, t: number, nombres: boolean, camara: THREE.PerspectiveCamera, alto: number) {
    this.tamA = seguir(this.tamA, this.tam, 1.5, dt);
    const n = this.vivas.size, hh = Math.tan((camara.fov * Math.PI) / 360), hw = hh * camara.aspect; let i = 0;
    for (const [id, l] of this.vivas) {
      const k0 = i, fijo = this.destino.get(id), sitio = this.nido(i++, n, t, id), d = fijo ? fijo.clone() : sitio, k = fijo ? 9 : l.base.distanceTo(d) > 25 ? 2.6 : 1.8;
      l.quieta += dt;
      const suya = l.quieta < 3.5 || (this.fijas && l.quieta < 90);
      l.w = seguir(l.w, suya && !fijo ? 1 : 0, suya ? 12 : 1.6, dt);
      l.dx = seguir(l.dx, l.mx, 18, dt); l.dy = seguir(l.dy, l.my, 18, dt);
      const posada = this.posadas.get(id), vaiven = posada ? 0.2 : 1; l.posa = seguir(l.posa, posada?.esc ?? 1, 6, dt);
      d.x += Math.sin(t * 0.9 + l.f) * 0.16 * vaiven; d.y += Math.sin(t * 1.5 + l.f * 2) * 0.14 * vaiven;
      l.base.lerp(d, 1 - Math.exp(-k * dt));
      const p = l.base.clone().applyMatrix4(camara.matrixWorldInverse);
      let z = -p.z;
      if (!fijo) {
        // Siempre dentro del cuadro. Cada una tiene su propio borde, para que no se amontonen
        const cerca = z < 5; z = limitar(z, 5, 32); const bx = hw * z * (0.93 - (k0 % 5) * 0.06), by = hh * z * (0.84 - (k0 % 3) * 0.09);
        if (cerca) { p.x = ((k0 + 0.5) / n - 0.5) * 1.5 * hw * z; p.y = -by; }
        p.x = limitar(p.x, -bx, bx); p.y = limitar(p.y, -by, by);
        p.x = mezclar(p.x, l.dx * 0.92 * hw * z, l.w); p.y = mezclar(p.y, -l.dy * 0.86 * hh * z, l.w); p.z = -z;
      }
      l.g.position.copy(p.applyMatrix4(camara.matrixWorld));
      l.salto = seguir(l.salto, 0, 3.5, dt);
      l.esc = seguir(l.esc, l.sale ? 0 : 1, 4, dt);
      const lejos = limitar(z / 14, 0.42, 1.7);
      l.g.scale.setScalar(Math.max(0.001, l.esc * l.posa * this.tamA * lejos * (1 + l.salto * 0.55)));
      // Polvo de luz: mucho cuando se mueve, unas chispas cuando está quieta. En los cambios de cámara no hace falta
      const paso = l.g.position.distanceTo(l.antes), vel = paso / Math.max(dt, 0.001) / z;
      l.brillo = seguir(l.brillo, Math.min(1, Math.max(l.w * 0.55 + vel * 1.2, l.salto)), 5, dt);
      if (paso < z * 0.5 && l.esc > 0.5) {
        l.polvo += paso / (z * 0.007) + dt * 5; const c = Math.min(7, Math.floor(l.polvo)); l.polvo -= Math.floor(l.polvo);
        for (let q = 0; q < c; q++) this.estela.soltar(l.antes.clone().lerp(l.g.position, (q + 1) / c), l.color, z * (0.014 + Math.random() * 0.02), 0.9 + Math.random() * 1.3, z * 0.012);
      }
      l.antes.copy(l.g.position);
      l.aura.scale.setScalar(1.25 + l.brillo * 1.1 + Math.sin(t * 2.4 + l.f) * 0.1);
      l.aura.material.opacity = 0.46 + 0.14 * Math.sin(t * 2.4 + l.f) + l.brillo * 0.24 + (l.p.listo ? 0.1 : 0);
      l.alas.forEach((a) => { a.rotation.z = a.userData.l * (0.5 + Math.sin(t * 34 + l.f) * 0.45); });
      l.nom.visible = posada ? posada.nombre : nombres || l.quieta < 4;
      if (l.sale && l.esc < 0.02) { this.raiz.remove(l.g); this.vivas.delete(id); }
    }
    const top = [...this.vivas.values()].sort((a, b) => b.brillo - a.brillo);
    this.faros.forEach((f, j) => { const l = top[j]; f.intensity = seguir(f.intensity, l ? (4 + l.brillo * 14) * limitar(-l.g.position.clone().applyMatrix4(camara.matrixWorldInverse).z / 13, 0.12, 1) : 0, 5, dt); if (l) { f.position.copy(l.g.position); f.color.copy(l.color); } });
    this.estela.actualizar(t, alto);
  }
}

/** Reacciones de los teléfonos: salen de la luciérnaga de cada quien y suben por delante de la cámara. */
export class Reacciones {
  raiz = new THREE.Group();
  private lista: { m: THREE.Object3D; v: number; x: number; y: number; f: number; e: number; plano: boolean }[] = [];
  private solidas: Partial<Record<Reaccion, [THREE.BufferGeometry, THREE.Material[]]>>;
  private planas = new Map<Reaccion, THREE.SpriteMaterial>();
  constructor() {
    const m = (c: string) => mate(c, { roughness: 0.5, emissive: c, emissiveIntensity: 0.3, borde: 0.5 });
    this.solidas = { corazon: [extruir(formaCorazon(0.42), 0.08, 0.04), ['#f0705c', '#ff8f7a', '#e4574c'].map(m)], estrella: [extruir(formaEstrella(0.42), 0.08, 0.04), ['#ffd166', '#ffc04a'].map(m)] };
  }
  private plana(r: Reaccion) {
    let m = this.planas.get(r);
    if (!m) {
      const map = new THREE.Texture(); armando.push(new THREE.ImageLoader().loadAsync('data:image/svg+xml,' + encodeURIComponent(ICONO[r].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '))).then((im) => { map.image = im; map.needsUpdate = true; })); map.colorSpace = THREE.SRGBColorSpace;
      this.planas.set(r, (m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false })));
    }
    return m;
  }
  /** Una de cada una, para prepararlas antes de empezar. Devuelve cómo quitarlas. */
  muestra() {
    const g = grupo(this.raiz);
    for (const r of Object.keys(ICONO) as Reaccion[]) { const s = this.solidas[r]; if (s) for (const m of s[1]) malla(s[0], m, g).castShadow = false; else g.add(new THREE.Sprite(this.plana(r))); }
    return () => { this.raiz.remove(g); };
  }
  /** `x`, `y`: de dónde sale, en unidades de la cámara. */
  lanzar(r: Reaccion, x: number, y: number) {
    if (this.lista.length > 80) return;
    const s = this.solidas[r]; let m: THREE.Object3D;
    if (s) { const q = malla(s[0], s[1][Math.floor(Math.random() * s[1].length)], this.raiz); q.castShadow = q.receiveShadow = false; m = q; }
    else { const q = new THREE.Sprite(this.plana(r).clone()); q.renderOrder = 16; this.raiz.add(q); m = q; }
    this.lista.push({ m, v: 0, x: x + (Math.random() - 0.5) * 0.5, y, f: Math.random() * 6, e: 0.7 + Math.random() * 0.6, plano: !s });
  }
  actualizar(dt: number, t: number, alto: number) {
    this.lista = this.lista.filter((o) => {
      o.v += dt / (3.1 + o.e);
      if (o.v >= 1) { this.raiz.remove(o.m); if (o.plano) (o.m as THREE.Sprite).material.dispose(); return false; }
      const s = o.e * Math.min(1, o.v * 9) * Math.min(1, (1 - o.v) * 4), giro = Math.sin(t * 1.7 + o.f) * 0.3;
      o.m.position.set(o.x + Math.sin(t * 2 + o.f) * 0.22 * Math.min(1, o.v * 5), o.y + o.v * alto * 1.9, 0);
      if (o.plano) (o.m as THREE.Sprite).material.rotation = giro; else o.m.rotation.set(0, Math.sin(t * 2.2 + o.f) * 0.7, giro);
      o.m.scale.setScalar(Math.max(0.001, s * (o.plano ? 0.56 : 1)));
      return true;
    });
  }
}
