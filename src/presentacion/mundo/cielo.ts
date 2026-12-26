import { THREE, V, azar, nube, mate, seguir, limitar, ponerLuzBorde } from './base';

export interface Paleta { arriba: string; medio: string; abajo: string; nube: string; sol: string; fuerza: number; dir: [number, number, number]; cielo: string; suelo: string; amb: number; estrellas: number; aurora: number; borde: string; cerro: string }
/** Luz cálida de un lugar: posición respecto al centro de la escena e intensidad. */
export type Farol = [x: number, y: number, z: number, fuerza: number]

/**
 * Toda la historia pasa en una sola noche: cambia la hora, nunca se hace de día.
 * Cada clave es una parte de la noche; los nombres vienen de la primera versión.
 * `sol` es la luz de la Luna (crema) y `cielo`/`suelo` el relleno azul: de ese contraste sale la "noche con luz".
 */
export const PALETAS: Record<string, Paleta> = {
  // Recién anochece: queda un hilo dorado en el horizonte
  madrugada: { arriba: '#0e1740', medio: '#2c3b84', abajo: '#cf9c74', nube: '#7f8fd0', sol: '#ffe2ae', fuerza: 2.9, dir: [6, 9, 8], cielo: '#93a6f0', suelo: '#c49a86', amb: 1.35, estrellas: 0.9, aurora: 0, borde: '#ffdca0', cerro: '#33427f' },
  // Noche clara, azul verdosa, con las casas encendidas
  manana: { arriba: '#0c2350', medio: '#1f5f8c', abajo: '#7cc4c0', nube: '#86aede', sol: '#fff0c8', fuerza: 2.8, dir: [6, 10, 8], cielo: '#9cc4f5', suelo: '#6f8fb0', amb: 1.45, estrellas: 0.85, aurora: 0, borde: '#d8f0ff', cerro: '#24587f' },
  // La hora de los faroles
  tarde: { arriba: '#121a4c', medio: '#39509c', abajo: '#f0b878', nube: '#8c9ce0', sol: '#ffe0a2', fuerza: 3.1, dir: [6, 9, 7], cielo: '#a2b2f5', suelo: '#c99c80', amb: 1.4, estrellas: 0.85, aurora: 0, borde: '#ffdc9c', cerro: '#3a4a8c' },
  // Aurora
  ocaso: { arriba: '#0b1c46', medio: '#23528a', abajo: '#5fb0a8', nube: '#7c98d8', sol: '#ffe6b4', fuerza: 3.0, dir: [6, 8, 8], cielo: '#98b4f2', suelo: '#7a86b4', amb: 1.45, estrellas: 0.95, aurora: 1, borde: '#ffe2ac', cerro: '#24487c' },
  // Suspenso: casi a oscuras, para que mande el reflector
  misterio: { arriba: '#070b22', medio: '#141f4a', abajo: '#2c4470', nube: '#36457c', sol: '#c9d6ff', fuerza: 0.95, dir: [4, 8, 8], cielo: '#5d70b8', suelo: '#2c3560', amb: 0.95, estrellas: 0.8, aurora: 0, borde: '#a9bcff', cerro: '#1a2550' },
  // Dorado de fiesta
  gala: { arriba: '#0e1438', medio: '#2b3570', abajo: '#c98f4e', nube: '#6f78b8', sol: '#ffe0a0', fuerza: 2.5, dir: [5, 9, 8], cielo: '#8f9ce0', suelo: '#a8835c', amb: 1.4, estrellas: 1, aurora: 0, borde: '#ffd98a', cerro: '#2e3870' },
  // Noche cerrada, la de las linternas
  noche: { arriba: '#0c1534', medio: '#26396d', abajo: '#6f78ac', nube: '#5f70b4', sol: '#ffe9c0', fuerza: 2.1, dir: [4, 8, 10], cielo: '#7f92d0', suelo: '#5d5f8d', amb: 1.7, estrellas: 1, aurora: 0.35, borde: '#bccbff', cerro: '#2c3a68' },
};

export class Cielo {
  raiz = new THREE.Group();
  sol = new THREE.DirectionalLight('#fff', 3);
  hemi = new THREE.HemisphereLight('#fff', '#fff', 1.3);
  niebla = new THREE.Fog('#fff', 34, 105);
  private domo: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private estrellas: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private nubes: THREE.InstancedMesh;
  private cerros: THREE.Mesh[] = [];
  private bichitos: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** Siempre los mismos dos, que cambian de sitio: apagar o crear luces obliga a recompilar los materiales. */
  private faroles = [0, 1].map(() => new THREE.PointLight('#ffb45e', 0, 11, 1.7));
  private datos: { x: number; y: number; z: number; s: number; f: number }[] = [];
  private act = { arriba: new THREE.Color(), medio: new THREE.Color(), abajo: new THREE.Color(), nube: new THREE.Color(), sol: new THREE.Color(), cielo: new THREE.Color(), suelo: new THREE.Color(), borde: new THREE.Color(), cerro: new THREE.Color(), fuerza: 0, amb: 0, estrellas: 0, aurora: 0, dir: V() };
  private tmp = new THREE.Color();
  private m = new THREE.Matrix4();

  constructor(escena: THREE.Scene, centros: number[], sombra: number) {
    this.domo = new THREE.Mesh(new THREE.SphereGeometry(160, 40, 28), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { a: { value: this.act.arriba }, m: { value: this.act.medio }, b: { value: this.act.abajo }, t: { value: 0 }, o: { value: 0 }, au: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 d; uniform vec3 a,m,b; uniform float t,o,au;
        float g(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23))) * 43758.5); }
        float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(g(i), g(i+vec2(1,0)), f.x), mix(g(i+vec2(0,1)), g(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ return ru(p)*0.55 + ru(p*2.1+7.0)*0.3 + ru(p*4.3+3.0)*0.15; }
        void main(){ vec3 n = normalize(d); float y = n.y, x = atan(n.x, -n.z);
          vec3 c = mix(b, m, smoothstep(-0.12, 0.13, y)); c = mix(c, a, smoothstep(0.08, 0.6, y)); c = mix(c, a*1.5, smoothstep(-0.08, -0.4, y));
          // Vía láctea: una franja inclinada, visible solo donde el cielo ya es oscuro
          float via = exp(-pow((y - 0.34 - x*0.42) * 4.6, 2.0)) * (0.3 + 1.1*fbm(vec2(x*5.0, y*9.0)));
          c += vec3(0.20,0.24,0.42) * via * o * smoothstep(0.05, 0.3, y) * 0.36;
          // Aurora: cortinas que ondulan despacio
          if (au > 0.01) {
            float base = 0.13 + 0.05*sin(x*3.0 + t*0.10) + 0.025*sin(x*7.0 - t*0.17);
            float h = y - base, cort = 0.45 + 0.55*ru(vec2(x*26.0 + t*0.25, t*0.12));
            float v = smoothstep(-0.015, 0.03, h) * exp(-max(h,0.0)*7.5) * cort * (0.45 + 0.75*fbm(vec2(x*3.0 - t*0.05, 2.0)));
            c += mix(vec3(0.10,0.72,0.52), vec3(0.36,0.34,0.90), smoothstep(0.02, 0.26, h)) * v * au * 0.62;
          }
          // Una estrella fugaz cada tanto
          float k = floor(t / 7.0), q = fract(t / 7.0) * 7.0;
          vec2 ini = vec2((g(vec2(k, 1.0)) - 0.5) * 0.9, 0.27 + g(vec2(k, 2.0)) * 0.12), dir = normalize(vec2(g(vec2(k, 3.0)) > 0.5 ? 1.0 : -1.0, -0.42));
          vec2 r = vec2(x, y) - ini - dir * q * 0.55; float atras = -dot(r, dir), lado = abs(dot(r, vec2(-dir.y, dir.x)));
          c += vec3(1.0,0.93,0.75) * step(0.0, atras) * exp(-atras*17.0) * smoothstep(0.0022, 0.0, lado) * smoothstep(0.75, 0.35, q) * o * 1.6;
          gl_FragColor = vec4(c + (g(gl_FragCoord.xy) - 0.5) * 0.012, 1.0); }`,
    }));
    this.domo.renderOrder = -10;
    const rnd = azar(77), N = 1700, pos = new Float32Array(N * 3), tam = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const v = V(rnd() * 2 - 1, rnd() ** 1.6 * 0.95 + 0.04, rnd() * 2 - 1).normalize().multiplyScalar(150);
      pos.set([v.x, v.y, v.z], i * 3); tam[i] = 1.3 + rnd() ** 5 * 6.5;
    }
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('tam', new THREE.BufferAttribute(tam, 1));
    this.estrellas = new THREE.Points(ge, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, o: { value: 0 }, px: { value: Math.min(2, devicePixelRatio) } },
      vertexShader: 'attribute float tam; varying float v; uniform float t,px; void main(){ v = 0.65 + 0.35*sin(t*(0.6+fract(tam*7.3)*1.6)+position.x); gl_PointSize = tam*px*1.25; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying float v; uniform float o; void main(){ float r = length(gl_PointCoord-0.5); gl_FragColor = vec4(vec3(1.0,0.95,0.84), smoothstep(0.5,0.05,r)*v*o); }',
    }));
    this.estrellas.renderOrder = -9;

    // Lucecitas sueltas alrededor de cada mundo. Son diminutas y doradas para no confundirse con las de los invitados
    const NB = 46, pb = new Float32Array(centros.length * NB * 3), fb = new Float32Array(centros.length * NB);
    centros.forEach((c, i) => { for (let k = 0; k < NB; k++) { const q = i * NB + k; pb.set([c + (rnd() - 0.5) * 30, -1.5 + rnd() * 7, -9 + rnd() * 13], q * 3); fb[q] = rnd() * 100; } });
    const gb = new THREE.BufferGeometry();
    gb.setAttribute('position', new THREE.BufferAttribute(pb, 3)); gb.setAttribute('f', new THREE.BufferAttribute(fb, 1));
    this.bichitos = new THREE.Points(gb, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, alto: { value: 900 } },
      vertexShader: `attribute float f; varying float v; uniform float t, alto;
        void main(){ vec3 p = position + vec3(sin(t*0.31+f)*0.9, sin(t*0.47+f*2.0)*0.5, cos(t*0.27+f*3.0)*0.7);
          v = pow(0.5+0.5*sin(t*(0.7+fract(f)*0.8)+f*5.0), 2.0); vec4 q = modelViewMatrix*vec4(p,1.0); gl_PointSize = alto*0.17/-q.z; gl_Position = projectionMatrix*q; }`,
      fragmentShader: 'varying float v; void main(){ float r = length(gl_PointCoord-0.5)*2.0; float l = smoothstep(0.24,0.08,r)*1.5 + pow(max(0.0,1.0-r),2.5)*0.55; gl_FragColor = vec4(vec3(1.0,0.78,0.36)*l*v, 1.0); }',
    }));
    this.bichitos.frustumCulled = false;

    // Mar de nubes bajo todos los mundos, dejando libre el centro de cada uno
    for (let i = 0; i < Math.round((Math.max(...centros) + 120) / 1.2); i++) {
      const x = -60 + rnd() * (Math.max(...centros) + 120), z = 16 - rnd() * 68;
      const cerca = Math.min(...centros.map((c) => Math.abs(c - x)));
      if (cerca < 13 && z > -9 && z < 12 && rnd() < 0.55) continue;
      this.datos.push({ x, z, y: -8.2 - rnd() * 3.4 + Math.max(0, -z - 40) * 0.03, s: 2.4 + rnd() * 4.4, f: rnd() * 6 });
    }
    this.nubes = new THREE.InstancedMesh(nube(11, 8, 12), mate('#ffffff', { roughness: 1, borde: 0.5 }), this.datos.length);
    this.nubes.frustumCulled = false;

    // Serranía al fondo
    const largo = Math.max(...centros) + 340;
    for (let c = 0; c < 3; c++) {
      const g = new THREE.PlaneGeometry(largo, 1, 700, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) * (0.85 + c * 0.1) + c * 57;
        const alto = 7 + c * 5.5 + Math.sin(x * 0.047) * 3.4 + Math.sin(x * 0.113 + 2) * 2.2 + Math.abs(Math.sin(x * 0.081 + c)) * 3.6 + Math.sin(x * 0.41) * 0.35 + Math.sin(x * 0.93) * 0.14;
        p.setY(i, p.getY(i) > 0 ? alto - 11 : -140);
      }
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        fog: false, uniforms: { c: { value: new THREE.Color() }, b: { value: this.act.abajo }, a: { value: this.act.arriba } },
        vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: 'varying float y; uniform vec3 c,b,a; void main(){ vec3 k = mix(b, c, smoothstep(-15.0, 3.0, y)); gl_FragColor = vec4(mix(a*1.5, k, smoothstep(-34.0, -11.0, y)), 1.0); }',
      }));
      m.position.set(Math.max(...centros) / 2, 0, -58 - c * 13); m.frustumCulled = false;
      this.cerros.push(m);
    }

    this.sol.castShadow = true;
    this.sol.shadow.mapSize.set(sombra, sombra);
    Object.assign(this.sol.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 });
    this.sol.shadow.bias = -0.0004; this.sol.shadow.normalBias = 0.07; this.sol.shadow.radius = 5;
    escena.fog = this.niebla;
    escena.add(this.raiz, this.nubes, ...this.cerros, this.bichitos, ...this.faroles, this.sol, this.sol.target, this.hemi);
    this.raiz.add(this.domo, this.estrellas);
  }

  /** `lado` (-1..1) es dónde está la Luna en la pantalla: la luz viene de ella. */
  actualizar(dt: number, t: number, p: Paleta, camara: THREE.Vector3, centro: number, lado: number, faroles: Farol[], x0: number, alto: number) {
    const k = 1.5, a = this.act;
    for (const c of ['arriba', 'medio', 'abajo', 'nube', 'sol', 'cielo', 'suelo', 'borde', 'cerro'] as const) a[c].lerp(this.tmp.set(p[c]), 1 - Math.exp(-k * dt));
    a.fuerza = seguir(a.fuerza, p.fuerza, k, dt); a.amb = seguir(a.amb, p.amb, k, dt); a.estrellas = seguir(a.estrellas, p.estrellas, k, dt); a.aurora = seguir(a.aurora, p.aurora, k, dt);
    a.dir.lerp(V(p.dir[0] * limitar(lado * 1.4, -0.75, 0.75), p.dir[1], p.dir[2]), 1 - Math.exp(-k * dt));

    const du = this.domo.material.uniforms; du.t.value = t; du.o.value = a.estrellas; du.au.value = a.aurora;
    const bu = this.bichitos.material.uniforms; bu.t.value = t; bu.alto.value = alto;
    this.faroles.forEach((l, i) => {
      const f = faroles[i];
      // Se apaga, se muda y se vuelve a encender, para que no cruce la escena
      const llego = f && Math.abs(l.position.x - x0 - f[0]) < 12;
      if (f && llego) l.position.set(x0 + f[0], f[1], f[2]);
      l.intensity = seguir(l.intensity, llego ? f[3] * (0.94 + 0.06 * Math.sin(t * 5 + i * 2)) : 0, 4, dt);
      if (f && !llego && l.intensity < 0.5) l.position.set(x0 + f[0], f[1], f[2]);
    });
    this.raiz.position.copy(camara);
    this.estrellas.material.uniforms.t.value = t; this.estrellas.material.uniforms.o.value = a.estrellas;
    this.estrellas.rotation.y = t * 0.002;
    this.sol.color.copy(a.sol); this.sol.intensity = a.fuerza;
    this.sol.target.position.set(centro, 0, 0);
    this.sol.position.copy(this.sol.target.position).addScaledVector(a.dir, 2.4);
    this.hemi.color.copy(a.cielo); this.hemi.groundColor.copy(a.suelo); this.hemi.intensity = a.amb;
    this.niebla.color.copy(a.abajo).lerp(a.medio, 0.72);
    (this.nubes.material as THREE.MeshStandardMaterial).color.copy(a.nube);
    this.cerros.forEach((c, i) => (c.material as THREE.ShaderMaterial).uniforms.c.value.copy(a.cerro).lerp(a.medio, 0.12 + i * 0.3));
    ponerLuzBorde(a.borde);
    this.datos.forEach((n, i) => {
      this.m.makeScale(n.s * 1.55, n.s * 0.85, n.s * 1.1);
      this.m.setPosition(n.x + Math.sin(t * 0.05 + n.f) * 1.4, n.y + Math.sin(t * 0.3 + n.f) * 0.25, n.z);
      this.nubes.setMatrixAt(i, this.m);
    });
    this.nubes.instanceMatrix.needsUpdate = true;
  }
}
