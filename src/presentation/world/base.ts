import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Moves `a` towards `b` equally smoothly regardless of the frame rate. */
export const approach = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
export const smooth = (t: number) => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
/** Progress 0..1 of a stretch that starts at `startAt` and lasts `duration` seconds. */
export const segment = (t: number, startAt: number, duration: number) => clamp((t - startAt) / duration);
export const bounce = (t: number) => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

export function randomizer(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Soft, cheap noise: enough to deform silhouettes. */
export const noise = (x: number, y: number, z: number) =>
  (Math.sin(x * 1.7 + y * 2.3 + 1.3) + Math.sin(y * 1.9 - z * 2.1 + 4.1) + Math.sin(z * 2.2 + x * 1.3 + 2.7)) / 3;

/** Lit rim shared by everything: it is what gives the clay look instead of plastic. */
const rimLight = { value: new THREE.Color('#ffd9b0') };
export const addRimLight = (c: THREE.Color) => rimLight.value.copy(c);

export function matte(color: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters & { rim?: number } = {}) {
  const { rim = 0.32, ...rest } = extra;
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, ...rest });
  m.onBeforeCompile = (s) => {
    s.uniforms.uRimColor = rimLight;
    s.uniforms.uRimStrength = { value: rim };
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRimColor; uniform float uRimStrength;')
      .replace('#include <opaque_fragment>',
        `float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);
         outgoingLight += uRimColor * fr * uRimStrength * (0.35 + 0.65 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0));
         #include <opaque_fragment>`);
  };
  return m;
}

export function mesh(g: THREE.BufferGeometry, m: THREE.Material, parent?: THREE.Object3D, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  parent?.add(o);
  return o;
}
export function group(parent?: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent?.add(g);
  return g;
}
export const box = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const sphere = (r: number, s = 28) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));

/** Irregular round mass: treetops, clouds, bushes. */
export function blob(r: number, seed: number, strength = 0.16, detail = 4) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position;
  const v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const d = noise(n.x * 2.4 + seed, n.y * 2.4, n.z * 2.4 - seed) + 0.5 * noise(n.x * 5 - seed, n.y * 5, n.z * 5);
    v.addScaledVector(n, d * r * strength);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // Radial normals: the icosahedron does not share vertices and would come out faceted.
  const nn = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/** Cloud made of balls: a fluffy silhouette with a radius of about 1. */
export function cloud(seed: number, n = 9, sides = 18) {
  const rnd = randomizer(seed), parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * Math.PI * 2 + rnd() * 0.5, d = i === n - 1 ? 0 : 0.52 + rnd() * 0.14, r = i === n - 1 ? 0.66 : 0.32 + rnd() * 0.16;
    const g = new THREE.SphereGeometry(r, sides, Math.round(sides * 0.7));
    g.translate(Math.cos(a) * d, i === n - 1 ? 0.12 : (rnd() - 0.3) * 0.16, Math.sin(a) * d);
    parts.push(g);
  }
  return mergeGeometries(parts)!;
}

export function canvas(w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Writes centered text and shrinks it until it fits the given width and lines. */
export function write(c: CanvasRenderingContext2D, text: string, cx: number, cy: number, width: number, size: number, lines = 1, font = 'Caprasimo') {
  c.textAlign = 'center'; c.textBaseline = 'middle';
  let rows: string[] = [];
  for (; size > 10; size -= 2) {
    c.font = `${size}px "${font}"`;
    rows = [''];
    for (const p of text.split(' ')) {
      const attempt = (rows[rows.length - 1] + ' ' + p).trim();
      if (c.measureText(attempt).width <= width || !rows[rows.length - 1]) rows[rows.length - 1] = attempt;
      else rows.push(p);
    }
    if (rows.length <= lines && rows.every((f) => c.measureText(f).width <= width)) break;
  }
  rows.forEach((f, i) => c.fillText(f, cx, cy + (i - (rows.length - 1) / 2) * size * 1.15));
}

export function heartShape(s = 1) {
  const f = new THREE.Shape();
  f.moveTo(0, -0.5 * s);
  f.bezierCurveTo(-0.15 * s, -0.32 * s, -0.56 * s, -0.1 * s, -0.56 * s, 0.2 * s);
  f.bezierCurveTo(-0.56 * s, 0.58 * s, -0.1 * s, 0.6 * s, 0, 0.27 * s);
  f.bezierCurveTo(0.1 * s, 0.6 * s, 0.56 * s, 0.58 * s, 0.56 * s, 0.2 * s);
  f.bezierCurveTo(0.56 * s, -0.1 * s, 0.15 * s, -0.32 * s, 0, -0.5 * s);
  return f;
}
export function starShape(s = 1) {
  const f = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const r = (i % 2 ? 0.25 : 0.55) * s, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? f.lineTo(Math.cos(a) * r, Math.sin(a) * r) : f.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return f;
}
export const extrude = (f: THREE.Shape, d = 0.12, b = 0.05) => {
  const g = new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 18 });
  g.translate(0, 0, -d / 2);
  return g;
};
