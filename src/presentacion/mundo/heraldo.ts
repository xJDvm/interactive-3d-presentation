import { THREE, malla, grupo, mate, esfera, extruir, limitar, mezclar, rebote, seguir, suave, tramo } from './base';

/** Estrella de puntas redondas, para que parezca un muñeco y no un adorno. */
function silueta(r: number) {
  const p: THREE.Vector2[] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 + Math.PI / 2, q = (i % 2 ? 0.6 : 1) * r; p.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q)); }
  const f = new THREE.Shape(), medio = (a: THREE.Vector2, b: THREE.Vector2, k: number) => a.clone().lerp(b, k), i0 = medio(p[9], p[0], 0.62); f.moveTo(i0.x, i0.y);
  for (let i = 0; i < 10; i++) { const b = p[(i + 1) % 10], s = medio(p[i], b, 0.38), e = medio(p[i], b, 0.62); f.quadraticCurveTo(p[i].x, p[i].y, s.x, s.y); f.lineTo(e.x, e.y); }
  return f;
}

/** Segundos de la irrupción: primero se oye la voz a oscuras, luego cruza, cae en el centro y al final se aparta. */
export const IRRUPCION = { voz: 0.95, cruza: 1.1, cae: 1.7, aparta: 1.1 };

/** El telón de la irrupción: tapa el cuento, se ilumina con la voz y estalla en rayos cuando él cae. */
const TELON = {
  vertexShader: 'varying vec2 u; void main() { u = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 u; uniform float ver, voz, rayos, golpe, t, aspecto;
    void main() {
      vec2 p = u * vec2(aspecto, 1.); float r = length(p), a = atan(p.y, p.x);
      vec3 oro = vec3(1., .62, .2), c = mix(vec3(.17, .025, .07), vec3(.008, .008, .035), smoothstep(0., .8, r));
      c += oro * voz * .55 * exp(-r * r * 9.);
      float haz = smoothstep(-.1, .5, sin(a * 11. + t * .5)) * .6 + smoothstep(.2, .7, sin(a * 23. - t * .8)) * .4;
      c += oro * rayos * haz * .2 * smoothstep(1.05, .12, r);
      float g = 1. - golpe; c += oro * step(.001, golpe) * (1.5 * g * exp(-pow((r - golpe * 1.5) * 13., 2.)) + 1.1 * g * g * g * g);
      gl_FragColor = vec4(c, ver);
    }`,
};

/** El Heraldo Real: una estrella fugaz que cruza la pantalla, interrumpe el cuento y pone las pruebas. Va delante de la cámara. */
export class Heraldo {
  raiz = new THREE.Group();
  boca = 0;
  visible = false;
  /** Se enoja cuando la sala fracasa. */
  furia = 0;
  /** Va detrás de él y delante del mundo; también cuelga de la cámara. */
  telon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...TELON, transparent: true, depthWrite: false, uniforms: { ver: { value: 0 }, voz: { value: 0 }, rayos: { value: 0 }, golpe: { value: 0 }, t: { value: 0 }, aspecto: { value: 1.78 } } }));
  alCruzar?: () => void;
  alCaer?: () => void;
  private reloj = -1;
  private hasta = 0;
  private cara = grupo(this.raiz);
  private labios: THREE.Mesh;
  private cejas: THREE.Mesh[] = [];
  private ojos: THREE.Mesh[] = [];
  private cola: { m: THREE.Mesh; f: number }[] = [];
  private polvo: { s: THREE.Sprite; q: number; v: number; y: number }[] = [];
  private q = 0;
  private sale = 0;
  private habla = 0;
  private enojo = 0;
  private cuerpo = mate('#ffc94a', { emissive: '#ff9d2e', emissiveIntensity: 0.32, roughness: 0.55 });

  constructor() {
    const oro = mate('#f2b23c', { metalness: 0.35, roughness: 0.35, emissive: '#d9861e', emissiveIntensity: 0.3 }), oscuro = mate('#4a2436'), blanco = new THREE.MeshBasicMaterial({ color: '#ffffff' }), c = this.cara;
    // La cola: tres llamaradas y polvo que se queda atrás
    for (const [i, col, r, l] of [[0, '#ff7d62', 0.5, 2.9], [1, '#ffb45c', 0.38, 2.4], [2, '#fff1c4', 0.22, 1.9]] as const) {
      const g = new THREE.ConeGeometry(r, l, 24, 1, true); g.translate(0, l / 2, 0); g.rotateZ(-0.95);
      const m = malla(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), this.raiz, 0.12, 0.12, -0.3 + i * 0.04); this.cola.push({ m, f: i * 2 });
    }
    malla(extruir(silueta(0.95), 0.24, 0.1), this.cuerpo, c);
    for (const l of [-1, 1]) {
      const o = malla(esfera(0.15, 22), blanco, c, l * 0.2, 0.13, 0.22); o.scale.set(0.82, 1.1, 0.4); const p = malla(esfera(0.075, 16), oscuro, o, -0.02 * l, -0.01, 0.13); p.scale.z = 0.5; malla(esfera(0.022, 10), blanco, p, 0.025, 0.03, 0.07); this.ojos.push(o);
      const ceja = malla(new THREE.CapsuleGeometry(0.034, 0.19, 5, 10), oscuro, c, l * 0.21, 0.36, 0.26); ceja.rotation.z = Math.PI / 2; ceja.userData.l = l; this.cejas.push(ceja);
      // Bigote de puntas hacia arriba
      const curva = new THREE.CatmullRomCurve3([[0.02, -0.09], [0.14, -0.14], [0.27, -0.1], [0.36, 0.01], [0.32, 0.08]].map(([x, y]) => new THREE.Vector3(l * x, y, 0.27)));
      malla(new THREE.TubeGeometry(curva, 24, 0.038, 10), oscuro, c); malla(esfera(0.05, 12), oscuro, c, l * 0.32, 0.08, 0.27);
      malla(esfera(0.085, 14), mate('#ff8a5c'), c, l * 0.4, -0.04, 0.2).scale.set(1, 0.7, 0.3);
    }
    this.labios = malla(esfera(0.11, 18), mate('#8e2f45'), c, 0, -0.25, 0.22); this.labios.scale.set(1, 0.3, 0.35);
    // Corona sobre la punta de arriba
    const k = grupo(c, 0.02, 0.74, 0.02); k.rotation.z = -0.12;
    malla(new THREE.CylinderGeometry(0.3, 0.26, 0.2, 26, 1, true), mate('#f2b23c', { side: THREE.DoubleSide, metalness: 0.35, roughness: 0.35, emissive: '#d9861e', emissiveIntensity: 0.3 }), k); malla(new THREE.CylinderGeometry(0.27, 0.25, 0.16, 24), mate('#8e2f45'), k);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.2, x = Math.sin(a) * 0.29, z = Math.cos(a) * 0.29; malla(new THREE.ConeGeometry(0.085, 0.24, 10), oro, k, x, 0.2, z); malla(esfera(0.045, 10), mate(i % 2 ? '#5cc8d7' : '#e4574c'), k, x, 0.34, z); }
    const luz = new THREE.CanvasTexture((() => { const v = document.createElement('canvas'); v.width = v.height = 64; const x = v.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,214,120,.7)'); g.addColorStop(1, 'rgba(255,160,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return v; })());
    for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: luz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.raiz.add(s); this.polvo.push({ s, q: Math.random(), v: 0.5 + Math.random() * 0.6, y: (Math.random() - 0.5) * 0.7 }); }
    this.raiz.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  }

  /** Interrumpe el cuento: ocupa el centro hasta el segundo `hasta` y luego se va a su esquina. */
  irrumpir(hasta: number) { this.reloj = 0; this.hasta = hasta; this.q = this.sale = 0; }
  /** Tiene la pantalla para él solo. */
  get irrumpe() { return this.reloj >= 0 && this.reloj < this.hasta; }

  /** `ancho` y `alto`: la mitad de lo que se ve a esa distancia. Entra cruzando la pantalla y se queda en la esquina. */
  actualizar(dt: number, t: number, ancho: number, alto: number) {
    const antes = this.reloj, k = IRRUPCION; if (!this.visible) this.reloj = -1; else if (this.reloj >= 0) this.reloj += dt;
    const r = this.reloj, u0 = (this.telon.material as THREE.ShaderMaterial).uniforms, pasa = (s: number) => antes >= 0 && antes < s && r >= s;
    u0.ver.value = r < 0 ? Math.max(0, u0.ver.value - dt * 2.5) : tramo(r, 0, 0.2) * (1 - suave(tramo(r, this.hasta, k.aparta))); this.telon.visible = u0.ver.value > 0.002;
    u0.voz.value = seguir(u0.voz.value, this.boca, 18, dt); u0.rayos.value = r < 0 ? 0 : tramo(r, k.cae, 0.3); u0.golpe.value = r < 0 ? 0 : tramo(r, k.cae, 1.1); u0.t.value = t; u0.aspecto.value = ancho / alto;
    this.telon.position.z = -11; this.telon.scale.set(ancho * 2.8, alto * 2.8, 1);
    if (pasa(k.cruza)) this.alCruzar?.(); if (pasa(k.cae)) this.alCaer?.();
    if (r >= 0) this.q = tramo(r, k.cruza, k.cae - k.cruza);
    else if (this.visible) { this.q = Math.min(1, this.q + dt / 1.5); this.sale = 0; } else if (this.q > 0) { this.sale += dt / 0.9; if (this.sale >= 1) { this.q = 0; this.sale = 0; } }
    this.raiz.visible = this.q > 0; if (!this.raiz.visible) return;
    // `c`: 1 en el centro de la irrupción, 0 en su esquina de siempre
    const c = r < 0 ? 0 : 1 - suave(tramo(r, this.hasta, k.aparta)), tiembla = r < 0 ? 0 : (1 - tramo(r, k.cae, 0.5)) * tramo(r, k.cae, 0.01);
    const e = r >= 0 ? this.q * this.q : suave(this.q), u = this.sale * this.sale, x = mezclar(-ancho * 0.72, 0, c) + Math.sin(t * 95) * 0.09 * tiembla, y = mezclar(-alto * 0.52, alto * 0.02, c) + Math.cos(t * 83) * 0.09 * tiembla;
    this.raiz.position.set(ancho * 1.5 * (1 - e) + x * e - u * ancho, alto * 1.6 * (1 - e) + y * e + Math.sin(e * Math.PI) * alto * 0.25 - u * alto + Math.sin(t * 1.7) * 0.06 * e, -8);
    this.raiz.scale.setScalar(r >= 0 ? mezclar(1, mezclar(0.5, 1.45, e) + 0.35 * tiembla, c) : 1 + 0.12 * (rebote(limitar(this.q * 1.6 - 0.6)) - 1));
    if (r >= this.hasta + k.aparta) this.reloj = -1;
    this.habla = seguir(this.habla, this.boca, 20, dt); this.enojo = seguir(this.enojo, this.furia, 5, dt);
    this.cara.rotation.set(Math.sin(t * 1.3) * 0.06, 0.22 + Math.sin(t * 0.9) * 0.16, Math.sin(t * 1.5) * 0.05 + this.habla * 0.05 + Math.sin(t * 40) * 0.02 * this.enojo); this.cara.scale.set(1 - this.habla * 0.03, 1 + this.habla * 0.06, 1);
    this.labios.scale.set(1 - this.habla * 0.15, 0.22 + this.habla * 1.05, 0.35); this.labios.position.y = -0.25 - this.habla * 0.05;
    this.cejas.forEach((c) => { const l = c.userData.l as number; c.rotation.z = Math.PI / 2 + l * (0.16 + Math.sin(t * 1.1) * 0.06 + this.enojo * 0.42 - this.habla * 0.2); c.position.y = 0.36 + this.habla * 0.05 - this.enojo * 0.05; });
    const p = t % 4.1 < 0.13 ? 0.12 : 1; for (const o of this.ojos) o.scale.y = 1.1 * p;
    this.cuerpo.color.set('#ffc94a').lerp(new THREE.Color('#ff6a4a'), this.enojo * 0.8);
    const vuela = 1 + (1 - e) * 1.1 + this.sale; for (const c of this.cola) c.m.scale.set(0.9 + Math.sin(t * 13 + c.f) * 0.06, vuela * (0.8 + Math.sin(t * 9 + c.f) * 0.09), 1).multiplyScalar(0.92);
    for (const o of this.polvo) { o.q = (o.q + dt * o.v) % 1; const d = o.q * 3.2 * vuela; o.s.position.set(d * 0.81 - o.y * 0.55, d * 0.58 + o.y * 0.8, -0.4); o.s.scale.setScalar(0.34 * (1 - o.q)); o.s.material.opacity = 1 - o.q; }
  }
}
