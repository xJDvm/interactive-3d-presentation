import { THREE, V, mesh, group, matte, sphere, lerp, approach } from './base';

import { styleHair } from './hairstyles';
import { fabric } from './clothes';
import type { Look } from '../../content/types';
export type { Look };
export type Pose = 'still' | 'walk' | 'wave' | 'watch' | 'sitting' | 'hands' | 'celebrate' | 'hug' | 'hold' | 'racket' | 'dumbbells' | 'squat';

const BLACK = new THREE.MeshStandardMaterial({ color: '#2a1c22', roughness: 0.35 });
const WHITE = new THREE.MeshBasicMaterial({ color: '#ffffff' });

const jewel = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.25, metalness: 0.55, emissive: c, emissiveIntensity: 0.18 });

/** Clay character, 1.75 tall, facing +z. */
export class Person {
  root = new THREE.Group();
  pose: Pose = 'still';
  /** Where the head turns (radians). */
  headTurn = 0;
  /** 'racket': from -1 to 0 the arm goes back, at 0 it hits and until 1 it follows through. 'dumbbells' and 'squat': 0 down, 1 up. */
  sting = 1;
  private body: THREE.Group;
  private head: THREE.Group;
  private arms: THREE.Group[] = [];
  private forearms: THREE.Group[] = [];
  private legs: THREE.Group[] = [];
  private knees: THREE.Group[] = [];
  private eyelids: THREE.Object3D[] = [];
  private hairGroup?: THREE.Group;
  private racket?: THREE.Group;
  private phase = Math.random() * 6;
  private a = { b0x: 0, b0z: 0, b1x: 0, b1z: 0, c0: 0, c1: 0, p0: 0, p1: 0, r0: 0, r1: 0, y: 0, headPitch: 0, inc: 0, tilt: 0 };

  constructor(o: Look) {
    const skin = matte(o.skin), hair = matte(o.hair, { roughness: 0.7 }), clothes = matte(o.sleeves === 'none' ? o.skin : o.clothes), trouser = matte(o.trousers), shoe = matte(o.shoes);
    const she = o.she ?? ['long', 'plain', 'wavy'].includes(o.hairstyle), skirt = o.dress ?? she;
    this.body = group(this.root);

    // Legs with knees
    for (const l of [-1, 1]) {
      const p = group(this.body, l * 0.125, 0.52, 0);
      mesh(new THREE.CapsuleGeometry(0.095, 0.16, 6, 14), skirt ? skin : trouser, p, 0, -0.12, 0);
      const r = group(p, 0, -0.24, 0);
      mesh(new THREE.CapsuleGeometry(0.088, 0.13, 6, 14), skirt || o.shorts ? skin : trouser, r, 0, -0.09, 0);
      const z = mesh(sphere(0.125), shoe, r, 0, -0.215, 0.045);
      z.scale.set(0.9, 0.58, 1.3);
      this.legs.push(p); this.knees.push(r);
    }

    // Torso: turned silhouette
    const profile = skirt
      ? [[0, 0.44], [0.33, 0.45], [0.345, 0.49], [0.27, 0.68], [0.205, 0.82], [0.215, 0.95], [0.175, 1.07], [0.08, 1.12], [0, 1.12]]
      : she && o.face ? [[0, 0.46], [0.2, 0.47], [0.228, 0.55], [0.205, 0.71], [0.183, 0.84], [0.203, 0.95], [0.17, 1.06], [0.08, 1.12], [0, 1.12]]
      : [[0, 0.46], [0.2, 0.47], [0.245, 0.53], [0.25, 0.7], [0.245, 0.88], [0.215, 1.02], [0.14, 1.1], [0.07, 1.13], [0, 1.13]];
    const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)));
    const torso = mesh(new THREE.LatheGeometry(curve.getPoints(36).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), o.pattern ? 64 : 32), o.pattern ? matte('#ffffff', { map: fabric(o.pattern, o.clothes, o.accent ?? '#ffffff', o.trousers, o.waist, o.navel || o.pattern === 'corset' ? o.skin : undefined) }) : matte(o.clothes), this.body);
    torso.scale.z = 0.82;
    if (skirt) {
      if (o.necklace || o.pearls) mesh(sphere(0.105, 24), skin, this.body, 0, 1.055, 0.072).scale.set(1.25, 0.85, 0.95);
      else mesh(new THREE.TorusGeometry(0.105, 0.035, 10, 28), trouser, this.body, 0, 1.08, 0).rotation.x = Math.PI / 2;
    } else {
      // Pocket and collar, so it is not a plain cylinder
      mesh(new THREE.TorusGeometry(0.1, 0.038, 10, 28), matte(o.clothes), this.body, 0, 1.09, 0).rotation.x = Math.PI / 2;
      if (o.lapels) {
        // Open shirt collar: a triangle of skin and two lapels
        const v = new THREE.Shape([new THREE.Vector2(-0.075, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0, -0.15)]);
        mesh(new THREE.ShapeGeometry(v), skin, this.body, 0, 1.085, 0.152).rotation.x = -0.42;
        const fabric = matte(new THREE.Color(o.clothes).lerp(new THREE.Color(o.lapels), 0.5));
        for (const l of [-1, 1]) { const s = mesh(new THREE.CapsuleGeometry(0.03, 0.1, 6, 12), fabric, this.body, l * 0.066, 1.035, 0.165); s.scale.z = 0.45; s.rotation.set(-0.42, 0, -l * 0.5); }
      }
      if (!o.lapels && !o.pattern) {
        const bowl = mesh(new THREE.BoxGeometry(0.11, 0.1, 0.02), matte(new THREE.Color(o.clothes).multiplyScalar(0.8)), this.body, 0.09, 0.9, 0.193);
        bowl.rotation.x = -0.05;
      }
    }

    // What goes over the clothes looks up the torso radius at each height
    const rim = curve.getPoints(90).filter((p) => p.y > 0.5), radius = (y: number) => rim.reduce((m, p) => (Math.abs(p.y - y) < Math.abs(m.y - y) ? p : m)).x;
    if (o.suspenders) {
      const m = matte(o.suspenders), x = 0.115;
      for (const l of [-1, 1]) for (const f of [-1, 1]) {
        const pts = Array.from({ length: 12 }, (_, i) => { const y = 0.52 + (i / 11) * 0.53, a = radius(y); return V(l * Math.min(x, a * 0.94), y, f * (Math.sqrt(Math.max(0, a * a - Math.min(x, a * 0.94) ** 2)) * 0.82 + 0.002)); });
        mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.019, 8), m, this.body);
        if (f > 0) mesh(new THREE.BoxGeometry(0.046, 0.028, 0.02), jewel('#d9c08a'), this.body, l * x, 0.72, pts[4].z + 0.014);
      }
    }
    if (o.pearls) {
      // A choker and a long necklace
      const col: THREE.Vector3[] = [];
      for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; col.push(V(Math.sin(a) * 0.1, 1.125 - 0.02 * Math.cos(a), Math.cos(a) * 0.098 + 0.012)); }
      for (let i = 0; i <= 44; i++) { const u = (i / 44) * 2 - 1, y = 1.09 - 0.31 * (1 - Math.abs(u) ** 2.2), x = Math.sin(u * 1.45) * 0.125, a = radius(y); col.push(V(x, y, Math.sqrt(Math.max(0, a * a - x * x)) * 0.82 + 0.014)); }
      this.beadLine(col, new THREE.SphereGeometry(0.0125, 12, 9), new THREE.MeshStandardMaterial({ color: o.pearls, roughness: 0.25, metalness: 0.1, emissive: o.pearls, emissiveIntensity: 0.18 }));
    }
    if (o.boa) {
      // Feather boa: it goes behind the neck and falls in front, without covering the arms
      const c = new THREE.CatmullRomCurve3([V(-0.19, 0.5, 0.29), V(-0.17, 0.7, 0.235), V(-0.175, 0.92, 0.2), V(-0.19, 1.08, 0.03), V(-0.08, 1.1, -0.14), V(0.08, 1.1, -0.14), V(0.19, 1.08, 0.03), V(0.175, 0.92, 0.2), V(0.17, 0.7, 0.235), V(0.19, 0.5, 0.29)]);
      this.beadLine(c.getSpacedPoints(84), new THREE.IcosahedronGeometry(0.047, 1), matte(o.boa, { flatShading: true }), 0.6);
    }

    if (o.necklace) {
      const pts = Array.from({ length: 28 }, (_, i) => { const an = (i / 28) * Math.PI * 2, f = Math.max(0, Math.cos(an)), y = 1.105 - 0.115 * f ** 1.5; return V(Math.sin(an) * (0.128 + 0.03 * f), y, f > 0 ? lerp(0.02, radius(y) * 0.82 + 0.022, f) : Math.cos(an) * 0.12 + 0.02); });
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 90, 0.0085, 8, true), jewel(o.necklace), this.body);
    }

    // Arms
    const glove = o.gloves ? new THREE.MeshStandardMaterial({ color: o.gloves, roughness: 0.32, metalness: 0.5, emissive: o.gloves, emissiveIntensity: 0.22 }) : undefined;
    for (const l of [-1, 1]) {
      const b = group(this.body, l * 0.215, 1.0, 0);
      mesh(new THREE.CapsuleGeometry(0.073, 0.16, 6, 14), clothes, b, 0, -0.1, 0);
      const c = group(b, 0, -0.21, 0);
      mesh(new THREE.CapsuleGeometry(0.058, 0.14, 6, 14), glove ?? (o.sleeves === 'long' ? clothes : skin), c, 0, -0.08, 0).scale.setScalar(o.sleeves === 'long' ? 1.1 : 1);
      if (o.wristband) mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.05, 20), matte(o.wristband), c, 0, -0.135, 0);
      mesh(sphere(0.078, 18), glove ?? skin, c, 0, -0.2, 0);
      if (glove) mesh(new THREE.CylinderGeometry(0.081, 0.074, 0.13, 22), glove, b, 0, -0.165, 0);
      this.arms.push(b); this.forearms.push(c);
    }

    // Head
    const h = (this.head = group(this.body, 0, 1.12, 0));
    mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 16), skin, h, 0, 0.0, 0);
    const gc = sphere(0.335, 40);
    if (o.face) {
      // Chin narrower than the forehead
      const q = gc.attributes.position, k = she ? 0.2 : 0.13;
      for (let i = 0; i < q.count; i++) { const b = Math.max(0, -q.getY(i) / 0.335); q.setXYZ(i, q.getX(i) * (1 - k * b ** 1.4), q.getY(i), q.getZ(i) * (1 - k * 0.35 * b ** 2)); }
      gc.computeVertexNormals();
    }
    const cr = mesh(gc, skin, h, 0, 0.31, 0);
    cr.scale.set(1.04, 0.97, 0.98);
    for (const l of [-1, 1]) mesh(sphere(0.066, 16), skin, h, l * 0.345, 0.28, -0.01).scale.set(0.6, 1, 0.9);
    if (o.earrings) for (const l of [-1, 1]) mesh(sphere(0.0135, 14), jewel(o.earrings), h, l * 0.366, 0.228, 0.036).castShadow = false;

    const onFace = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, r = 0.332) => {
      const d = V(x, y, 0); d.z = Math.sqrt(Math.max(0.01, 1 - x * x - y * y));
      const o2 = mesh(g, m, h);
      o2.position.copy(d).multiplyScalar(r).add(V(0, 0.31, 0));
      o2.quaternion.setFromUnitVectors(V(0, 0, 1), d);
      o2.castShadow = false;
      return o2;
    };
    if (o.face) this.faceDetails(o, she, skin, hair, h, onFace);
    else {
    for (const l of [-1, 1]) {
      const eye = onFace(sphere(0.054, 20), BLACK, l * 0.35, -0.02, 0.341);
      eye.scale.set(0.84, 1.16, 0.45);
      mesh(sphere(0.014, 10), WHITE, eye, 0.014, 0.018, 0.043).castShadow = false;
      this.eyelids.push(eye);
      const brow = onFace(new THREE.CapsuleGeometry(0.012, 0.055, 4, 8), hair, l * 0.36, 0.29, 0.345);
      brow.rotateZ(Math.PI / 2 - l * 0.2);
      const cach = onFace(sphere(0.052, 18), new THREE.MeshStandardMaterial({ color: '#f07f72', roughness: 1, transparent: true, opacity: 0.55 }), l * 0.57, -0.25, 0.336);
      cach.scale.set(1.1, 0.75, 0.22);
      if (she) for (const k of [0, 1]) {
        const p = onFace(new THREE.CapsuleGeometry(0.006, 0.028, 3, 6), BLACK, l * (0.5 + k * 0.02), 0.09 - k * 0.07, 0.348);
        p.rotateZ(-l * (0.9 + k * 0.35));
      }
    }
    mesh(sphere(0.032, 16), skin, h, 0, 0.265, 0.332).scale.set(1.1, 0.85, 0.8);
    if (o.laugh) {
      const half = new THREE.Shape(); half.absarc(0, 0, 0.088, Math.PI, Math.PI * 2, false); half.closePath();
      const mouth = onFace(new THREE.ShapeGeometry(half, 20), new THREE.MeshStandardMaterial({ color: '#8c3040', roughness: 0.7 }), 0, -0.22, 0.352);
      const teeth = mesh(new THREE.CapsuleGeometry(0.0125, 0.122, 4, 10), new THREE.MeshStandardMaterial({ color: '#fffaf0', roughness: 0.5 }), mouth, 0, -0.013, 0.002);
      teeth.rotation.z = Math.PI / 2; teeth.scale.z = 0.5; teeth.castShadow = false;
    } else onFace(new THREE.TorusGeometry(0.06, o.lips ? 0.015 : 0.0115, 8, 24, Math.PI * 0.8), o.lips ? matte(o.lips) : BLACK, 0, -0.27, 0.349).rotateZ(Math.PI * 1.1);
    }
    if (o.glasses) {
      const m = new THREE.MeshStandardMaterial({ color: o.glasses, roughness: 0.4, metalness: 0.5 });
      for (const l of [-1, 1]) {
        const ring = mesh(new THREE.TorusGeometry(0.084, 0.0075, 8, 32), m, h, l * 0.12, 0.292, 0.345); ring.scale.set(1.08, 0.95, 1); ring.rotation.y = l * 0.34;
        mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(l * 0.206, 0.32, 0.315), V(l * 0.31, 0.33, 0.2), V(l * 0.365, 0.325, 0.02)]), 14, 0.0065, 6), m, h);
      }
      for (const y of [0.302, 0.352]) mesh(new THREE.CapsuleGeometry(0.0065, y > 0.33 ? 0.12 : 0.05, 4, 8), m, h, 0, y, 0.372).rotation.z = Math.PI / 2;
    }

    if (['short', 'bangs', 'quiff', 'long', 'plain', 'wavy'].includes(o.hairstyle)) this.styleHair(o.hairstyle, hair, h, clothes);
    else this.hairGroup = styleHair(o.hairstyle as any, hair, h, matte(o.accent ?? '#ffffff'));
    this.dressUp(o, h);
  }

  /** More detailed faces: 'sweet' (big, bright eyes), 'lively' (eyes with whites) and 'simple' (small eyes). */
  private faceDetails(o: Look, she: boolean, skin: THREE.Material, hair: THREE.Material, h: THREE.Group, onFace: (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, r?: number) => THREE.Mesh) {
    const c = o.face!, iris = new THREE.MeshStandardMaterial({ color: '#6b3f27', roughness: 0.3, emissive: '#6b3f27', emissiveIntensity: 0.25 }), sin = (m: THREE.Mesh) => { m.castShadow = false; return m; };
    const arc = (parent: THREE.Object3D, r: number, g: number, width: number, x: number, y: number, z: number, spin = 0) => { const a = sin(mesh(new THREE.TorusGeometry(r, g, 8, 26, width), BLACK, parent, x, y, z)); a.rotation.z = Math.PI / 2 - width / 2 + spin; return a; };
    for (const l of [-1, 1]) {
      const x = l * (c === 'simple' ? 0.4 : 0.36), y = c === 'lively' ? 0.0 : -0.04;
      if (c === 'lively') {
        const eye = onFace(sphere(0.061, 24), new THREE.MeshStandardMaterial({ color: '#fffdf8', roughness: 0.4 }), x, y, 0.336); eye.scale.set(0.98, 1.16, 0.42);
        sin(mesh(sphere(0.047, 22), iris, eye, -l * 0.005, -0.002, 0.036)); sin(mesh(sphere(0.031, 18), BLACK, eye, -l * 0.005, -0.002, 0.059)); sin(mesh(sphere(0.011, 10), WHITE, eye, 0.013, 0.02, 0.082));
        arc(eye, 0.06, she ? 0.0135 : 0.0105, Math.PI * 0.8, 0, -0.003, 0.03);
        this.eyelids.push(eye);
      } else {
        const r = c === 'sweet' ? 0.059 : 0.04, eye = onFace(sphere(r, 22), BLACK, x, y, 0.338); eye.scale.set(0.86, 1.16, 0.42);
        if (c === 'sweet') { const i = sin(mesh(sphere(0.038, 18), iris, eye, 0, -0.019, 0.026)); i.scale.set(1, 0.75, 1); sin(mesh(sphere(0.0085, 10), WHITE, eye, -0.017, -0.02, 0.06)); }
        sin(mesh(sphere(r * 0.28, 10), WHITE, eye, r * 0.3, r * 0.38, r * 0.86));
        this.eyelids.push(eye);
      }
      if (she) for (const k of [0, 1]) { const p = onFace(new THREE.CapsuleGeometry(0.0062, 0.032, 3, 6), BLACK, x + l * (0.155 + k * 0.012) * (c === 'simple' ? 0.72 : 1), y + (0.155 - k * 0.075) * (c === 'simple' ? 0.7 : 1), 0.343); p.rotateZ(-l * (0.85 + k * 0.35)); }
      // Eyebrows: straight and thick on him, thin and arched on her
      const ce = onFace(new THREE.CapsuleGeometry(she ? 0.0095 : 0.0145, she ? 0.075 : 0.085, 5, 10), hair, x * 1.02, (c === 'simple' ? 0.2 : 0.27) + (she ? 0.045 : 0), 0.342); ce.rotateZ(Math.PI / 2 + l * (she ? -0.05 : 0.04)); ce.scale.z = 0.6;
      const ca = onFace(sphere(0.055, 18), new THREE.MeshStandardMaterial({ color: '#f08a7c', roughness: 1, transparent: true, opacity: she ? 0.5 : 0.32 }), l * 0.58, -0.27, 0.331); ca.scale.set(1.15, 0.72, 0.16);
    }
    sin(mesh(sphere(0.027, 16), skin, h, 0, 0.262, 0.333)).scale.set(1.15, 0.8, 0.75);
    if (she) {
      // Full lips: two lobes on top and one below
      const lab = matte(o.lips ?? '#c4506a', { roughness: 0.45 }), b = onFace(sphere(0.001, 6), lab, 0, -0.33, 0.334);
      if (c === 'simple') { const s = arc(b, 0.05, 0.0125, Math.PI * 0.7, 0, 0.035, 0.006, Math.PI); s.material = lab; }
      else { for (const l of [-1, 1]) { const k = sin(mesh(sphere(0.026, 16), lab, b, l * 0.019, 0.008, 0)); k.scale.set(1.25, 0.55, 0.5); k.rotation.z = l * 0.28; } sin(mesh(sphere(0.03, 16), lab, b, 0, -0.008, 0)).scale.set(1.25, 0.52, 0.55); }
    } else {
      const b = onFace(sphere(0.001, 6), BLACK, 0, -0.3, 0.341), s = arc(b, c === 'lively' ? 0.075 : 0.06, 0.0095, Math.PI * (c === 'lively' ? 0.6 : 0.5), c === 'lively' ? 0.008 : 0, 0.04, 0.004, Math.PI);
      if (c === 'lively') s.rotation.z += 0.16;
    }
  }

  /** Many identical pieces along a line: pearls or feathers. `random` varies their size and rotation. */
  private beadLine(pts: THREE.Vector3[], g: THREE.BufferGeometry, m: THREE.Material, randomizer = 0) {
    const s = new THREE.InstancedMesh(g, m, pts.length), o = new THREE.Object3D(); s.castShadow = randomizer > 0; s.receiveShadow = true;
    pts.forEach((p, i) => { o.position.copy(p); if (randomizer) { o.rotation.set(i * 1.7, i * 2.3, i * 0.9); o.scale.setScalar(1 + Math.sin(i * 12.9) * randomizer * 0.6); } o.updateMatrix(); s.setMatrixAt(i, o.matrix); });
    this.body.add(s);
  }

  /** Party accessories: bow tie, beret, hat, headband with a feather. */
  private dressUp(o: Look, h: THREE.Group) {
    if (o.bowTie) {
      const m = matte(o.bowTie);
      for (const l of [-1, 1]) { const k = mesh(new THREE.ConeGeometry(0.045, 0.08, 16), m, this.body, l * 0.042, 1.055, 0.2); k.rotation.z = l * Math.PI / 2; k.scale.z = 0.5; }
      mesh(sphere(0.02, 12), m, this.body, 0, 1.055, 0.207);
    }
    if (o.ribbon) { const a = mesh(new THREE.CylinderGeometry(0.372, 0.388, 0.06, 48, 1, true), matte(o.ribbon, { side: THREE.DoubleSide }), h, 0, 0.5, 0); a.rotation.x = -0.12; }
    if (o.visor) {
      const m = matte(o.visor, { side: THREE.DoubleSide }), g = group(h, 0, 0.49, 0); g.rotation.x = -0.1;
      mesh(new THREE.CylinderGeometry(0.368, 0.385, 0.07, 48, 1, true), m, g);
      const wing = mesh(new THREE.CylinderGeometry(0.39, 0.4, 0.02, 40, 1, false, -1.05, 2.1), m, g, 0, -0.02, 0.15); wing.rotation.x = 0.16; wing.scale.z = 0.95;
    }
    if (o.beret) {
      const m = matte(o.beret), g = group(h, 0, 0.6, -0.03); g.rotation.set(-0.2, 0, 0.05);
      mesh(sphere(0.43, 36), m, g, 0, 0.05, -0.03).scale.set(1.03, 0.46, 1.04); mesh(sphere(0.03, 14), m, g, 0, 0.25, -0.03).scale.y = 0.6;
      mesh(new THREE.CylinderGeometry(0.39, 0.395, 0.07, 44, 1, true), m, g, 0, -0.04, 0);
      const wing = mesh(sphere(0.27, 28), m, g, 0, -0.03, 0.3); wing.scale.set(1.12, 0.09, 0.72); wing.rotation.x = 0.28;
    }
    if (o.hat) {
      const m = matte(o.hat), g = group(h, 0.02, 0.68, -0.03); g.rotation.set(-0.12, 0, -0.1);
      mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.025, 40), m, g); mesh(new THREE.CylinderGeometry(0.27, 0.3, 0.2, 36), m, g, 0, 0.1, 0);
      mesh(new THREE.CylinderGeometry(0.303, 0.306, 0.055, 36), matte('#e8c46a'), g, 0, 0.045, 0);
    }
    if (o.headband) {
      const gold = jewel(o.headband), g = group(h, 0, 0.5, 0);
      const ring = mesh(new THREE.TorusGeometry(0.385, 0.017, 8, 48), gold, g); ring.rotation.x = Math.PI / 2 + 0.12;
      mesh(sphere(0.04, 16), gold, g, 0.26, 0.03, 0.3);
      for (const [a, k] of [[-0.35, 1], [-0.62, 0.8]]) { const p = mesh(sphere(0.06, 16), matte('#fff6e4'), g, 0.27 - Math.sin(a) * 0.17 * k, 0.05 + Math.cos(a) * 0.17 * k, 0.28); p.scale.set(0.6, 2.9 * k, 0.25); p.rotation.z = a; }
    }
  }

  /** Puts a padel racket in the character's right hand, or takes it away. */
  holdRacket(on: boolean, color = '#5cc8d7') {
    if (!this.racket && on) {
      const g = (this.racket = group(this.forearms[0], 0, -0.21, 0.02)); g.rotation.set(-2.0, 0, -0.75);
      mesh(new THREE.CapsuleGeometry(0.022, 0.13, 6, 12), matte('#262b45'), g, 0, -0.06, 0);
      const face = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.035, 36), matte(color), g, 0, -0.28, 0); face.rotation.x = Math.PI / 2; face.scale.z = 1.15;
      mesh(new THREE.TorusGeometry(0.15, 0.02, 10, 36), matte('#262b45'), g, 0, -0.28, 0).scale.y = 1.15;
      for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.033 * Math.sqrt(i); mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.038, 10), matte('#262b45'), g, Math.cos(a) * q, -0.28 + Math.sin(a) * q, 0).rotation.x = Math.PI / 2; }
    }
    if (this.racket) this.racket.visible = on;
  }

  /** Position of the hand (0 right, 1 left) in the coordinates of `root`. */
  hand(i: 0 | 1) { this.root.updateWorldMatrix(true, true); return this.root.worldToLocal(this.forearms[i].localToWorld(V(0, -0.23, 0.02))); }

  /** Holds something small (a cat, for example) in the arms. */
  hold(thing: THREE.Object3D, scale = 0.75) { thing.scale.setScalar(scale); thing.position.set(0, 0.53, 0.31); this.body.add(thing); this.pose = 'hold'; }

  private styleHair(kind: Look['hairstyle'], hair: THREE.Material, h: THREE.Group, bow: THREE.Material) {
    // Cap: a half sphere tilted back to leave the forehead free
    const cap = mesh(new THREE.SphereGeometry(0.362, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.53), hair, h, 0, 0.325, -0.018);
    cap.rotation.x = -0.42;
    cap.scale.set(1.05, 1.0, 1.02);
    const tuft = (x: number, y: number, z: number, r: number, sx: number, sy: number, sz: number, rz = 0, rx = 0) => {
      const m = mesh(sphere(r, 20), hair, h, x, y, z);
      m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz);
      return m;
    };
    /** Lock that follows a curve and narrows towards the tip (`end` is the thickness at the end, from 0 to 1). */
    const strand = (parent: THREE.Object3D, r: number, pts: [number, number, number][], end = 0.2) => {
      const v = pts.map((q) => V(...q)), curve = new THREE.CatmullRomCurve3(v), n = 30, sides = 14, g = new THREE.TubeGeometry(curve, n, r, sides), p = g.attributes.position, c = V(), q = V();
      for (let i = 0; i <= n; i++) {
        const u = i / n, k = Math.min(1, 0.35 + u * 4) * (u < 0.45 ? 1 : lerp(1, end, ((u - 0.45) / 0.55) ** 1.4)); curve.getPointAt(u, c);
        for (let j = 0; j <= sides; j++) { const w = i * (sides + 1) + j; q.fromBufferAttribute(p, w).sub(c).multiplyScalar(k).add(c); p.setXYZ(w, q.x, q.y, q.z); }
      }
      g.computeVertexNormals(); mesh(g, hair, parent);
      mesh(sphere(r * end, 12), hair, parent, v[v.length - 1].x, v[v.length - 1].y, v[v.length - 1].z);
    };
    /** Point over the head, at `r` from the center. */
    const over = (x: number, y: number, r = 0.352): [number, number, number] => [x, y, Math.sqrt(Math.max(0, r * r - x * x - (y - 0.31) ** 2))];
    if (kind === 'short') {
      tuft(-0.12, 0.585, 0.2, 0.13, 1.35, 0.72, 0.9, 0.35, 0.5);
      tuft(0.07, 0.615, 0.2, 0.14, 1.4, 0.75, 0.9, -0.12, 0.5);
      tuft(0.2, 0.56, 0.17, 0.1, 1.1, 0.8, 0.9, -0.6, 0.4);
      tuft(-0.02, 0.62, 0.0, 0.2, 1.45, 0.55, 1.3, 0.06);
      tuft(0, 0.25, -0.2, 0.24, 1.25, 1.0, 0.8);
      for (const l of [-1, 1]) tuft(l * 0.335, 0.36, 0.02, 0.07, 0.5, 1.35, 1.1);
    } else if (kind === 'bangs') {
      // Tousled volume on top and locks falling over the forehead
      tuft(0, 0.47, -0.07, 0.3, 1.13, 0.92, 1.05);
      tuft(-0.17, 0.66, 0.05, 0.13, 1.3, 0.7, 1.2, 0.45); tuft(0.17, 0.67, 0.03, 0.14, 1.3, 0.75, 1.2, -0.45); tuft(0, 0.73, 0.02, 0.14, 1.4, 0.55, 1.3, 0.1);
      // Fringe combed from one side to the other
      for (const [x0, x1, x2, y2, r] of [[0.2, 0.31, 0.335, 0.4, 0.07], [0.16, 0.2, 0.225, 0.415, 0.078], [0.12, 0.08, 0.07, 0.42, 0.082], [0.08, -0.04, -0.09, 0.415, 0.082], [0.05, -0.15, -0.22, 0.4, 0.08], [0.0, -0.24, -0.325, 0.36, 0.075]])
        strand(h, r, [[x0, 0.72, 0.04], [x1 * 0.75 + x0 * 0.2, 0.655, 0.2], over(x1, 0.54, 0.38), over(x2, y2, 0.372)], 0.16);
      tuft(0, 0.22, -0.2, 0.25, 1.25, 1.1, 0.8);
      for (const l of [-1, 1]) { tuft(l * 0.335, 0.37, 0.03, 0.075, 0.5, 1.5, 1.2); tuft(l * 0.2, 0.08, -0.2, 0.09, 1.2, 1.1, 0.7, l * 0.4); }
    } else if (kind === 'quiff') {
      // Short sides and a parted quiff, combed back
      tuft(0, 0.56, -0.03, 0.27, 1.12, 0.85, 1.12);
      for (const [x0, x1, r] of [[-0.05, -0.27, 0.085], [-0.03, -0.17, 0.095], [0.0, -0.05, 0.095], [0.04, 0.1, 0.1], [0.07, 0.2, 0.095], [0.1, 0.28, 0.085]])
        strand(h, r, [over(x1 * 0.55 + x0, 0.53, 0.335), [x1 * 0.8 + x0 * 0.4, 0.71 - Math.abs(x1) * 0.12, 0.2], [x1, 0.745 - Math.abs(x1) * 0.42, 0.03], [x1 * 1.12, 0.6 - Math.abs(x1) * 0.35, -0.16]], 0.35);
      tuft(0, 0.27, -0.2, 0.23, 1.25, 0.9, 0.8);
      for (const l of [-1, 1]) tuft(l * 0.335, 0.38, 0.02, 0.06, 0.45, 1.3, 1.1);
    } else if (kind === 'plain' || kind === 'wavy') {
      // Middle parting and long hair down to the middle of the back
      const c = (this.hairGroup = group(h, 0, 0.42, -0.1));
      for (const l of [-1, 1]) {
        strand(h, 0.072, [[l * 0.045, 0.665, 0.12], [l * 0.15, 0.595, 0.235], [l * 0.275, 0.46, 0.215], [l * 0.345, 0.27, 0.13], [l * 0.355, 0.02, 0.09], [l * 0.35, -0.2, 0.07]], 0.5);
        strand(h, 0.085, [[l * 0.06, 0.67, 0.0], [l * 0.25, 0.585, 0.1], [l * 0.35, 0.4, 0.08], [l * 0.36, 0.1, 0.02], [l * 0.345, -0.2, 0]], 0.5);
        if (kind === 'wavy' && l > 0) {
          // This side falls in waves to the front
          for (const k of [0, 1, 2]) strand(c, 0.055, Array.from({ length: 9 }, (_, i) => { const a = i * 1.15 + k * 2.1; return [0.3 + Math.cos(a) * 0.045 * Math.min(1, i / 3), -0.18 - i * 0.082, 0.2 + Math.min(i, 3) * 0.02 + Math.sin(a) * 0.045] as [number, number, number]; }), 0.3);
        } else for (const k of [0, 1]) strand(c, 0.066, [[l * (0.35 - k * 0.03), -0.2, 0.14 - k * 0.12], [l * 0.345, -0.5, 0.15 - k * 0.12], [l * (0.31 - k * 0.03), -0.8 - k * 0.04, 0.13 - k * 0.12]], 0.35);
      }
      const back = mesh(new THREE.CapsuleGeometry(0.27, 0.58, 10, 28), hair, c, 0, -0.42, -0.06); back.scale.set(1.2, 1, 0.6);
    } else {
      tuft(-0.17, 0.555, 0.2, 0.15, 1.35, 0.62, 0.8, 0.62, 0.5);
      tuft(0.14, 0.57, 0.2, 0.17, 1.45, 0.6, 0.8, -0.5, 0.5);
      const c = (this.hairGroup = group(h, 0, 0.42, -0.1));
      const back = mesh(new THREE.CapsuleGeometry(0.27, 0.36, 10, 28), hair, c, 0, -0.32, -0.06);
      back.scale.set(1.18, 1, 0.62);
      for (const l of [-1, 1]) {
        const side = mesh(new THREE.CapsuleGeometry(0.075, 0.42, 8, 16), hair, c, l * 0.315, -0.3, 0.1);
        side.rotation.z = l * 0.06;
      }
      for (const l of [-1, 1]) {
        const p = mesh(sphere(0.06, 14), bow, h, 0.25 + l * 0.06, 0.61, 0.1);
        p.scale.set(1.25, 0.85, 0.6); p.rotation.z = l * 0.45 - 0.5;
      }
      mesh(sphere(0.03, 12), bow, h, 0.25, 0.61, 0.125);
    }
  }

  update(dt: number, t: number) {
    const k = this.a, f = t + this.phase;
    // Targets of the pose
    const o = { b0x: 0, b0z: -0.16, b1x: 0, b1z: 0.16, c0: -0.18, c1: -0.18, p0: 0, p1: 0, r0: 0, r1: 0, y: 0, headPitch: 0, inc: 0, tilt: Math.sin(f * 0.8) * 0.04 };
    let speed = 9;
    switch (this.pose) {
      case 'walk': {
        const s = Math.sin(t * 7.5);
        o.p0 = s * 0.62; o.p1 = -s * 0.62;
        o.r0 = Math.max(0, -Math.cos(t * 7.5)) * 0.75; o.r1 = Math.max(0, Math.cos(t * 7.5)) * 0.75;
        o.b0x = -s * 0.55; o.b1x = s * 0.55; o.c0 = o.c1 = -0.45;
        o.y = Math.abs(Math.cos(t * 7.5)) * 0.035; speed = 24; break;
      }
      case 'wave': o.b1z = 2.55 + Math.sin(t * 7) * 0.22; o.c1 = -0.1; o.tilt = 0.1; break;
      case 'watch': o.headPitch = -0.32; o.b0x = 0.25; o.b1x = 0.25; o.c0 = o.c1 = -0.3; break;
      case 'sitting': o.p0 = o.p1 = -1.45; o.r0 = 1.35 + Math.sin(f * 1.6) * 0.16; o.r1 = 1.35 - Math.sin(f * 1.6) * 0.16; o.b0x = 0.35; o.b1x = 0.35; o.b0z = -0.3; o.b1z = 0.3; o.headPitch = -0.2; break;
      case 'hands': o.b0x = -1.15; o.b1x = -1.15; o.b0z = 0.12; o.b1z = -0.12; o.c0 = o.c1 = -0.25; o.inc = 0.05; break;
      case 'hug': o.b0x = -1.4; o.b1x = -1.4; o.b0z = -0.3; o.b1z = 0.3; o.c0 = o.c1 = -0.85; o.inc = 0.1; o.tilt = 0.2; o.headPitch = 0.08; break;
      case 'hold': o.b0x = o.b1x = -0.55; o.b0z = 0.1; o.b1z = -0.1; o.c0 = o.c1 = -1.15; o.headPitch = 0.12; break;
      case 'racket': {
        const g = this.sting; o.b0x = g < 0 ? -0.8 - g * 1.5 : -0.8 - Math.sin(Math.min(1, g * 1.4) * Math.PI) * 1.5; o.b0z = -0.35; o.c0 = -0.5;
        o.b1x = -0.6; o.c1 = -0.7; o.p0 = -0.22; o.p1 = 0.16; o.r0 = 0.35; o.r1 = 0.3; o.y = -0.03 + Math.abs(Math.sin(f * 4)) * 0.03; o.inc = 0.12; speed = 22; break;
      }
      case 'dumbbells': o.b0x = o.b1x = lerp(-0.35, -1.75, this.sting); o.c0 = o.c1 = lerp(-0.3, -0.75, this.sting); o.b0z = -0.08; o.b1z = 0.08; o.inc = lerp(0.14, -0.08, this.sting); o.p0 = -0.12; o.p1 = 0.12; speed = 18; break;
      case 'squat': { const b = 1 - this.sting; o.p0 = o.p1 = -1.25 * b; o.r0 = o.r1 = 1.45 * b; o.y = -0.19 * b; o.inc = 0.3 * b; o.b0x = o.b1x = -1.2 * b - 0.3; o.c0 = o.c1 = -0.5; speed = 18; break; }
      case 'celebrate': o.b0z = -2.6 + Math.sin(t * 9) * 0.2; o.b1z = 2.6 - Math.sin(t * 9) * 0.2; o.y = Math.abs(Math.sin(t * 5.5)) * 0.17; speed = 14; break;
    }
    for (const c of Object.keys(k) as (keyof typeof k)[]) k[c] = approach(k[c], o[c], speed, dt);

    this.arms[0].rotation.set(k.b0x, 0, k.b0z); this.arms[1].rotation.set(k.b1x, 0, k.b1z);
    this.forearms[0].rotation.x = k.c0; this.forearms[1].rotation.x = k.c1;
    this.legs[0].rotation.x = k.p0; this.legs[1].rotation.x = k.p1;
    this.knees[0].rotation.x = k.r0; this.knees[1].rotation.x = k.r1;
    this.body.position.y = k.y;
    this.body.rotation.x = k.inc;
    const breath = 1 + Math.sin(f * 2.1) * 0.008;
    this.body.scale.set(1 / breath, breath, 1 / breath);
    this.head.rotation.set(k.headPitch + Math.sin(f * 1.3) * 0.02, approach(this.head.rotation.y, this.headTurn, 5, dt), k.tilt);
    if (this.hairGroup) this.hairGroup.rotation.x = -k.headPitch * 0.6 + Math.sin(f * 1.7) * 0.03;
    const cycle = f % 3.7;
    const openAmount = cycle < 0.13 ? Math.abs(cycle - 0.065) / 0.065 : 1;
    for (const p of this.eyelids) p.scale.y = 0.12 + 1.04 * openAmount;
  }
}
