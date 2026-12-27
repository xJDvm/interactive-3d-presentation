/** Sculpted hair: a cap with its own hairline and wide, flat locks. */
import { THREE, V, mesh, group, lerp, clamp } from './base';

type P3 = [number, number, number];
const C = V(0, 0.31, 0), R = V(0.35, 0.33, 0.336);
export type Haircut = 'messy' | 'curtains' | 'rippled' | 'straight' | 'layered' | 'beachWaves' | 'ponytail';

/** Closed mesh around an axis: `f(u, v)` gives the point; v = 0..1 goes all the way around. */
function surface(nu: number, nv: number, f: (u: number, v: number, o: THREE.Vector3) => void) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), ind: number[] = [], o = V();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { f(i / nu, j / nv, o); o.toArray(pos, (i * (nv + 1) + j) * 3); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ind.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals();
  // The normals along the seam are stitched together
  const n = g.attributes.normal, a = V(), b = V();
  for (let i = 0; i <= nu; i++) { const p = i * (nv + 1), q = p + nv; a.fromBufferAttribute(n, p).add(b.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, a.x, a.y, a.z); n.setXYZ(q, a.x, a.y, a.z); }
  return g;
}

/** Smoothly interpolates [angle, value]. */
function sampleAt(k: [number, number][], x: number) {
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) { const u = clamp((x - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return lerp(k[i - 1][1], k[i][1], u * u * (3 - 2 * u)); }
  return k[k.length - 1][1];
}

/** `rim`: how far down the hair goes (radians from the crown) depending on the angle from the forehead. */
function cap(parent: THREE.Object3D, m: THREE.Material, o: { rim: [number, number][]; thickness: (az: number, u: number) => number; parting?: number; grooves?: 'parting' | 'swirl' }) {
  mesh(surface(48, 120, (u, v, p) => {
    const az = (v - 0.5) * Math.PI * 2, th = Math.max(0.0001, u * sampleAt(o.rim, Math.abs(az)));
    p.set(Math.sin(th) * Math.sin(az), Math.cos(th), Math.sin(th) * Math.cos(az));
    let g = o.thickness(az, u);
    if (o.grooves === 'parting') g += Math.sin(p.z * 46 + p.y * 7) * 0.003;
    else g += Math.sin(az * 15 + u * 5) * 0.007 * Math.min(1, u * 3);
    if (o.parting !== undefined && p.z > -0.25) g -= 0.03 * Math.exp(-(((p.x - o.parting) / 0.055) ** 2)) * clamp((p.z + 0.25) * 4);
    g *= Math.sqrt(Math.max(0, 1 - u ** 7));
    p.set(C.x + p.x * (R.x + g), C.y + p.y * (R.y + g), C.z + p.z * (R.z + g));
  }), m, parent);
}

/** Flat, wide lock (`w`) that narrows at the tip and stays close to the head. */
function lock(parent: THREE.Object3D, m: THREE.Material, pts: P3[], w: number, h: number, o: { end?: number; center?: THREE.Vector3; root?: number } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), t = V(), n = V(), b = V(), q = V(), center = o.center ?? C, end = o.end ?? 0.1, root = o.root ?? 0.5;
  mesh(surface(36, 18, (u, v, p) => {
    c.getPointAt(u, q); c.getTangentAt(u, t); n.copy(q).sub(center); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n);
    const k = lerp(root, 1, Math.min(1, u * 3.5)) * (u < 0.5 ? 1 : lerp(1, end, ((u - 0.5) / 0.5) ** 1.7)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.96) / 0.04) ** 2)) * Math.sqrt(Math.min(1, u * 25)), a = v * Math.PI * 2;
    p.copy(q).addScaledVector(b, Math.cos(a) * w * k).addScaledVector(n, Math.sin(a) * (h + Math.cos(a * 3) * h * 0.12) * Math.min(1, k * 1.3));
  }), m, parent);
}

/** Fall of long hair: oval rings from the nape to the tips. */
function fall(parent: THREE.Object3D, m: THREE.Material, o: { height: number; bottom: number; width: [number, number][]; depth: [number, number][]; z: [number, number][]; wave?: number }) {
  mesh(surface(44, 72, (u, v, p) => {
    const a = -v * Math.PI * 2, tip = u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : Math.min(1, Math.sqrt(u * 12)), ripple = o.wave ? Math.sin(u * 15 + Math.sin(a) * 1.2) * o.wave * clamp((u - 0.35) * 2) : 0;
    const r = 1 + Math.sin(a * 21 + Math.sin(u * 5)) * 0.022;
    p.set(Math.cos(a) * sampleAt(o.width, u) * r * lerp(0.72, 1, tip) + ripple, lerp(o.height, o.bottom, u) + Math.cos(a * 7) * 0.012 * u, sampleAt(o.z, u) + Math.sin(a) * sampleAt(o.depth, u) * r * tip);
  }), m, parent);
}

/** Returns the hanging part, so it moves with the head. */
export function styleHair(cut: Haircut, m: THREE.Material, h: THREE.Group, ornament: THREE.Material): THREE.Group | undefined {
  const s = (x: number, y: number, r = 0.375): P3 => [x, y, Math.sqrt(Math.max(0.0004, r * r - x * x - (y - 0.31) ** 2))];
  if (cut === 'messy') {
    // High volume, side-swept fringe in wide locks and a slightly long nape
    cap(h, m, { rim: [[0, 0.72], [0.9, 0.98], [1.35, 1.5], [1.75, 1.62], [2.2, 2.15], [3.15, 2.3]], thickness: (az, u) => 0.062 + 0.03 * Math.cos(az) * (1 - u) + 0.022 * Math.sin(az * 5 + u * 6) * u, grooves: 'swirl' });
    for (const [x0, x1, x2, y2, w] of [[0.17, 0.3, 0.325, 0.37, 0.06], [0.12, 0.21, 0.24, 0.425, 0.07], [0.09, 0.08, 0.115, 0.455, 0.072], [0.07, -0.02, -0.02, 0.43, 0.078], [0.05, -0.13, -0.15, 0.46, 0.074], [0.02, -0.22, -0.265, 0.41, 0.068], [-0.02, -0.29, -0.335, 0.34, 0.055]])
      lock(h, m, [[x0, 0.705, 0.08], [x1 * 0.7 + x0 * 0.3, 0.665, 0.235], s(x1, 0.55, 0.4), s(x2, y2, 0.372)], w, 0.032);
    for (const [x0, x1, z1, x2, z2] of [[0.08, -0.2, 0.03, -0.33, -0.02], [0.1, 0.27, 0.02, 0.36, -0.03], [0.02, -0.16, -0.14, -0.27, -0.24], [0.1, 0.2, -0.16, 0.27, -0.25]])
      lock(h, m, [[x0, 0.715, 0.03], [x1 * 0.6 + x0 * 0.4, 0.735, z1 * 0.6], [x1, 0.67, z1], [x2, 0.52, z2]], 0.085, 0.036, { end: 0.2 });
    for (const l of [-1, 1]) lock(h, m, [[l * 0.355, 0.45, -0.02], [l * 0.38, 0.33, -0.09], [l * 0.32, 0.21, -0.18], [l * 0.24, 0.12, -0.22]], 0.075, 0.035);
    return;
  }
  if (cut === 'curtains') {
    // Parted almost in the middle: two falls that open the forehead
    cap(h, m, { rim: [[0, 0.78], [0.9, 0.95], [1.35, 1.5], [1.75, 1.6], [2.2, 2.1], [3.15, 2.2]], thickness: (_, u) => 0.066 + 0.012 * u, parting: 0.08, grooves: 'parting' });
    for (const [l, d] of [[-1, 0], [1, 0.05]] as const) {
      lock(h, m, [[0.08 + l * 0.02, 0.715, 0.1], [0.06 + l * 0.12, 0.665, 0.25], s(l * 0.2 + 0.03, 0.52, 0.405), s(l * 0.3, 0.4 - d, 0.39)], 0.082, 0.036);
      lock(h, m, [[0.08 + l * 0.03, 0.725, 0.03], [0.05 + l * 0.22, 0.655, 0.15], [l * 0.355, 0.5, 0.13], [l * 0.385, 0.34, 0.08]], 0.085, 0.036);
    }
    return;
  }
  if (cut === 'rippled') {
    // Short textured waves
    cap(h, m, { rim: [[0, 0.8], [0.9, 1.0], [1.35, 1.48], [1.75, 1.58], [2.2, 2.05], [3.15, 2.15]], thickness: (az, u) => 0.06 + 0.02 * Math.sin(az * 7 + u * 9) * Math.sin(u * 8), grooves: 'swirl' });
    const G = 2.39996;
    for (let i = 0; i < 34; i++) {
      const th = 0.12 + Math.sqrt(i / 34) * 1.12, az = i * G, spin = i % 2 ? 1 : -1; if (th > (Math.cos(az) > -0.3 ? 0.92 : 1.3)) continue;
      const p = (dt: number, gives: number, r: number): P3 => [Math.sin(th + dt) * Math.sin(az + gives) * r, 0.31 + Math.cos(th + dt) * r * 0.97, Math.sin(th + dt) * Math.cos(az + gives) * r];
      lock(h, m, [p(-0.12, 0, 0.4), p(0.02, spin * 0.22, 0.445), p(0.17, spin * 0.14, 0.435), p(0.26, -spin * 0.08, 0.4)], 0.056, 0.032, { end: 0.25 });
    }
    return;
  }

  // ───── Long styles ─────
  const tiedBack = cut === 'ponytail', parting = cut === 'layered' ? 0 : 0.1;
  cap(h, m, {
    rim: tiedBack ? [[0, 0.66], [0.8, 0.86], [1.3, 1.36], [1.7, 1.5], [2.3, 1.9], [3.15, 2.05]] : [[0, 0.68], [0.7, 0.88], [1.2, 1.35], [1.6, 1.75], [2.2, 2.2], [3.15, 2.3]],
    thickness: (_, u) => (tiedBack ? 0.03 : 0.045) + 0.01 * u, parting: tiedBack ? undefined : parting, grooves: 'parting',
  });
  const c = group(h, 0, 0.42, -0.1), below = V(0, -0.35, -0.12);
  if (tiedBack) {
    mesh(new THREE.TorusGeometry(0.052, 0.026, 10, 24), ornament, c, 0, 0.13, -0.3).rotation.x = 0.5;
    lock(c, m, [[0, 0.13, -0.28], [0, 0.2, -0.42], [0.01, 0.02, -0.52], [-0.01, -0.28, -0.47], [0.03, -0.55, -0.43]], 0.125, 0.09, { center: below, end: 0.12, root: 0.35 });
    for (const l of [-1, 1]) lock(h, m, [s(l * 0.2, 0.55, 0.37), s(l * 0.31, 0.42, 0.372), [l * 0.352, 0.27, 0.12], [l * 0.33, 0.14, 0.13]], 0.022, 0.014);
    return c;
  }
  const wave = cut === 'beachWaves' ? 0.022 : 0, length = cut === 'layered' ? -0.86 : -0.98;
  fall(c, m, { height: 0.12, bottom: length, width: [[0, 0.33], [0.25, 0.375], [0.55, 0.33], [1, 0.25]], depth: [[0, 0.2], [0.3, 0.2], [0.5, 0.11], [1, 0.075]], z: [[0, -0.05], [0.25, -0.07], [0.5, -0.17], [1, -0.17]], wave });
  const swell = (pts: P3[]): P3[] => (wave ? new THREE.CatmullRomCurve3(pts.map((q) => V(...q))).getSpacedPoints(16).map((q, i) => [q.x + Math.sin(i * 1.25) * 0.032 * clamp((i - 6) / 5), q.y, q.z + Math.cos(i * 1.25) * 0.015 * clamp((i - 6) / 5)]) : pts);
  for (const l of [-1, 1]) {
    const px = parting * 0.36;
    // Face frame: it starts at the parting and falls behind the cheek
    lock(h, m, swell([[px + l * 0.012, 0.685, 0.13], [px * 0.6 + l * 0.12, 0.625, 0.255], s(l * 0.27, 0.47, 0.395), [l * 0.362, 0.27, 0.13], [l * 0.355, 0.05, 0.1]]), 0.078, 0.03, { end: 0.55, root: 0.35 });
    // Locks that come to the front over the shoulder
    const forward = cut === 'straight' ? l > 0 : true;
    if (forward) lock(c, m, swell([[l * 0.35, 0.02, 0.14], [l * 0.365, -0.2, 0.17], [l * 0.3, -0.42, 0.265], [l * 0.235, cut === 'layered' ? -0.66 : -0.62, 0.325], [l * 0.215, cut === 'layered' ? -0.74 : -0.86, 0.32]]), 0.1, 0.038, { center: below, end: cut === 'layered' ? 0.3 : 0.12 });
    else lock(c, m, swell([[l * 0.35, 0.02, 0.12], [l * 0.36, -0.2, 0.06], [l * 0.34, -0.5, -0.1], [l * 0.29, -0.8, -0.14]]), 0.09, 0.035, { center: below });
    if (cut === 'layered') lock(h, m, [[l * 0.02, 0.695, 0.14], [l * 0.1, 0.615, 0.29], s(l * 0.215, 0.47, 0.41), s(l * 0.3, 0.3, 0.4), s(l * 0.31, 0.17, 0.385)], 0.05, 0.022, { end: 0.15, root: 0.3 });
  }
  return c;
}
