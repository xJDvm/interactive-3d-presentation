import { THREE, V, mesh, group, matte, canvas, clamp, lerp, approach, extrude, heartShape, starShape, sphere } from './base';
import { pendingTextures } from '../../shared/assets';
import { ICONS } from '../../shared/icons';
import { COLORS, type Person, type Reaction } from '../../shared/protocol';

const halo = () => canvas(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.25, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
});

/** Dust of light left wherever each firefly passes. */
class Trail {
  points: THREE.Points;
  private n = 900; private i = 0; private t = 0;
  private pos = new Float32Array(this.n * 3); private col = new Float32Array(this.n * 3); private datum = new Float32Array(this.n * 3);
  constructor() {
    this.datum.fill(-99); const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('datum', new THREE.BufferAttribute(this.datum, 3));
    // datum: when it was born, how long it lasts and its size
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: 0 }, height: { value: 800 } },
      vertexShader: 'attribute vec3 datum; attribute vec3 color; uniform float t, height; varying vec3 c; varying float a; void main(){ float q = (t - datum.x) / datum.y; a = q < 0.0 || q > 1.0 ? 0.0 : 1.0 - q; c = color; vec3 p = position; p.y -= q * q * 0.35; p.x += sin(q * 5.0 + datum.x * 9.0) * 0.07; vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = a > 0.0 ? datum.z * (0.35 + 0.65 * a) * height * projectionMatrix[1][1] * 0.5 / -v.z : 0.0; }',
      fragmentShader: 'varying vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float b = pow(1.0 - d, 2.2); gl_FragColor = vec4(mix(c, vec3(1.0), b * 0.6) * b * a * 1.5, 1.0); }',
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 14;
  }
  release(p: THREE.Vector3, c: THREE.Color, size: number, duration: number, spread: number) {
    const i = this.i++ % this.n, r = () => (Math.random() - 0.5) * spread;
    this.pos.set([p.x + r(), p.y + r(), p.z + r()], i * 3); this.col.set([c.r, c.g, c.b], i * 3); this.datum.set([this.t, duration, size], i * 3);
  }
  update(t: number, height: number) { this.t = t; const m = this.points.material as THREE.ShaderMaterial; m.uniforms.t.value = t; m.uniforms.height.value = height; for (const k of ['position', 'color', 'datum']) this.points.geometry.attributes[k].needsUpdate = true; }
}

/** Each guest is a firefly with their name. They are always visible: if their spot is out of frame, they move to the edge. */
export class Fireflies {
  root = new THREE.Group();
  /** Where number `i` of `n` perches. Each scene defines it. */
  nest: (i: number, n: number, t: number, id: string) => THREE.Vector3 = () => V();
  /** Fixed spot that overrides the nest: for example, the point of the photo that person is wiping. */
  destination = new Map<string, THREE.Vector3>();
  /** While voting for portraits they are smaller; those already perched on one hide their name, so they do not cover the drawing. */
  perches = new Map<string, { scale: number; name: boolean }>();
  private tex = halo();
  private alive = new Map<string, { g: THREE.Group; base: THREE.Vector3; wings: THREE.Mesh[]; aura: THREE.Sprite; nameTag: THREE.Sprite; p: Person; jump: number; scale: number; leaves: boolean; f: number; mx: number; my: number; dx: number; dy: number; idle: number; w: number; glow: number; before: THREE.Vector3; color: THREE.Color; dust: number; perched: number }>();
  private trail = new Trail();
  /** Two real lights that follow the ones moving the most, so they light up what they touch. */
  private headlamps = [0, 1].map(() => new THREE.PointLight('#ffffff', 0, 9, 1.6));
  constructor() { this.root.add(this.trail.points, ...this.headlamps); }

  put(list: Person[]) {
    const ids = new Set(list.filter((p) => p.connected).map((p) => p.id));
    for (const [id, l] of this.alive) l.leaves = !ids.has(id);
    for (const p of list) {
      if (!p.connected) continue;
      const already = this.alive.get(p.id);
      if (already && already.p.name === p.name && already.p.color === p.color) {
        if (p.ready && !already.p.ready) already.jump = 1;
        already.p = p; continue;
      }
      if (already) this.root.remove(already.g);
      this.create(p, already?.g.position);
    }
  }

  private create(p: Person, from?: THREE.Vector3) {
    const col = COLORS[p.color] ?? COLORS[0], g = group(this.root);
    const body = mesh(sphere(0.13, 20), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.1 }), g); body.castShadow = false;
    const headPitch = mesh(sphere(0.085, 16), matte('#4b2b38'), g, 0, 0.13, 0.05); headPitch.castShadow = false;
    const wings = [-1, 1].map((l) => {
      const a = mesh(sphere(0.12, 14), new THREE.MeshStandardMaterial({ color: '#fffbe8', transparent: true, opacity: 0.75, roughness: 0.3 }), g, l * 0.13, 0.09, -0.06);
      a.scale.set(1, 0.55, 0.2); a.userData.l = l; a.castShadow = false; return a;
    });
    const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, color: col, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0.8 })); aura.renderOrder = 13;
    aura.scale.setScalar(1.1); g.add(aura);
    const nameTag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, map: canvas(512, 128, (c, w, h) => {
      c.font = '700 60px "Figtree Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const a = Math.min(w - 8, c.measureText(p.name).width + 56);
      c.fillStyle = 'rgba(18,26,68,.84)'; c.beginPath(); c.roundRect((w - a) / 2, 20, a, 88, 44); c.fill();
      c.fillStyle = '#fff6e4'; c.fillText(p.name, w / 2, h / 2 + 2, w - 50);
    }) }));
    nameTag.scale.set(1.8, 0.45, 1); nameTag.position.y = -0.4; nameTag.renderOrder = 15; g.add(nameTag);
    g.position.copy(from ?? this.nest(this.alive.size, this.alive.size + 1, 0, p.id).add(V(3, -5, 2)));
    this.alive.set(p.id, { g, base: g.position.clone(), wings, aura, nameTag, p, jump: 0, scale: 0, leaves: false, f: Math.random() * 6, mx: 0, my: 0, dx: 0, dy: 0, idle: 99, w: 0, glow: 0, before: g.position.clone(), color: new THREE.Color(col), dust: 0, perched: 1 });
  }

  /** A hop when that person does something on their phone. */
  hop(id: string) { const l = this.alive.get(id); if (l) l.jump = 1; }
  /** They drag it all over the screen with a finger; when released, it goes back to its spot by itself. */
  move(id: string, x: number, y: number) { const l = this.alive.get(id); if (l) { l.mx = x; l.my = y; l.idle = 0; } }
  /** While voting they stay where each person left them. */
  pinned = false;
  size = 1;
  private sizeTarget = 1;
  positionOf(id: string) { return this.alive.get(id)?.g.position; }
  /** Where it is on screen: -1..1 on both axes. */
  onScreen(id: string, camera: THREE.Camera) { const p = this.positionOf(id)?.clone().project(camera); return { x: clamp(p?.x ?? 0, -1, 1), y: clamp(p?.y ?? -0.6, -1, 1) }; }

  update(dt: number, t: number, names: boolean, camera: THREE.PerspectiveCamera, height: number) {
    this.sizeTarget = approach(this.sizeTarget, this.size, 1.5, dt);
    const n = this.alive.size, hh = Math.tan((camera.fov * Math.PI) / 360), hw = hh * camera.aspect; let i = 0;
    for (const [id, l] of this.alive) {
      const k0 = i, fixed = this.destination.get(id), spot = this.nest(i++, n, t, id), d = fixed ? fixed.clone() : spot, k = fixed ? 9 : l.base.distanceTo(d) > 25 ? 2.6 : 1.8;
      l.idle += dt;
      const theirs = l.idle < 3.5 || (this.pinned && l.idle < 90);
      l.w = approach(l.w, theirs && !fixed ? 1 : 0, theirs ? 12 : 1.6, dt);
      l.dx = approach(l.dx, l.mx, 18, dt); l.dy = approach(l.dy, l.my, 18, dt);
      const perch = this.perches.get(id), sway = perch ? 0.2 : 1; l.perched = approach(l.perched, perch?.scale ?? 1, 6, dt);
      d.x += Math.sin(t * 0.9 + l.f) * 0.16 * sway; d.y += Math.sin(t * 1.5 + l.f * 2) * 0.14 * sway;
      l.base.lerp(d, 1 - Math.exp(-k * dt));
      const p = l.base.clone().applyMatrix4(camera.matrixWorldInverse);
      let z = -p.z;
      if (!fixed) {
        // Always inside the frame. Each one has its own margin, so they do not pile up
        const near = z < 5; z = clamp(z, 5, 32); const bx = hw * z * (0.93 - (k0 % 5) * 0.06), by = hh * z * (0.84 - (k0 % 3) * 0.09);
        if (near) { p.x = ((k0 + 0.5) / n - 0.5) * 1.5 * hw * z; p.y = -by; }
        p.x = clamp(p.x, -bx, bx); p.y = clamp(p.y, -by, by);
        p.x = lerp(p.x, l.dx * 0.92 * hw * z, l.w); p.y = lerp(p.y, -l.dy * 0.86 * hh * z, l.w); p.z = -z;
      }
      l.g.position.copy(p.applyMatrix4(camera.matrixWorld));
      l.jump = approach(l.jump, 0, 3.5, dt);
      l.scale = approach(l.scale, l.leaves ? 0 : 1, 4, dt);
      const far = clamp(z / 14, 0.42, 1.7);
      l.g.scale.setScalar(Math.max(0.001, l.scale * l.perched * this.sizeTarget * far * (1 + l.jump * 0.55)));
      // Dust of light: a lot when it moves, a few sparks when it is still. Not needed during camera changes
      const step = l.g.position.distanceTo(l.before), speed = step / Math.max(dt, 0.001) / z;
      l.glow = approach(l.glow, Math.min(1, Math.max(l.w * 0.55 + speed * 1.2, l.jump)), 5, dt);
      if (step < z * 0.5 && l.scale > 0.5) {
        l.dust += step / (z * 0.007) + dt * 5; const c = Math.min(7, Math.floor(l.dust)); l.dust -= Math.floor(l.dust);
        for (let q = 0; q < c; q++) this.trail.release(l.before.clone().lerp(l.g.position, (q + 1) / c), l.color, z * (0.014 + Math.random() * 0.02), 0.9 + Math.random() * 1.3, z * 0.012);
      }
      l.before.copy(l.g.position);
      l.aura.scale.setScalar(1.25 + l.glow * 1.1 + Math.sin(t * 2.4 + l.f) * 0.1);
      l.aura.material.opacity = 0.46 + 0.14 * Math.sin(t * 2.4 + l.f) + l.glow * 0.24 + (l.p.ready ? 0.1 : 0);
      l.wings.forEach((a) => { a.rotation.z = a.userData.l * (0.5 + Math.sin(t * 34 + l.f) * 0.45); });
      l.nameTag.visible = perch ? perch.name : names || l.idle < 4;
      if (l.leaves && l.scale < 0.02) { this.root.remove(l.g); this.alive.delete(id); }
    }
    const top = [...this.alive.values()].sort((a, b) => b.glow - a.glow);
    this.headlamps.forEach((f, j) => { const l = top[j]; f.intensity = approach(f.intensity, l ? (4 + l.glow * 14) * clamp(-l.g.position.clone().applyMatrix4(camera.matrixWorldInverse).z / 13, 0.12, 1) : 0, 5, dt); if (l) { f.position.copy(l.g.position); f.color.copy(l.color); } });
    this.trail.update(t, height);
  }
}

/** Reactions from the phones: they come out of each person's firefly and rise in front of the camera. */
export class Reactions {
  root = new THREE.Group();
  private list: { m: THREE.Object3D; v: number; x: number; y: number; f: number; e: number; shot: boolean }[] = [];
  private solids: Partial<Record<Reaction, [THREE.BufferGeometry, THREE.Material[]]>>;
  private flats = new Map<Reaction, THREE.SpriteMaterial>();
  constructor() {
    const m = (c: string) => matte(c, { roughness: 0.5, emissive: c, emissiveIntensity: 0.3, rim: 0.5 });
    this.solids = { heart: [extrude(heartShape(0.42), 0.08, 0.04), ['#f0705c', '#ff8f7a', '#e4574c'].map(m)], star: [extrude(starShape(0.42), 0.08, 0.04), ['#ffd166', '#ffc04a'].map(m)] };
  }
  private flat(r: Reaction) {
    let m = this.flats.get(r);
    if (!m) {
      const map = new THREE.Texture(); pendingTextures.push(new THREE.ImageLoader().loadAsync('data:image/svg+xml,' + encodeURIComponent(ICONS[r].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" '))).then((im) => { map.image = im; map.needsUpdate = true; })); map.colorSpace = THREE.SRGBColorSpace;
      this.flats.set(r, (m = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false })));
    }
    return m;
  }
  /** One of each, to warm them up before starting. Returns how to remove them. */
  sample() {
    const g = group(this.root);
    for (const r of Object.keys(ICONS) as Reaction[]) { const s = this.solids[r]; if (s) for (const m of s[1]) mesh(s[0], m, g).castShadow = false; else g.add(new THREE.Sprite(this.flat(r))); }
    return () => { this.root.remove(g); };
  }
  /** `x`, `y`: where it starts, in camera units. */
  throwIt(r: Reaction, x: number, y: number) {
    if (this.list.length > 80) return;
    const s = this.solids[r]; let m: THREE.Object3D;
    if (s) { const q = mesh(s[0], s[1][Math.floor(Math.random() * s[1].length)], this.root); q.castShadow = q.receiveShadow = false; m = q; }
    else { const q = new THREE.Sprite(this.flat(r).clone()); q.renderOrder = 16; this.root.add(q); m = q; }
    this.list.push({ m, v: 0, x: x + (Math.random() - 0.5) * 0.5, y, f: Math.random() * 6, e: 0.7 + Math.random() * 0.6, shot: !s });
  }
  update(dt: number, t: number, height: number) {
    this.list = this.list.filter((o) => {
      o.v += dt / (3.1 + o.e);
      if (o.v >= 1) { this.root.remove(o.m); if (o.shot) (o.m as THREE.Sprite).material.dispose(); return false; }
      const s = o.e * Math.min(1, o.v * 9) * Math.min(1, (1 - o.v) * 4), spin = Math.sin(t * 1.7 + o.f) * 0.3;
      o.m.position.set(o.x + Math.sin(t * 2 + o.f) * 0.22 * Math.min(1, o.v * 5), o.y + o.v * height * 1.9, 0);
      if (o.shot) (o.m as THREE.Sprite).material.rotation = spin; else o.m.rotation.set(0, Math.sin(t * 2.2 + o.f) * 0.7, spin);
      o.m.scale.setScalar(Math.max(0.001, s * (o.shot ? 0.56 : 1)));
      return true;
    });
  }
}
