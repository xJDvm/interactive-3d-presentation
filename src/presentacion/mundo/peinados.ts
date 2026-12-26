/** Pelo esculpido: un casco con línea de nacimiento propia y mechas anchas y planas. */
import { THREE, V, malla, grupo, mezclar, limitar } from './base';

type P3 = [number, number, number];
const C = V(0, 0.31, 0), R = V(0.35, 0.33, 0.336);
export type Corte = 'despeinado' | 'cortina' | 'ondulado' | 'lacio' | 'capas' | 'olas' | 'coleta';

/** Malla cerrada alrededor de un eje: `f(u, v)` da el punto; v = 0..1 recorre la vuelta. */
function superficie(nu: number, nv: number, f: (u: number, v: number, o: THREE.Vector3) => void) {
  const pos = new Float32Array((nu + 1) * (nv + 1) * 3), ind: number[] = [], o = V();
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { f(i / nu, j / nv, o); o.toArray(pos, (i * (nv + 1) + j) * 3); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ind.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals();
  // Se cosen las normales de la costura
  const n = g.attributes.normal, a = V(), b = V();
  for (let i = 0; i <= nu; i++) { const p = i * (nv + 1), q = p + nv; a.fromBufferAttribute(n, p).add(b.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, a.x, a.y, a.z); n.setXYZ(q, a.x, a.y, a.z); }
  return g;
}

/** Interpola [ángulo, valor] con suavidad. */
function tabla(k: [number, number][], x: number) {
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) { const u = limitar((x - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return mezclar(k[i - 1][1], k[i][1], u * u * (3 - 2 * u)); }
  return k[k.length - 1][1];
}

/** `borde`: hasta dónde baja el pelo (radianes desde la coronilla) según el ángulo desde la frente. */
function casco(padre: THREE.Object3D, m: THREE.Material, o: { borde: [number, number][]; grosor: (az: number, u: number) => number; raya?: number; surcos?: 'raya' | 'remolino' }) {
  malla(superficie(48, 120, (u, v, p) => {
    const az = (v - 0.5) * Math.PI * 2, th = Math.max(0.0001, u * tabla(o.borde, Math.abs(az)));
    p.set(Math.sin(th) * Math.sin(az), Math.cos(th), Math.sin(th) * Math.cos(az));
    let g = o.grosor(az, u);
    if (o.surcos === 'raya') g += Math.sin(p.z * 46 + p.y * 7) * 0.003;
    else g += Math.sin(az * 15 + u * 5) * 0.007 * Math.min(1, u * 3);
    if (o.raya !== undefined && p.z > -0.25) g -= 0.03 * Math.exp(-(((p.x - o.raya) / 0.055) ** 2)) * limitar((p.z + 0.25) * 4);
    g *= Math.sqrt(Math.max(0, 1 - u ** 7));
    p.set(C.x + p.x * (R.x + g), C.y + p.y * (R.y + g), C.z + p.z * (R.z + g));
  }), m, padre);
}

/** Mecha plana y ancha (`w`) que se afina en la punta y queda pegada a la cabeza. */
function mecha(padre: THREE.Object3D, m: THREE.Material, pts: P3[], w: number, h: number, o: { fin?: number; centro?: THREE.Vector3; raiz?: number } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((q) => V(...q))), t = V(), n = V(), b = V(), q = V(), centro = o.centro ?? C, fin = o.fin ?? 0.1, raiz = o.raiz ?? 0.5;
  malla(superficie(36, 18, (u, v, p) => {
    c.getPointAt(u, q); c.getTangentAt(u, t); n.copy(q).sub(centro); n.addScaledVector(t, -n.dot(t)).normalize(); b.crossVectors(t, n);
    const k = mezclar(raiz, 1, Math.min(1, u * 3.5)) * (u < 0.5 ? 1 : mezclar(1, fin, ((u - 0.5) / 0.5) ** 1.7)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.96) / 0.04) ** 2)) * Math.sqrt(Math.min(1, u * 25)), a = v * Math.PI * 2;
    p.copy(q).addScaledVector(b, Math.cos(a) * w * k).addScaledVector(n, Math.sin(a) * (h + Math.cos(a * 3) * h * 0.12) * Math.min(1, k * 1.3));
  }), m, padre);
}

/** Caída de pelo largo: anillos ovalados desde la nuca hasta las puntas. */
function caida(padre: THREE.Object3D, m: THREE.Material, o: { alto: number; bajo: number; ancho: [number, number][]; fondo: [number, number][]; z: [number, number][]; onda?: number }) {
  malla(superficie(44, 72, (u, v, p) => {
    const a = -v * Math.PI * 2, punta = u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : Math.min(1, Math.sqrt(u * 12)), ond = o.onda ? Math.sin(u * 15 + Math.sin(a) * 1.2) * o.onda * limitar((u - 0.35) * 2) : 0;
    const r = 1 + Math.sin(a * 21 + Math.sin(u * 5)) * 0.022;
    p.set(Math.cos(a) * tabla(o.ancho, u) * r * mezclar(0.72, 1, punta) + ond, mezclar(o.alto, o.bajo, u) + Math.cos(a * 7) * 0.012 * u, tabla(o.z, u) + Math.sin(a) * tabla(o.fondo, u) * r * punta);
  }), m, padre);
}

/** Devuelve la parte que cuelga, para que se mueva con la cabeza. */
export function peinar(corte: Corte, m: THREE.Material, h: THREE.Group, adorno: THREE.Material): THREE.Group | undefined {
  const s = (x: number, y: number, r = 0.375): P3 => [x, y, Math.sqrt(Math.max(0.0004, r * r - x * x - (y - 0.31) ** 2))];
  if (corte === 'despeinado') {
    // Volumen alto, flequillo ladeado en mechas anchas y nuca un poco larga
    casco(h, m, { borde: [[0, 0.72], [0.9, 0.98], [1.35, 1.5], [1.75, 1.62], [2.2, 2.15], [3.15, 2.3]], grosor: (az, u) => 0.062 + 0.03 * Math.cos(az) * (1 - u) + 0.022 * Math.sin(az * 5 + u * 6) * u, surcos: 'remolino' });
    for (const [x0, x1, x2, y2, w] of [[0.17, 0.3, 0.325, 0.37, 0.06], [0.12, 0.21, 0.24, 0.425, 0.07], [0.09, 0.08, 0.115, 0.455, 0.072], [0.07, -0.02, -0.02, 0.43, 0.078], [0.05, -0.13, -0.15, 0.46, 0.074], [0.02, -0.22, -0.265, 0.41, 0.068], [-0.02, -0.29, -0.335, 0.34, 0.055]])
      mecha(h, m, [[x0, 0.705, 0.08], [x1 * 0.7 + x0 * 0.3, 0.665, 0.235], s(x1, 0.55, 0.4), s(x2, y2, 0.372)], w, 0.032);
    for (const [x0, x1, z1, x2, z2] of [[0.08, -0.2, 0.03, -0.33, -0.02], [0.1, 0.27, 0.02, 0.36, -0.03], [0.02, -0.16, -0.14, -0.27, -0.24], [0.1, 0.2, -0.16, 0.27, -0.25]])
      mecha(h, m, [[x0, 0.715, 0.03], [x1 * 0.6 + x0 * 0.4, 0.735, z1 * 0.6], [x1, 0.67, z1], [x2, 0.52, z2]], 0.085, 0.036, { fin: 0.2 });
    for (const l of [-1, 1]) mecha(h, m, [[l * 0.355, 0.45, -0.02], [l * 0.38, 0.33, -0.09], [l * 0.32, 0.21, -0.18], [l * 0.24, 0.12, -0.22]], 0.075, 0.035);
    return;
  }
  if (corte === 'cortina') {
    // Partido casi al medio: dos caídas que abren la frente
    casco(h, m, { borde: [[0, 0.78], [0.9, 0.95], [1.35, 1.5], [1.75, 1.6], [2.2, 2.1], [3.15, 2.2]], grosor: (_, u) => 0.066 + 0.012 * u, raya: 0.08, surcos: 'raya' });
    for (const [l, d] of [[-1, 0], [1, 0.05]] as const) {
      mecha(h, m, [[0.08 + l * 0.02, 0.715, 0.1], [0.06 + l * 0.12, 0.665, 0.25], s(l * 0.2 + 0.03, 0.52, 0.405), s(l * 0.3, 0.4 - d, 0.39)], 0.082, 0.036);
      mecha(h, m, [[0.08 + l * 0.03, 0.725, 0.03], [0.05 + l * 0.22, 0.655, 0.15], [l * 0.355, 0.5, 0.13], [l * 0.385, 0.34, 0.08]], 0.085, 0.036);
    }
    return;
  }
  if (corte === 'ondulado') {
    // Ondas cortas con textura
    casco(h, m, { borde: [[0, 0.8], [0.9, 1.0], [1.35, 1.48], [1.75, 1.58], [2.2, 2.05], [3.15, 2.15]], grosor: (az, u) => 0.06 + 0.02 * Math.sin(az * 7 + u * 9) * Math.sin(u * 8), surcos: 'remolino' });
    const G = 2.39996;
    for (let i = 0; i < 34; i++) {
      const th = 0.12 + Math.sqrt(i / 34) * 1.12, az = i * G, giro = i % 2 ? 1 : -1; if (th > (Math.cos(az) > -0.3 ? 0.92 : 1.3)) continue;
      const p = (dt: number, da: number, r: number): P3 => [Math.sin(th + dt) * Math.sin(az + da) * r, 0.31 + Math.cos(th + dt) * r * 0.97, Math.sin(th + dt) * Math.cos(az + da) * r];
      mecha(h, m, [p(-0.12, 0, 0.4), p(0.02, giro * 0.22, 0.445), p(0.17, giro * 0.14, 0.435), p(0.26, -giro * 0.08, 0.4)], 0.056, 0.032, { fin: 0.25 });
    }
    return;
  }

  // ───── Largos ─────
  const recogido = corte === 'coleta', raya = corte === 'capas' ? 0 : 0.1;
  casco(h, m, {
    borde: recogido ? [[0, 0.66], [0.8, 0.86], [1.3, 1.36], [1.7, 1.5], [2.3, 1.9], [3.15, 2.05]] : [[0, 0.68], [0.7, 0.88], [1.2, 1.35], [1.6, 1.75], [2.2, 2.2], [3.15, 2.3]],
    grosor: (_, u) => (recogido ? 0.03 : 0.045) + 0.01 * u, raya: recogido ? undefined : raya, surcos: 'raya',
  });
  const c = grupo(h, 0, 0.42, -0.1), abajo = V(0, -0.35, -0.12);
  if (recogido) {
    malla(new THREE.TorusGeometry(0.052, 0.026, 10, 24), adorno, c, 0, 0.13, -0.3).rotation.x = 0.5;
    mecha(c, m, [[0, 0.13, -0.28], [0, 0.2, -0.42], [0.01, 0.02, -0.52], [-0.01, -0.28, -0.47], [0.03, -0.55, -0.43]], 0.125, 0.09, { centro: abajo, fin: 0.12, raiz: 0.35 });
    for (const l of [-1, 1]) mecha(h, m, [s(l * 0.2, 0.55, 0.37), s(l * 0.31, 0.42, 0.372), [l * 0.352, 0.27, 0.12], [l * 0.33, 0.14, 0.13]], 0.022, 0.014);
    return c;
  }
  const onda = corte === 'olas' ? 0.022 : 0, largo = corte === 'capas' ? -0.86 : -0.98;
  caida(c, m, { alto: 0.12, bajo: largo, ancho: [[0, 0.33], [0.25, 0.375], [0.55, 0.33], [1, 0.25]], fondo: [[0, 0.2], [0.3, 0.2], [0.5, 0.11], [1, 0.075]], z: [[0, -0.05], [0.25, -0.07], [0.5, -0.17], [1, -0.17]], onda });
  const ola = (pts: P3[]): P3[] => (onda ? new THREE.CatmullRomCurve3(pts.map((q) => V(...q))).getSpacedPoints(16).map((q, i) => [q.x + Math.sin(i * 1.25) * 0.032 * limitar((i - 6) / 5), q.y, q.z + Math.cos(i * 1.25) * 0.015 * limitar((i - 6) / 5)]) : pts);
  for (const l of [-1, 1]) {
    const px = raya * 0.36;
    // Marco de la cara: sale de la raya y cae por detrás del cachete
    mecha(h, m, ola([[px + l * 0.012, 0.685, 0.13], [px * 0.6 + l * 0.12, 0.625, 0.255], s(l * 0.27, 0.47, 0.395), [l * 0.362, 0.27, 0.13], [l * 0.355, 0.05, 0.1]]), 0.078, 0.03, { fin: 0.55, raiz: 0.35 });
    // Mechas que pasan al frente por encima del hombro
    const adelante = corte === 'lacio' ? l > 0 : true;
    if (adelante) mecha(c, m, ola([[l * 0.35, 0.02, 0.14], [l * 0.365, -0.2, 0.17], [l * 0.3, -0.42, 0.265], [l * 0.235, corte === 'capas' ? -0.66 : -0.62, 0.325], [l * 0.215, corte === 'capas' ? -0.74 : -0.86, 0.32]]), 0.1, 0.038, { centro: abajo, fin: corte === 'capas' ? 0.3 : 0.12 });
    else mecha(c, m, ola([[l * 0.35, 0.02, 0.12], [l * 0.36, -0.2, 0.06], [l * 0.34, -0.5, -0.1], [l * 0.29, -0.8, -0.14]]), 0.09, 0.035, { centro: abajo });
    if (corte === 'capas') mecha(h, m, [[l * 0.02, 0.695, 0.14], [l * 0.1, 0.615, 0.29], s(l * 0.215, 0.47, 0.41), s(l * 0.3, 0.3, 0.4), s(l * 0.31, 0.17, 0.385)], 0.05, 0.022, { fin: 0.15, raiz: 0.3 });
  }
  return c;
}
