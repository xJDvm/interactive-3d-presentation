import { THREE, V, malla, grupo, mate, esfera, lienzo, extruir, formaEstrella, seguir, limitar } from './base';

/** La locutora: una luna en gorro de dormir, que alumbra. Mira hacia +z; radio aproximado 0.5. */
export class Luna {
  raiz = new THREE.Group();
  /** 0..1, volumen de la voz en este instante. */
  boca = 0;
  dormida = true;
  /** Dirección a la que mira, en -1..1. */
  mirada = new THREE.Vector2();
  readonly cuerpo = grupo(this.raiz);
  /** Sacudida al recibir un golpe: se apaga sola. */
  private susto = 0;
  private deLado = 1;
  private ojos: THREE.Group[] = [];
  private globos: THREE.Group[] = [];
  private cerrados: THREE.Mesh[] = [];
  private crema: THREE.MeshStandardMaterial;
  /** Cuánto alumbra: sube de noche. */
  brillo = 0.2;
  private cejas: THREE.Mesh[] = [];
  private labio: THREE.Mesh;
  private lengua: THREE.Mesh;
  private sonrisa: THREE.Mesh;
  private gorro: THREE.Group[] = [];
  private manos: THREE.Group[] = [];
  private zetas: THREE.Mesh[] = [];
  private halo: THREE.Sprite;
  private estrella: THREE.MeshStandardMaterial;
  /** Hacia dónde cae el gorro (1 derecha, -1 izquierda): siempre al centro, para que la estrella no se salga de la pantalla. */
  caida = 1;
  private caidaA = 1;
  private base: THREE.Group;
  private sueno = 1;
  private abierta = 0;
  private gesto = 0;
  private previa = V();
  private vel = V();

  constructor() {
    const crema = mate('#ffe9b8', { emissive: '#ffcf7a', emissiveIntensity: 0.2, borde: 0.5 });
    this.crema = crema;
    const crater = mate('#f3cf8d', { emissive: '#ffc062', emissiveIntensity: 0.12 });
    const oscuro = new THREE.MeshStandardMaterial({ color: '#33202c', roughness: 0.3 });
    const c = this.cuerpo;
    malla(esfera(0.5, 56), crema, c);
    // Resplandor: un aro de luz pegado al borde y otro ancho que se pierde en el cielo
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, map: lienzo(512, 512, (k) => {
      const g = k.createRadialGradient(256, 256, 0, 256, 256, 256);
      for (const [d, o] of [[0, 0.9], [0.36, 0.8], [0.42, 0.42], [0.55, 0.19], [0.75, 0.06], [1, 0]]) g.addColorStop(d, `rgba(255,214,140,${o})`);
      k.fillStyle = g; k.fillRect(0, 0, 512, 512);
    }) }));
    this.halo.position.z = -0.45; this.halo.renderOrder = -1; this.raiz.add(this.halo);

    const pegar = (o: THREE.Object3D, x: number, y: number, r = 0.5) => {
      const d = V(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)));
      o.position.copy(d).multiplyScalar(r);
      o.lookAt(d.multiplyScalar(5));
      c.add(o);
      return o;
    };
    for (const [x, y, r] of [[-0.8, 0.08, 0.075], [0.76, -0.42, 0.09], [0.86, 0.06, 0.05], [-0.62, -0.62, 0.06], [-0.3, -0.84, 0.045], [0.4, -0.78, 0.04]]) {
      const cr = malla(esfera(r, 22), crater); pegar(cr, x, y, 0.488); cr.scale.z = 0.22;
    }
    for (const l of [-1, 1]) {
      const g = new THREE.Group(); pegar(g, l * 0.33, 0.1, 0.487);
      malla(esfera(0.092, 26), new THREE.MeshStandardMaterial({ color: '#fffdf6', roughness: 0.25 }), g).scale.set(0.92, 1.14, 0.42);
      const iris = grupo(g);
      malla(esfera(0.06, 22), oscuro, iris, 0, 0, 0.028).scale.set(0.95, 1.12, 0.35);
      malla(esfera(0.018, 12), new THREE.MeshBasicMaterial({ color: '#fff' }), iris, 0.02, 0.028, 0.048);
      malla(esfera(0.009, 10), new THREE.MeshBasicMaterial({ color: '#fff' }), iris, -0.018, -0.022, 0.048);
      this.ojos.push(iris);
      this.globos.push(g);
      // Ojo cerrado: una pestaña curva hacia abajo
      const p = malla(new THREE.TorusGeometry(0.075, 0.014, 10, 24, Math.PI * 0.8), oscuro);
      pegar(p, l * 0.33, 0.12, 0.505); p.rotateZ(Math.PI * 1.1);
      this.cerrados.push(p);
      const ceja = malla(new THREE.CapsuleGeometry(0.015, 0.09, 4, 10), mate('#c98a4b'));
      pegar(ceja, l * 0.33, 0.42, 0.512); ceja.rotateZ(Math.PI / 2 - l * 0.2);
      this.cejas.push(ceja);
      const cach = malla(esfera(0.075, 20), new THREE.MeshStandardMaterial({ color: '#ff8f7a', roughness: 1, transparent: true, opacity: 0.6 }));
      pegar(cach, l * 0.58, -0.22, 0.49); cach.scale.set(1.15, 0.8, 0.2);
    }
    const nariz = malla(esfera(0.045, 18), crema); pegar(nariz, 0, -0.08, 0.505);

    this.labio = malla(esfera(0.1, 26), new THREE.MeshStandardMaterial({ color: '#6b2233', roughness: 0.6 }));
    pegar(this.labio, 0, -0.4, 0.484);
    this.lengua = malla(esfera(0.062, 18), mate('#f0705c'));
    pegar(this.lengua, 0, -0.45, 0.497);
    this.sonrisa = malla(new THREE.TorusGeometry(0.105, 0.013, 10, 30, Math.PI * 0.8), oscuro);
    pegar(this.sonrisa, 0, -0.28, 0.503); this.sonrisa.rotateZ(Math.PI * 1.1);

    // Gorro: segmentos encadenados que se quedan atrás al moverse
    const tela = mate('#34459c'), franja = mate('#fff1d6'), oro = mate('#ffd166', { emissive: '#ffb238', emissiveIntensity: 0.7 }), figura = extruir(formaEstrella(0.1), 0.012, 0.006);
    const borde = malla(new THREE.TorusGeometry(0.375, 0.075, 16, 48), franja, c, 0.03, 0.33, -0.02);
    borde.rotation.set(Math.PI / 2 - 0.12, 0.13, 0);
    let padre = grupo(c, 0.03, 0.35, -0.02);
    padre.rotation.set(-0.12, 0, -0.13); this.base = padre;
    const N = 7;
    for (let i = 0; i < N; i++) {
      const r0 = 0.37 * (1 - i / N) ** 0.8 + 0.035, r1 = 0.37 * (1 - (i + 1) / N) ** 0.8 + 0.035, alto = 0.125;
      malla(new THREE.CylinderGeometry(r1, r0, alto + 0.02, 34), tela, padre, 0, alto / 2, 0);
      malla(esfera(r1, 30), tela, padre, 0, alto, 0).scale.y = 0.35;
      // Estrellitas bordadas, repartidas alrededor
      for (let k = 0; k < (i < 4 ? 5 - i : 0); k++) {
        const a = (k / (5 - i)) * Math.PI * 2 + i * 0.75 + 0.2, r = (r0 + r1) / 2 + 0.004, e = malla(figura, oro, padre, Math.sin(a) * r, alto * 0.5, Math.cos(a) * r);
        e.rotation.set(0, a, 0); e.rotateX(-Math.atan((r0 - r1) / alto)); e.rotateZ(i + k); e.scale.setScalar(k % 2 ? 0.62 : 0.95); e.castShadow = false;
      }
      const s = grupo(padre, 0, alto, 0);
      this.gorro.push(s); padre = s;
    }
    // En la punta lleva una estrella que se aviva con la voz
    this.estrella = mate('#ffd97a', { emissive: '#ffb83e', emissiveIntensity: 1 });
    malla(extruir(formaEstrella(0.3), 0.05, 0.03), this.estrella, padre, 0, 0.13, 0);

    for (const l of [-1, 1]) {
      const m = grupo(this.raiz, l * 0.62, -0.3, 0.16);
      malla(esfera(0.115, 24), franja, m).scale.set(0.9, 1.05, 0.7);
      malla(esfera(0.05, 16), franja, m, -l * 0.09, 0.03, 0.02).scale.set(1, 1.25, 0.9);
      malla(new THREE.TorusGeometry(0.07, 0.03, 10, 24), tela, m, 0, -0.105, 0).rotation.x = Math.PI / 2;
      this.manos.push(m);
    }

    const z = new THREE.Shape([[0, 1], [1, 1], [1, 0.76], [0.42, 0.24], [1, 0.24], [1, 0], [0, 0], [0, 0.24], [0.58, 0.76], [0, 0.76]].map(([x, y]) => new THREE.Vector2(x - 0.5, y - 0.5)));
    for (let i = 0; i < 3; i++) {
      const m = malla(new THREE.ExtrudeGeometry(z, { depth: 0.2, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffe2a8', emissiveIntensity: 0.4, transparent: true }), this.raiz);
      m.castShadow = false;
      this.zetas.push(m);
    }
    this.raiz.traverse((o) => { o.receiveShadow = false; });
  }

  /** Algo le pegó: `lado` es -1 si fue a su izquierda en pantalla y 1 si fue a la derecha. */
  recibir(lado: number) { this.susto = 1; this.deLado = lado; }

  actualizar(dt: number, t: number) {
    this.susto = seguir(this.susto, 0, 4.5, dt);
    this.sueno = seguir(this.sueno, this.dormida ? 1 : 0, this.dormida ? 3 : 5, dt);
    this.abierta = seguir(this.abierta, limitar(this.boca), 26, dt);
    this.gesto = seguir(this.gesto, this.boca > 0.06 ? 1 : 0, 3, dt);
    const s = this.sueno, a = this.abierta;

    const ronca = Math.sin(t * 1.5) * 0.5 + 0.5;
    this.cuerpo.position.y = Math.sin(t * 1.35) * 0.035 + a * 0.02;
    this.cuerpo.rotation.set(0.16 * s + a * -0.05, Math.sin(t * 0.7) * 0.1 * (1 - s) + this.mirada.x * 0.28, 0.24 * s + Math.sin(t * 1.9) * 0.05 * this.gesto - this.deLado * this.susto * 0.2);
    const inf = 1 + ronca * 0.035 * s + a * 0.018;
    this.cuerpo.scale.set(inf, inf, inf);

    const ciclo = t % 4.3, guino = ciclo < 0.16 ? 1 - Math.abs(ciclo - 0.08) / 0.08 : 0;
    const cierre = Math.max(s, guino, this.susto > 0.35 ? 1 : 0);
    for (const g of this.globos) { g.visible = cierre < 0.75; g.scale.y = 1 - cierre * 0.85; }
    for (const p of this.cerrados) p.visible = cierre >= 0.75;
    this.crema.emissiveIntensity = seguir(this.crema.emissiveIntensity, this.brillo, 2, dt);
    this.estrella.emissiveIntensity = 0.9 + a * 1.6 + Math.sin(t * 2.2) * 0.15;
    const luz = 1 - s * 0.35 + a * 0.3;
    this.halo.position.y = this.cuerpo.position.y; this.halo.scale.setScalar(2.7 + a * 0.18 + Math.sin(t * 0.9) * 0.05);
    this.halo.material.opacity = seguir(this.halo.material.opacity, luz * 0.62, 6, dt);
    for (const o of this.ojos) o.position.set(this.mirada.x * 0.024, this.mirada.y * 0.026, 0);
    this.cejas.forEach((c) => { c.position.y = 0.215 + a * 0.02 - s * 0.03; });

    const roncando = s > 0.5 ? 0.24 + ronca * 0.2 : 0;
    const boca = Math.max(a, roncando);
    this.labio.scale.set(0.62 + boca * 0.3, Math.max(0.001, boca * 0.95), 0.32);
    this.labio.visible = this.lengua.visible = boca > 0.07;
    this.lengua.scale.set(0.8, boca * 0.45, 0.25);
    this.sonrisa.visible = boca <= 0.07;

    // Inercia del gorro según cómo se movió la luna
    const p = this.raiz.position;
    if (dt > 0) this.vel.lerp(V().copy(p).sub(this.previa).divideScalar(dt), 1 - Math.exp(-6 * dt));
    this.previa.copy(p);
    const arr = limitar(this.vel.x * 0.05, -0.3, 0.3);
    this.caidaA = seguir(this.caidaA, this.caida, 1.6, dt); this.base.rotation.z = -0.13 * this.caidaA;
    this.gorro.forEach((g, i) => {
      g.rotation.z = (-0.24 - i * 0.035) * this.caidaA + arr + Math.sin(t * 1.6 - i * 0.5) * 0.035;
      g.rotation.x = limitar(-this.vel.y * 0.03, -0.2, 0.2);
    });

    this.manos.forEach((m, i) => {
      const l = i ? 1 : -1, f = t * 2.6 + i * 1.7;
      m.position.set(l * (0.62 + 0.05 * this.gesto), -0.3 - 0.08 * s + (Math.sin(f) * 0.09 + 0.12) * this.gesto + Math.sin(t * 1.35 + i) * 0.02, 0.16 + 0.08 * this.gesto);
      m.rotation.set(-0.3 * this.gesto, 0, -l * (0.2 + 0.4 * this.gesto + Math.sin(f) * 0.18 * this.gesto));
    });
    this.zetas.forEach((z, i) => {
      const c = (t * 0.32 + i / 3) % 1;
      z.position.set(-0.42 - c * 0.45 + Math.sin(c * 7 + i) * 0.05, 0.42 + c * 0.75, 0.2);
      z.scale.setScalar(0.07 + c * 0.12);
      z.rotation.z = Math.sin(c * 5) * 0.25;
      (z.material as THREE.MeshStandardMaterial).opacity = Math.sin(c * Math.PI) * s;
      z.visible = s > 0.03;
    });
  }
}
