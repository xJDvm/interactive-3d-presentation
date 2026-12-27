import { THREE, mesh, group, matte, sphere, extrude, clamp, lerp, bounce, approach, smooth, segment } from './base';

/** Star with rounded points, so it looks like a character and not an ornament. */
function silhouette(r: number) {
  const p: THREE.Vector2[] = []; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832 + Math.PI / 2, q = (i % 2 ? 0.6 : 1) * r; p.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q)); }
  const f = new THREE.Shape(), middle = (a: THREE.Vector2, b: THREE.Vector2, k: number) => a.clone().lerp(b, k), i0 = middle(p[9], p[0], 0.62); f.moveTo(i0.x, i0.y);
  for (let i = 0; i < 10; i++) { const b = p[(i + 1) % 10], s = middle(p[i], b, 0.38), e = middle(p[i], b, 0.62); f.quadraticCurveTo(p[i].x, p[i].y, s.x, s.y); f.lineTo(e.x, e.y); }
  return f;
}

/** Seconds of the interruption: first the voice is heard in the dark, then he crosses, lands in the center and finally steps aside. */
export const INTERRUPTION = { voice: 0.95, crossTime: 1.1, landTime: 1.7, asideTime: 1.1 };

/** The curtain of the interruption: it covers the tale, lights up with the voice and bursts into rays when he lands. */
const CURTAIN = {
  vertexShader: 'varying vec2 u; void main() { u = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec2 u; uniform float display, voice, rays, sting, t, aspect;
    void main() {
      vec2 p = u * vec2(aspect, 1.); float r = length(p), a = atan(p.y, p.x);
      vec3 gold = vec3(1., .62, .2), c = mix(vec3(.17, .025, .07), vec3(.008, .008, .035), smoothstep(0., .8, r));
      c += gold * voice * .55 * exp(-r * r * 9.);
      float haz = smoothstep(-.1, .5, sin(a * 11. + t * .5)) * .6 + smoothstep(.2, .7, sin(a * 23. - t * .8)) * .4;
      c += gold * rays * haz * .2 * smoothstep(1.05, .12, r);
      float g = 1. - sting; c += gold * step(.001, sting) * (1.5 * g * exp(-pow((r - sting * 1.5) * 13., 2.)) + 1.1 * g * g * g * g);
      gl_FragColor = vec4(c, display);
    }`,
};

/** The Royal Herald: a shooting star that crosses the screen, interrupts the tale and sets the challenges. He goes in front of the camera. */
export class Herald {
  root = new THREE.Group();
  mouth = 0;
  visible = false;
  /** He gets angry when the room fails. */
  fury = 0;
  /** Goes behind him and in front of the world; it also hangs from the camera. */
  curtain = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...CURTAIN, transparent: true, depthWrite: false, uniforms: { display: { value: 0 }, voice: { value: 0 }, rays: { value: 0 }, sting: { value: 0 }, t: { value: 0 }, aspect: { value: 1.78 } } }));
  onCross?: () => void;
  onLand?: () => void;
  private clock = -1;
  private until = 0;
  private face = group(this.root);
  private lips: THREE.Mesh;
  private brows: THREE.Mesh[] = [];
  private eyes: THREE.Mesh[] = [];
  private tail: { m: THREE.Mesh; f: number }[] = [];
  private dust: { s: THREE.Sprite; q: number; v: number; y: number }[] = [];
  private q = 0;
  private leaves = 0;
  private talk = 0;
  private anger = 0;
  private body = matte('#ffc94a', { emissive: '#ff9d2e', emissiveIntensity: 0.32, roughness: 0.55 });

  constructor() {
    const gold = matte('#f2b23c', { metalness: 0.35, roughness: 0.35, emissive: '#d9861e', emissiveIntensity: 0.3 }), dark = matte('#4a2436'), white = new THREE.MeshBasicMaterial({ color: '#ffffff' }), c = this.face;
    // The tail: three flares and dust that stays behind
    for (const [i, col, r, l] of [[0, '#ff7d62', 0.5, 2.9], [1, '#ffb45c', 0.38, 2.4], [2, '#fff1c4', 0.22, 1.9]] as const) {
      const g = new THREE.ConeGeometry(r, l, 24, 1, true); g.translate(0, l / 2, 0); g.rotateZ(-0.95);
      const m = mesh(g, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), this.root, 0.12, 0.12, -0.3 + i * 0.04); this.tail.push({ m, f: i * 2 });
    }
    mesh(extrude(silhouette(0.95), 0.24, 0.1), this.body, c);
    for (const l of [-1, 1]) {
      const o = mesh(sphere(0.15, 22), white, c, l * 0.2, 0.13, 0.22); o.scale.set(0.82, 1.1, 0.4); const p = mesh(sphere(0.075, 16), dark, o, -0.02 * l, -0.01, 0.13); p.scale.z = 0.5; mesh(sphere(0.022, 10), white, p, 0.025, 0.03, 0.07); this.eyes.push(o);
      const brow = mesh(new THREE.CapsuleGeometry(0.034, 0.19, 5, 10), dark, c, l * 0.21, 0.36, 0.26); brow.rotation.z = Math.PI / 2; brow.userData.l = l; this.brows.push(brow);
      // Mustache with upturned tips
      const curve = new THREE.CatmullRomCurve3([[0.02, -0.09], [0.14, -0.14], [0.27, -0.1], [0.36, 0.01], [0.32, 0.08]].map(([x, y]) => new THREE.Vector3(l * x, y, 0.27)));
      mesh(new THREE.TubeGeometry(curve, 24, 0.038, 10), dark, c); mesh(sphere(0.05, 12), dark, c, l * 0.32, 0.08, 0.27);
      mesh(sphere(0.085, 14), matte('#ff8a5c'), c, l * 0.4, -0.04, 0.2).scale.set(1, 0.7, 0.3);
    }
    this.lips = mesh(sphere(0.11, 18), matte('#8e2f45'), c, 0, -0.25, 0.22); this.lips.scale.set(1, 0.3, 0.35);
    // Crown over the top point
    const k = group(c, 0.02, 0.74, 0.02); k.rotation.z = -0.12;
    mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.2, 26, 1, true), matte('#f2b23c', { side: THREE.DoubleSide, metalness: 0.35, roughness: 0.35, emissive: '#d9861e', emissiveIntensity: 0.3 }), k); mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.16, 24), matte('#8e2f45'), k);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + 0.2, x = Math.sin(a) * 0.29, z = Math.cos(a) * 0.29; mesh(new THREE.ConeGeometry(0.085, 0.24, 10), gold, k, x, 0.2, z); mesh(sphere(0.045, 10), matte(i % 2 ? '#5cc8d7' : '#e4574c'), k, x, 0.34, z); }
    const light = new THREE.CanvasTexture((() => { const v = document.createElement('canvas'); v.width = v.height = 64; const x = v.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,214,120,.7)'); g.addColorStop(1, 'rgba(255,160,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return v; })());
    for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: light, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.root.add(s); this.dust.push({ s, q: Math.random(), v: 0.5 + Math.random() * 0.6, y: (Math.random() - 0.5) * 0.7 }); }
    this.root.traverse((o) => { o.castShadow = o.receiveShadow = false; });
  }

  /** Interrupts the tale: takes the center until second `until` and then goes to his corner. */
  interrupt(until: number) { this.clock = 0; this.until = until; this.q = this.leaves = 0; }
  /** He has the screen to himself. */
  get interrupts() { return this.clock >= 0 && this.clock < this.until; }

  /** `width` and `height`: half of what is visible at that distance. He enters crossing the screen and stays in the corner. */
  update(dt: number, t: number, width: number, height: number) {
    const before = this.clock, k = INTERRUPTION; if (!this.visible) this.clock = -1; else if (this.clock >= 0) this.clock += dt;
    const r = this.clock, u0 = (this.curtain.material as THREE.ShaderMaterial).uniforms, phaseAt = (s: number) => before >= 0 && before < s && r >= s;
    u0.display.value = r < 0 ? Math.max(0, u0.display.value - dt * 2.5) : segment(r, 0, 0.2) * (1 - smooth(segment(r, this.until, k.asideTime))); this.curtain.visible = u0.display.value > 0.002;
    u0.voice.value = approach(u0.voice.value, this.mouth, 18, dt); u0.rays.value = r < 0 ? 0 : segment(r, k.landTime, 0.3); u0.sting.value = r < 0 ? 0 : segment(r, k.landTime, 1.1); u0.t.value = t; u0.aspect.value = width / height;
    this.curtain.position.z = -11; this.curtain.scale.set(width * 2.8, height * 2.8, 1);
    if (phaseAt(k.crossTime)) this.onCross?.(); if (phaseAt(k.landTime)) this.onLand?.();
    if (r >= 0) this.q = segment(r, k.crossTime, k.landTime - k.crossTime);
    else if (this.visible) { this.q = Math.min(1, this.q + dt / 1.5); this.leaves = 0; } else if (this.q > 0) { this.leaves += dt / 0.9; if (this.leaves >= 1) { this.q = 0; this.leaves = 0; } }
    this.root.visible = this.q > 0; if (!this.root.visible) return;
    // `c`: 1 at the center of the interruption, 0 in his usual corner
    const c = r < 0 ? 0 : 1 - smooth(segment(r, this.until, k.asideTime)), trembles = r < 0 ? 0 : (1 - segment(r, k.landTime, 0.5)) * segment(r, k.landTime, 0.01);
    const e = r >= 0 ? this.q * this.q : smooth(this.q), u = this.leaves * this.leaves, x = lerp(-width * 0.72, 0, c) + Math.sin(t * 95) * 0.09 * trembles, y = lerp(-height * 0.52, height * 0.02, c) + Math.cos(t * 83) * 0.09 * trembles;
    this.root.position.set(width * 1.5 * (1 - e) + x * e - u * width, height * 1.6 * (1 - e) + y * e + Math.sin(e * Math.PI) * height * 0.25 - u * height + Math.sin(t * 1.7) * 0.06 * e, -8);
    this.root.scale.setScalar(r >= 0 ? lerp(1, lerp(0.5, 1.45, e) + 0.35 * trembles, c) : 1 + 0.12 * (bounce(clamp(this.q * 1.6 - 0.6)) - 1));
    if (r >= this.until + k.asideTime) this.clock = -1;
    this.talk = approach(this.talk, this.mouth, 20, dt); this.anger = approach(this.anger, this.fury, 5, dt);
    this.face.rotation.set(Math.sin(t * 1.3) * 0.06, 0.22 + Math.sin(t * 0.9) * 0.16, Math.sin(t * 1.5) * 0.05 + this.talk * 0.05 + Math.sin(t * 40) * 0.02 * this.anger); this.face.scale.set(1 - this.talk * 0.03, 1 + this.talk * 0.06, 1);
    this.lips.scale.set(1 - this.talk * 0.15, 0.22 + this.talk * 1.05, 0.35); this.lips.position.y = -0.25 - this.talk * 0.05;
    this.brows.forEach((c) => { const l = c.userData.l as number; c.rotation.z = Math.PI / 2 + l * (0.16 + Math.sin(t * 1.1) * 0.06 + this.anger * 0.42 - this.talk * 0.2); c.position.y = 0.36 + this.talk * 0.05 - this.anger * 0.05; });
    const p = t % 4.1 < 0.13 ? 0.12 : 1; for (const o of this.eyes) o.scale.y = 1.1 * p;
    this.body.color.set('#ffc94a').lerp(new THREE.Color('#ff6a4a'), this.anger * 0.8);
    const flies = 1 + (1 - e) * 1.1 + this.leaves; for (const c of this.tail) c.m.scale.set(0.9 + Math.sin(t * 13 + c.f) * 0.06, flies * (0.8 + Math.sin(t * 9 + c.f) * 0.09), 1).multiplyScalar(0.92);
    for (const o of this.dust) { o.q = (o.q + dt * o.v) % 1; const d = o.q * 3.2 * flies; o.s.position.set(d * 0.81 - o.y * 0.55, d * 0.58 + o.y * 0.8, -0.4); o.s.scale.setScalar(0.34 * (1 - o.q)); o.s.material.opacity = 1 - o.q; }
  }
}
