import { THREE, V, randomizer, cloud, matte, approach, clamp, addRimLight } from './base';

export interface Palette { above: string; middle: string; below: string; cloud: string; sun: string; strength: number; dir: [number, number, number]; sky: string; ground: string; ambient: number; stars: number; aurora: number; rim: string; hill: string }
/** Warm light of a place: position relative to the center of the scene, and intensity. */
export type Lamp = [x: number, y: number, z: number, strength: number]

/**
 * The whole story happens in a single night: the hour changes, but day never comes.
 * Each key is a part of the night; the names come from the first version.
 * `sun` is the light of the Moon (cream) and `sky`/`ground` the blue fill: that contrast makes the "night with light".
 */
export const PALETTES: Record<string, Palette> = {
  // Night has just fallen: a golden thread remains on the horizon
  dawn: { above: '#0e1740', middle: '#2c3b84', below: '#cf9c74', cloud: '#7f8fd0', sun: '#ffe2ae', strength: 2.9, dir: [6, 9, 8], sky: '#93a6f0', ground: '#c49a86', ambient: 1.35, stars: 0.9, aurora: 0, rim: '#ffdca0', hill: '#33427f' },
  // Clear, blue-green night, with the houses lit
  morning: { above: '#0c2350', middle: '#1f5f8c', below: '#7cc4c0', cloud: '#86aede', sun: '#fff0c8', strength: 2.8, dir: [6, 10, 8], sky: '#9cc4f5', ground: '#6f8fb0', ambient: 1.45, stars: 0.85, aurora: 0, rim: '#d8f0ff', hill: '#24587f' },
  // The hour of the street lamps
  afternoon: { above: '#121a4c', middle: '#39509c', below: '#f0b878', cloud: '#8c9ce0', sun: '#ffe0a2', strength: 3.1, dir: [6, 9, 7], sky: '#a2b2f5', ground: '#c99c80', ambient: 1.4, stars: 0.85, aurora: 0, rim: '#ffdc9c', hill: '#3a4a8c' },
  // Aurora
  dusk: { above: '#0b1c46', middle: '#23528a', below: '#5fb0a8', cloud: '#7c98d8', sun: '#ffe6b4', strength: 3.0, dir: [6, 8, 8], sky: '#98b4f2', ground: '#7a86b4', ambient: 1.45, stars: 0.95, aurora: 1, rim: '#ffe2ac', hill: '#24487c' },
  // Suspense: almost dark, so the spotlight rules
  mystery: { above: '#070b22', middle: '#141f4a', below: '#2c4470', cloud: '#36457c', sun: '#c9d6ff', strength: 0.95, dir: [4, 8, 8], sky: '#5d70b8', ground: '#2c3560', ambient: 0.95, stars: 0.8, aurora: 0, rim: '#a9bcff', hill: '#1a2550' },
  // Party gold
  gala: { above: '#0e1438', middle: '#2b3570', below: '#c98f4e', cloud: '#6f78b8', sun: '#ffe0a0', strength: 2.5, dir: [5, 9, 8], sky: '#8f9ce0', ground: '#a8835c', ambient: 1.4, stars: 1, aurora: 0, rim: '#ffd98a', hill: '#2e3870' },
  // Deep night, the one with the lanterns
  night: { above: '#0c1534', middle: '#26396d', below: '#6f78ac', cloud: '#5f70b4', sun: '#ffe9c0', strength: 2.1, dir: [4, 8, 10], sky: '#7f92d0', ground: '#5d5f8d', ambient: 1.7, stars: 1, aurora: 0.35, rim: '#bccbff', hill: '#2c3a68' },
};

export class Sky {
  root = new THREE.Group();
  sun = new THREE.DirectionalLight('#fff', 3);
  hemi = new THREE.HemisphereLight('#fff', '#fff', 1.3);
  fog = new THREE.Fog('#fff', 34, 105);
  private dome: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  private stars: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private clouds: THREE.InstancedMesh;
  private hills: THREE.Mesh[] = [];
  private sparkles: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  /** Always the same two, which change place: turning lights off or creating them forces the materials to recompile. */
  private lamps = [0, 1].map(() => new THREE.PointLight('#ffb45e', 0, 11, 1.7));
  private data: { x: number; y: number; z: number; s: number; f: number }[] = [];
  private act = { above: new THREE.Color(), middle: new THREE.Color(), below: new THREE.Color(), cloud: new THREE.Color(), sun: new THREE.Color(), sky: new THREE.Color(), ground: new THREE.Color(), rim: new THREE.Color(), hill: new THREE.Color(), strength: 0, ambient: 0, stars: 0, aurora: 0, dir: V() };
  private tmp = new THREE.Color();
  private m = new THREE.Matrix4();

  constructor(scene: THREE.Scene, centers: number[], shadow: number) {
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(160, 40, 28), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { a: { value: this.act.above }, m: { value: this.act.middle }, b: { value: this.act.below }, t: { value: 0 }, o: { value: 0 }, auroraUniform: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `varying vec3 d; uniform vec3 a,m,b; uniform float t,o,auroraUniform;
        float g(vec2 p){ return fract(sin(dot(p, vec2(12.98,78.23))) * 43758.5); }
        float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(g(i), g(i+vec2(1,0)), f.x), mix(g(i+vec2(0,1)), g(i+vec2(1,1)), f.x), f.y); }
        float fbm(vec2 p){ return ru(p)*0.55 + ru(p*2.1+7.0)*0.3 + ru(p*4.3+3.0)*0.15; }
        void main(){ vec3 n = normalize(d); float y = n.y, x = atan(n.x, -n.z);
          vec3 c = mix(b, m, smoothstep(-0.12, 0.13, y)); c = mix(c, a, smoothstep(0.08, 0.6, y)); c = mix(c, a*1.5, smoothstep(-0.08, -0.4, y));
          // Milky Way: a single slanted band, only visible where the sky is already dark
          float milkyWay = exp(-pow((y - 0.34 - x*0.42) * 4.6, 2.0)) * (0.3 + 1.1*fbm(vec2(x*5.0, y*9.0)));
          c += vec3(0.20,0.24,0.42) * milkyWay * o * smoothstep(0.05, 0.3, y) * 0.36;
          // Aurora: curtains that sway slowly
          if (auroraUniform > 0.01) {
            float base = 0.13 + 0.05*sin(x*3.0 + t*0.10) + 0.025*sin(x*7.0 - t*0.17);
            float h = y - base, curtain = 0.45 + 0.55*ru(vec2(x*26.0 + t*0.25, t*0.12));
            float v = smoothstep(-0.015, 0.03, h) * exp(-max(h,0.0)*7.5) * curtain * (0.45 + 0.75*fbm(vec2(x*3.0 - t*0.05, 2.0)));
            c += mix(vec3(0.10,0.72,0.52), vec3(0.36,0.34,0.90), smoothstep(0.02, 0.26, h)) * v * auroraUniform * 0.62;
          }
          // A shooting star every now and then
          float k = floor(t / 7.0), q = fract(t / 7.0) * 7.0;
          vec2 origin = vec2((g(vec2(k, 1.0)) - 0.5) * 0.9, 0.27 + g(vec2(k, 2.0)) * 0.12), dir = normalize(vec2(g(vec2(k, 3.0)) > 0.5 ? 1.0 : -1.0, -0.42));
          vec2 r = vec2(x, y) - origin - dir * q * 0.55; float back = -dot(r, dir), side = abs(dot(r, vec2(-dir.y, dir.x)));
          c += vec3(1.0,0.93,0.75) * step(0.0, back) * exp(-back*17.0) * smoothstep(0.0022, 0.0, side) * smoothstep(0.75, 0.35, q) * o * 1.6;
          gl_FragColor = vec4(c + (g(gl_FragCoord.xy) - 0.5) * 0.012, 1.0); }`,
    }));
    this.dome.renderOrder = -10;
    const rnd = randomizer(77), N = 1700, pos = new Float32Array(N * 3), size = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const v = V(rnd() * 2 - 1, rnd() ** 1.6 * 0.95 + 0.04, rnd() * 2 - 1).normalize().multiplyScalar(150);
      pos.set([v.x, v.y, v.z], i * 3); size[i] = 1.3 + rnd() ** 5 * 6.5;
    }
    const ge = new THREE.BufferGeometry();
    ge.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ge.setAttribute('size', new THREE.BufferAttribute(size, 1));
    this.stars = new THREE.Points(ge, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, o: { value: 0 }, px: { value: Math.min(2, devicePixelRatio) } },
      vertexShader: 'attribute float size; varying float v; uniform float t,px; void main(){ v = 0.65 + 0.35*sin(t*(0.6+fract(size*7.3)*1.6)+position.x); gl_PointSize = size*px*1.25; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying float v; uniform float o; void main(){ float r = length(gl_PointCoord-0.5); gl_FragColor = vec4(vec3(1.0,0.95,0.84), smoothstep(0.5,0.05,r)*v*o); }',
    }));
    this.stars.renderOrder = -9;

    // Little loose lights around each world. They are tiny and golden so they are not mistaken for the guests'
    const NB = 46, pb = new Float32Array(centers.length * NB * 3), fb = new Float32Array(centers.length * NB);
    centers.forEach((c, i) => { for (let k = 0; k < NB; k++) { const q = i * NB + k; pb.set([c + (rnd() - 0.5) * 30, -1.5 + rnd() * 7, -9 + rnd() * 13], q * 3); fb[q] = rnd() * 100; } });
    const gb = new THREE.BufferGeometry();
    gb.setAttribute('position', new THREE.BufferAttribute(pb, 3)); gb.setAttribute('f', new THREE.BufferAttribute(fb, 1));
    this.sparkles = new THREE.Points(gb, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { t: { value: 0 }, height: { value: 900 } },
      vertexShader: `attribute float f; varying float v; uniform float t, height;
        void main(){ vec3 p = position + vec3(sin(t*0.31+f)*0.9, sin(t*0.47+f*2.0)*0.5, cos(t*0.27+f*3.0)*0.7);
          v = pow(0.5+0.5*sin(t*(0.7+fract(f)*0.8)+f*5.0), 2.0); vec4 q = modelViewMatrix*vec4(p,1.0); gl_PointSize = height*0.17/-q.z; gl_Position = projectionMatrix*q; }`,
      fragmentShader: 'varying float v; void main(){ float r = length(gl_PointCoord-0.5)*2.0; float l = smoothstep(0.24,0.08,r)*1.5 + pow(max(0.0,1.0-r),2.5)*0.55; gl_FragColor = vec4(vec3(1.0,0.78,0.36)*l*v, 1.0); }',
    }));
    this.sparkles.frustumCulled = false;

    // Sea of clouds under all the worlds, leaving the center of each one clear
    for (let i = 0; i < Math.round((Math.max(...centers) + 120) / 1.2); i++) {
      const x = -60 + rnd() * (Math.max(...centers) + 120), z = 16 - rnd() * 68;
      const near = Math.min(...centers.map((c) => Math.abs(c - x)));
      if (near < 13 && z > -9 && z < 12 && rnd() < 0.55) continue;
      this.data.push({ x, z, y: -8.2 - rnd() * 3.4 + Math.max(0, -z - 40) * 0.03, s: 2.4 + rnd() * 4.4, f: rnd() * 6 });
    }
    this.clouds = new THREE.InstancedMesh(cloud(11, 8, 12), matte('#ffffff', { roughness: 1, rim: 0.5 }), this.data.length);
    this.clouds.frustumCulled = false;

    // Mountain range in the background
    const length = Math.max(...centers) + 340;
    for (let c = 0; c < 3; c++) {
      const g = new THREE.PlaneGeometry(length, 1, 700, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) * (0.85 + c * 0.1) + c * 57;
        const height = 7 + c * 5.5 + Math.sin(x * 0.047) * 3.4 + Math.sin(x * 0.113 + 2) * 2.2 + Math.abs(Math.sin(x * 0.081 + c)) * 3.6 + Math.sin(x * 0.41) * 0.35 + Math.sin(x * 0.93) * 0.14;
        p.setY(i, p.getY(i) > 0 ? height - 11 : -140);
      }
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        fog: false, uniforms: { c: { value: new THREE.Color() }, b: { value: this.act.below }, a: { value: this.act.above } },
        vertexShader: 'varying float y; void main(){ y = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: 'varying float y; uniform vec3 c,b,a; void main(){ vec3 k = mix(b, c, smoothstep(-15.0, 3.0, y)); gl_FragColor = vec4(mix(a*1.5, k, smoothstep(-34.0, -11.0, y)), 1.0); }',
      }));
      m.position.set(Math.max(...centers) / 2, 0, -58 - c * 13); m.frustumCulled = false;
      this.hills.push(m);
    }

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(shadow, shadow);
    Object.assign(this.sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 70 });
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.07; this.sun.shadow.radius = 5;
    scene.fog = this.fog;
    scene.add(this.root, this.clouds, ...this.hills, this.sparkles, ...this.lamps, this.sun, this.sun.target, this.hemi);
    this.root.add(this.dome, this.stars);
  }

  /** `side` (-1..1) is where the Moon is on screen: the light comes from her. */
  update(dt: number, t: number, p: Palette, camera: THREE.Vector3, center: number, side: number, lamps: Lamp[], x0: number, height: number) {
    const k = 1.5, a = this.act;
    for (const c of ['above', 'middle', 'below', 'cloud', 'sun', 'sky', 'ground', 'rim', 'hill'] as const) a[c].lerp(this.tmp.set(p[c]), 1 - Math.exp(-k * dt));
    a.strength = approach(a.strength, p.strength, k, dt); a.ambient = approach(a.ambient, p.ambient, k, dt); a.stars = approach(a.stars, p.stars, k, dt); a.aurora = approach(a.aurora, p.aurora, k, dt);
    a.dir.lerp(V(p.dir[0] * clamp(side * 1.4, -0.75, 0.75), p.dir[1], p.dir[2]), 1 - Math.exp(-k * dt));

    const du = this.dome.material.uniforms; du.t.value = t; du.o.value = a.stars; du.auroraUniform.value = a.aurora;
    const bu = this.sparkles.material.uniforms; bu.t.value = t; bu.height.value = height;
    this.lamps.forEach((l, i) => {
      const f = lamps[i];
      // It turns off, moves and turns on again, so it does not cross the scene
      const reached = f && Math.abs(l.position.x - x0 - f[0]) < 12;
      if (f && reached) l.position.set(x0 + f[0], f[1], f[2]);
      l.intensity = approach(l.intensity, reached ? f[3] * (0.94 + 0.06 * Math.sin(t * 5 + i * 2)) : 0, 4, dt);
      if (f && !reached && l.intensity < 0.5) l.position.set(x0 + f[0], f[1], f[2]);
    });
    this.root.position.copy(camera);
    this.stars.material.uniforms.t.value = t; this.stars.material.uniforms.o.value = a.stars;
    this.stars.rotation.y = t * 0.002;
    this.sun.color.copy(a.sun); this.sun.intensity = a.strength;
    this.sun.target.position.set(center, 0, 0);
    this.sun.position.copy(this.sun.target.position).addScaledVector(a.dir, 2.4);
    this.hemi.color.copy(a.sky); this.hemi.groundColor.copy(a.ground); this.hemi.intensity = a.ambient;
    this.fog.color.copy(a.below).lerp(a.middle, 0.72);
    (this.clouds.material as THREE.MeshStandardMaterial).color.copy(a.cloud);
    this.hills.forEach((c, i) => (c.material as THREE.ShaderMaterial).uniforms.c.value.copy(a.hill).lerp(a.middle, 0.12 + i * 0.3));
    addRimLight(a.rim);
    this.data.forEach((n, i) => {
      this.m.makeScale(n.s * 1.55, n.s * 0.85, n.s * 1.1);
      this.m.setPosition(n.x + Math.sin(t * 0.05 + n.f) * 1.4, n.y + Math.sin(t * 0.3 + n.f) * 0.25, n.z);
      this.clouds.setMatrixAt(i, this.m);
    });
    this.clouds.instanceMatrix.needsUpdate = true;
  }
}
