import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const limitar = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mezclar = (a: number, b: number, t: number) => a + (b - a) * t;
/** Acerca `a` a `b` igual de suave sin importar los cuadros por segundo. */
export const seguir = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
export const suave = (t: number) => { t = limitar(t); return t * t * t * (t * (6 * t - 15) + 10); };
/** Avance 0..1 de un tramo que empieza en `inicio` y dura `dura` segundos. */
export const tramo = (t: number, inicio: number, dura: number) => limitar((t - inicio) / dura);
export const rebote = (t: number) => { t = limitar(t); const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

export function azar(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruido suave y barato: basta para deformar siluetas. */
export const ruido = (x: number, y: number, z: number) =>
  (Math.sin(x * 1.7 + y * 2.3 + 1.3) + Math.sin(y * 1.9 - z * 2.1 + 4.1) + Math.sin(z * 2.2 + x * 1.3 + 2.7)) / 3;

/** Borde iluminado común a todo: es lo que da el aspecto de plastilina y no de plástico. */
const luzBorde = { value: new THREE.Color('#ffd9b0') };
export const ponerLuzBorde = (c: THREE.Color) => luzBorde.value.copy(c);

export function mate(color: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters & { borde?: number } = {}) {
  const { borde = 0.32, ...resto } = extra;
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0, ...resto });
  m.onBeforeCompile = (s) => {
    s.uniforms.uBorde = luzBorde;
    s.uniforms.uFuerza = { value: borde };
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uBorde; uniform float uFuerza;')
      .replace('#include <opaque_fragment>',
        `float fr = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);
         outgoingLight += uBorde * fr * uFuerza * (0.35 + 0.65 * clamp(normal.y * 0.5 + 0.5, 0.0, 1.0));
         #include <opaque_fragment>`);
  };
  return m;
}

export function malla(g: THREE.BufferGeometry, m: THREE.Material, padre?: THREE.Object3D, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  padre?.add(o);
  return o;
}
export function grupo(padre?: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  padre?.add(g);
  return g;
}
export const caja = (w: number, h: number, d: number, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const esfera = (r: number, s = 28) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7));

/** Masa redonda irregular: copas de árbol, nubes, arbustos. */
export function masa(r: number, semilla: number, fuerza = 0.16, detalle = 4) {
  const g = new THREE.IcosahedronGeometry(r, detalle);
  const p = g.attributes.position;
  const v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const d = ruido(n.x * 2.4 + semilla, n.y * 2.4, n.z * 2.4 - semilla) + 0.5 * ruido(n.x * 5 - semilla, n.y * 5, n.z * 5);
    v.addScaledVector(n, d * r * fuerza);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // Normales radiales: el icosaedro no comparte vértices y saldría facetado.
  const nn = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); nn.setXYZ(i, v.x, v.y, v.z); }
  return g;
}

/** Nube de bolas: silueta esponjosa de radio aproximado 1. */
export function nube(semilla: number, n = 9, lados = 18) {
  const rnd = azar(semilla), partes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / (n - 1)) * Math.PI * 2 + rnd() * 0.5, d = i === n - 1 ? 0 : 0.52 + rnd() * 0.14, r = i === n - 1 ? 0.66 : 0.32 + rnd() * 0.16;
    const g = new THREE.SphereGeometry(r, lados, Math.round(lados * 0.7));
    g.translate(Math.cos(a) * d, i === n - 1 ? 0.12 : (rnd() - 0.3) * 0.16, Math.sin(a) * d);
    partes.push(g);
  }
  return mergeGeometries(partes)!;
}

export function lienzo(w: number, h: number, pintar: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  pintar(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Escribe centrado y reduce la letra hasta que quepa en el ancho y las líneas dadas. */
export function escribir(c: CanvasRenderingContext2D, texto: string, cx: number, cy: number, ancho: number, tam: number, lineas = 1, fuente = 'Caprasimo') {
  c.textAlign = 'center'; c.textBaseline = 'middle';
  let filas: string[] = [];
  for (; tam > 10; tam -= 2) {
    c.font = `${tam}px "${fuente}"`;
    filas = [''];
    for (const p of texto.split(' ')) {
      const intento = (filas[filas.length - 1] + ' ' + p).trim();
      if (c.measureText(intento).width <= ancho || !filas[filas.length - 1]) filas[filas.length - 1] = intento;
      else filas.push(p);
    }
    if (filas.length <= lineas && filas.every((f) => c.measureText(f).width <= ancho)) break;
  }
  filas.forEach((f, i) => c.fillText(f, cx, cy + (i - (filas.length - 1) / 2) * tam * 1.15));
}

export function formaCorazon(s = 1) {
  const f = new THREE.Shape();
  f.moveTo(0, -0.5 * s);
  f.bezierCurveTo(-0.15 * s, -0.32 * s, -0.56 * s, -0.1 * s, -0.56 * s, 0.2 * s);
  f.bezierCurveTo(-0.56 * s, 0.58 * s, -0.1 * s, 0.6 * s, 0, 0.27 * s);
  f.bezierCurveTo(0.1 * s, 0.6 * s, 0.56 * s, 0.58 * s, 0.56 * s, 0.2 * s);
  f.bezierCurveTo(0.56 * s, -0.1 * s, 0.15 * s, -0.32 * s, 0, -0.5 * s);
  return f;
}
export function formaEstrella(s = 1) {
  const f = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const r = (i % 2 ? 0.25 : 0.55) * s, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? f.lineTo(Math.cos(a) * r, Math.sin(a) * r) : f.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return f;
}
export const extruir = (f: THREE.Shape, d = 0.12, b = 0.05) => {
  const g = new THREE.ExtrudeGeometry(f, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 18 });
  g.translate(0, 0, -d / 2);
  return g;
};
