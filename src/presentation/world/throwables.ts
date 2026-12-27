import { THREE, V, sphere, extrude, group, canvas, mesh, matte, bounce, smooth, segment } from './base';
import type { Moon } from './moon';

const signs = new Map<string, THREE.SpriteMaterial>();
/** Label with the name of whoever threw something. Each name is drawn only once. */
export function label(name: string, color: string) {
  const key = color + name; let m = signs.get(key);
  if (!m) {
    signs.set(key, (m = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false, map: canvas(512, 128, (c, w, h) => {
      c.font = '700 60px "Figtree Variable"'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const a = Math.min(w - 12, c.measureText(name).width + 56);
      c.fillStyle = 'rgba(18,26,68,.88)'; c.strokeStyle = color; c.lineWidth = 6; c.beginPath(); c.roundRect((w - a) / 2, 20, a, 88, 44); c.fill(); c.stroke();
      c.fillStyle = '#fff6e4'; c.fillText(name, w / 2, h / 2 + 2, w - 60);
    }) })));
  }
  const s = new THREE.Sprite(m); s.renderOrder = 17; return s;
}

/** Stain with rounded edges, with splashes of different lengths. */
function splatShape() {
  const n = 9, p = Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * 6.283, r = k % 2 ? 0.125 : 0.165 + 0.055 * Math.sin(k * 2.4); return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); });
  return new THREE.Shape(new THREE.SplineCurve([...p, p[0]]).getPoints(90));
}

const FLIGHT = 0.62, STUCK = 1.0, WIPE = 0.4;
interface Tomato { g: THREE.Group; whole: THREE.Group; splat: THREE.Group; drops: THREE.Mesh[]; nameTag: THREE.Sprite; q: number; from: THREE.Vector3; point: THREE.Vector3; crashed: boolean; spin: number }

/**
 * Tomatoes that fly to the Moon, hit her, stick for a moment and vanish.
 * Everything happens in camera space, which is also where she is.
 */
export class Tomatoes {
  root = new THREE.Group();
  onImpact?: () => void;
  private list: Tomato[] = [];
  private poolBall = sphere(0.15, 24);
  private sheet = new THREE.ConeGeometry(0.035, 0.13, 6);
  private puddle = extrude(splatShape(), 0.02, 0.02);
  private pulp = sphere(0.095, 20);
  private seed = sphere(0.016, 8);
  private drop = sphere(0.035, 10);
  private red = matte('#e4473c', { roughness: 0.35, emissive: '#c22a20', emissiveIntensity: 0.4, rim: 0.5 });
  private light = matte('#ff8a5e', { roughness: 0.35, emissive: '#e0562f', emissiveIntensity: 0.4 });
  private cream = matte('#ffe6a0', { emissive: '#ffd26a', emissiveIntensity: 0.4 });
  private green = matte('#5f9a4c', { emissive: '#3f7a34', emissiveIntensity: 0.4 });
  constructor(private moon: Moon) {}

  private create(name: string, color: string): Tomato {
    const g = group(this.root), whole = group(g), splat = group(g);
    mesh(this.poolBall, this.red, whole).scale.set(1, 0.86, 1);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283, h = mesh(this.sheet, this.green, whole, Math.cos(a) * 0.055, 0.128, Math.sin(a) * 0.055); h.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); }
    mesh(this.puddle, this.red, splat); mesh(this.pulp, this.light, splat, 0, 0, 0.02).scale.z = 0.35;
    for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; mesh(this.seed, this.cream, splat, Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.048).scale.set(1, 1.5, 0.6); }
    const stem = mesh(this.sheet, this.green, splat, 0.09, 0.1, 0.05); stem.rotation.z = -0.8; stem.scale.setScalar(1.2);
    const drops = Array.from({ length: 7 }, () => mesh(this.drop, this.red, g));
    g.traverse((o) => { o.castShadow = o.receiveShadow = false; });
    const nameTag = label(name, color); nameTag.scale.set(1.1, 0.275, 1); g.add(nameTag);
    return { g, whole, splat, drops, nameTag, q: 0, from: V(), point: V(), crashed: false, spin: Math.random() * 6 };
  }
  /** One in view, to warm it up before starting. Returns how to remove it. */
  sample() { const o = this.create('Luz', '#fff'); return () => { this.root.remove(o.g); }; }

  /** `x`, `y`: where on the screen it starts, from -1 to 1. */
  throwIt(x: number, y: number, camera: THREE.PerspectiveCamera, name: string, color: string) {
    if (this.list.length >= 40) return;
    const o = this.create(name, color), z = 4, hh = Math.tan((camera.fov * Math.PI) / 360) * z, a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.6;
    o.from.set(x * hh * camera.aspect, y * hh, -z);
    o.point.set(Math.cos(a) * r, Math.sin(a) * r * 0.8 - 0.1, 0); o.point.z = Math.sqrt(1 - o.point.lengthSq()); o.point.multiplyScalar(0.5);
    this.place(o); this.list.push(o);
  }

  /** Takes a point of the Moon's face to camera space. */
  private toMoonSpace(p: THREE.Vector3) { return p.clone().applyMatrix4(this.moon.body.matrix).applyMatrix4(this.moon.root.matrix); }
  private place(o: Tomato) {
    const v = Math.min(1, o.q / FLIGHT), hits = o.q - FLIGHT;
    o.whole.visible = hits < 0; o.splat.visible = hits >= 0; for (const d of o.drops) d.visible = hits >= 0 && hits < 0.5;
    if (hits < 0) {
      o.g.position.lerpVectors(o.from, this.toMoonSpace(o.point), v); o.g.position.y += Math.sin(v * Math.PI) * 0.45;
      o.g.scale.setScalar(1); o.whole.rotation.set(o.q * 11 + o.spin, 0, o.q * 6); o.nameTag.position.set(0, -0.3, 0);
      return;
    }
    // Stuck: it follows the face, drips a little and shrinks until it disappears
    const drip = segment(hits, 0.25, STUCK + WIPE - 0.25), p = o.point.clone(); p.y -= drip * 0.07; p.setLength(0.5);
    const c = this.toMoonSpace(p), outward = c.clone().sub(this.toMoonSpace(V())).normalize(), wipe = 1 - smooth(segment(hits, STUCK, WIPE)), e = Math.max(0.001, wipe);
    o.g.position.copy(c); o.g.scale.setScalar(e);
    const shot = bounce(segment(hits, 0, 0.2));
    o.splat.quaternion.setFromUnitVectors(V(0, 0, 1), outward); o.splat.rotateZ(o.spin); o.splat.scale.set(0.5 + 0.5 * shot, (0.5 + 0.5 * shot) * (1 + drip * 0.3), 1);
    o.nameTag.position.set(0, -0.32, 0.3);
    o.drops.forEach((d, k) => { const a = (k / o.drops.length) * 6.283 + o.spin, l = hits * (1.1 + (k % 3) * 0.4); d.position.set(Math.cos(a) * l, Math.sin(a) * l - hits * hits * 2.4, 0.15 + l * 0.4); d.scale.setScalar(Math.max(0.001, 1 - hits * 2)); });
  }
  update(dt: number) {
    if (!this.list.length) return;
    this.moon.root.updateMatrix(); this.moon.body.updateMatrix();
    this.list = this.list.filter((o) => {
      o.q += dt;
      if (!o.crashed && o.q >= FLIGHT) { o.crashed = true; this.moon.receiveHit(o.point.x < 0 ? -1 : 1); this.onImpact?.(); }
      if (o.q >= FLIGHT + STUCK + WIPE) { this.root.remove(o.g); return false; }
      this.place(o); return true;
    });
  }
}
