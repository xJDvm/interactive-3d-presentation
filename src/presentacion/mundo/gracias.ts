import { armando } from '../../compartido/recursos';
import { THREE, V, malla, grupo, mate, esfera, caja, lienzo, escribir, azar, seguir, suave, tramo } from './base';
import { Persona } from './persona';
import { Gato } from './gato';
import { Brote, flores, isla, pasto, saman } from './piezas';
import { guirnalda, mueble, Rotulo } from './reparto';
import { ritmo } from './ritmo';
import type { Mundo } from './mundos';
import { GATOS, PADRINOS, TEXTOS } from '../../contenido/historia';
import { fotoCuadrada } from '../../compartido/mural';

const LUCES = 56, SITIOS: [number, number, number][] = [[-2.5, 0.85, -0.07], [2.45, 0.95, 0.06], [-2.35, -0.85, 0.05], [2.4, -0.8, -0.05]];

/** Mención especial a quienes los presentaron. Tomas: 0 la pizarra, 1 el hilo dorado, 2 giran los sillones, 3 gracias, 4 toques que dibujan dos anillos, 5 el deseo. */
export class Gracias implements Mundo {
  raiz = new THREE.Group();
  progreso = 0;
  private pizarra = grupo(this.raiz, 0, 3.05, -2.9);
  private hilos: THREE.Mesh[] = [];
  private duda = new Rotulo(1.3, 1.5, '#ffd98a');
  private lampara = grupo(this.raiz, 0, 7.4, -1.6);
  private sillas: THREE.Group[] = [];
  private gente = [new Persona(PADRINOS.el), new Persona(PADRINOS.ella)];
  private gatos = GATOS.map((g) => new Gato(g));
  private sueltos = false;
  private jardin = grupo(this.raiz);
  private guirnaldas: THREE.MeshStandardMaterial[] = [];
  private luces: { m: THREE.Mesh; de: THREE.Vector3; a: THREE.Vector3; q: number }[] = [];
  private tintes: string[] = [];
  private brote = new Brote(22);

  constructor() {
    const s = isla(6, 101, { pasto: '#4f6fa4', pasto2: '#3b5688', tierra: '#3f4880', loma: 0.15 }); s.scale.x = 1.15; this.raiz.add(s);
    // Pizarra de corcho
    const p = this.pizarra; mueble(7.6, 3.9, 0.16, '#6b4636', p, 0, 0, -0.1, 0.08);
    const r = azar(6); malla(new THREE.PlaneGeometry(7.2, 3.5), new THREE.MeshStandardMaterial({ roughness: 1, map: lienzo(1440, 700, (c, w, h) => { c.fillStyle = '#c49363'; c.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { c.fillStyle = r() < 0.5 ? 'rgb(120 76 44 / .35)' : 'rgb(236 196 146 / .4)'; c.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); } }) }), p, 0, 0, -0.01).castShadow = false;
    for (const x of [-3, 3]) mueble(0.16, 2.6, 0.16, '#6b4636', p, x, -2.6, -0.15);
    TEXTOS.pistas.slice(0, 4).forEach((t, i) => {
      const [x, y, g] = SITIOS[i], f = grupo(p, x, y, 0.05); f.rotation.z = g; malla(caja(1.55, 1.35, 0.03, 0.015), mate('#fffaf0'), f);
      const l = malla(new THREE.PlaneGeometry(1.42, 1.22), new THREE.MeshBasicMaterial({ transparent: true, map: lienzo(710, 610, (c, w, h) => {
        c.fillStyle = '#26306b'; c.fillRect(0, 0, w, h * 0.62); dibujo(c, i, w / 2, h * 0.31, h * 0.24); c.fillStyle = '#26306b'; escribir(c, t, w / 2, h * 0.82, w * 0.94, 92, 2); }) }), f, 0, 0, 0.022); l.castShadow = false;
      malla(esfera(0.07, 14), mate('#ffcf6b', { roughness: 0.3 }), f, 0, 0.6, 0.07);
    });
    const centro = grupo(p, 0, 0, 0.06); malla(caja(1.75, 2.1, 0.03, 0.015), mate('#fffaf0'), centro);
    const foto = new THREE.MeshBasicMaterial({ map: lienzo(64, 64, (c) => { c.fillStyle = '#1b2458'; c.fillRect(0, 0, 64, 64); }), toneMapped: false });
    this.foto = malla(new THREE.PlaneGeometry(1.55, 1.55), foto, centro, 0, 0.16, 0.022); this.foto.castShadow = false;
    if (TEXTOS.fotoGracias) armando.push(fotoCuadrada(TEXTOS.fotoGracias, 0, 768).then((cv) => { foto.map!.dispose(); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; foto.map = tx; foto.needsUpdate = true; }));
    this.tapa = malla(new THREE.PlaneGeometry(1.56, 1.56), new THREE.MeshBasicMaterial({ color: '#141b48' }), centro, 0, 0.16, 0.026); this.tapa.castShadow = false;
    this.duda.poner('★'); this.duda.malla.position.set(0, 0.16, 0.03); centro.add(this.duda.malla); malla(esfera(0.07, 14), mate('#ffcf6b', { roughness: 0.3 }), centro, 0, 0.98, 0.07);
    const oro = mate('#ffcf6b', { emissive: '#ffb648', emissiveIntensity: 0.7 });
    // El hilo pasa por todas las pistas y termina en el centro
    const nudos = [...[0, 2, 3, 1].map((i) => { const [x, y, g] = SITIOS[i]; return V(x - Math.sin(g) * 0.6, y + 0.6, 0.15); }), V(0, 0.98, 0.17)];
    for (let i = 0; i < 4; i++) { const a = nudos[i], b = nudos[i + 1]; this.hilos.push(malla(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, a.clone().add(b).multiplyScalar(0.5).add(V(0, -0.14, 0.05)), b), 40, 0.022, 6), oro, p)); }
    // Lámpara que se mece
    malla(new THREE.CylinderGeometry(0.015, 0.015, 1.9, 6), mate('#1b2458'), this.lampara, 0, -0.9, 0); malla(new THREE.ConeGeometry(0.5, 0.45, 28, 1, true), mate('#3f8f9c', { side: THREE.DoubleSide }), this.lampara, 0, -1.9, 0); malla(esfera(0.13, 16), new THREE.MeshStandardMaterial({ color: '#ffe2a0', emissive: '#ffc766', emissiveIntensity: 3 }), this.lampara, 0, -2.02, 0).castShadow = false;
    // Sillones que giran
    this.gente.forEach((q, i) => {
      const g = grupo(this.raiz, i ? 1.35 : -1.35, 0.14, 0.9), c = i ? '#8c3f4d' : '#2f6f7c'; this.sillas.push(g);
      malla(new THREE.CylinderGeometry(0.5, 0.58, 0.1, 28), mate('#1b2458'), g, 0, 0.06, 0); malla(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 14), mate('#cfd6e2'), g, 0, 0.28, 0);
      mueble(1.25, 0.26, 1.05, c, g, 0, 0.56, 0, 0.12); mueble(1.35, 1.75, 0.3, c, g, 0, 1.4, -0.48, 0.15); for (const l of [-1, 1]) { mueble(0.22, 0.5, 1.0, c, g, l * 0.64, 0.86, 0, 0.1); mueble(0.24, 0.62, 0.42, c, g, l * 0.62, 1.88, -0.36, 0.1); }
      q.raiz.position.set(0, 0.28, 0.02); q.pose = 'sentado'; g.add(q.raiz); const gato = this.gatos[i]; gato.raiz.scale.setScalar(0.8); gato.raiz.position.set(0, 0.98, 0.42); g.add(gato.raiz);
    });
    // Jardín que aparece al dar las gracias
    pasto(this.jardin, 6, 150, 102, 0.15, [[0, 0.8, 2.4]], '#6f9ad0'); flores(this.jardin, 5.8, 60, 103, ['#ffd166', '#fff3d6', '#9fc4ff', '#ffb45c', '#c3a8f5'], 0.15, [[0, 0.9, 2.4]]);
    for (const l of [-1, 1]) { const a = saman(105 + l, 4.6, 2.4, ['#4d70a4', '#5f86b8', '#7199c8']); a.position.set(l * 5.3, 0.05, -1.9); this.jardin.add(a); }
    this.guirnaldas = [guirnalda(this.raiz, V(-5.2, 5.1, -1.7), V(0, 5.7, -1.9), 11, 0.4), guirnalda(this.raiz, V(0, 5.7, -1.9), V(5.2, 5.1, -1.7), 11, 0.4)];
    // Dos anillos entrelazados
    const geo = esfera(0.12, 14);
    for (let i = 0; i < LUCES; i++) {
      const l = i % 2 ? 1 : -1, a = ((i >> 1) / (LUCES / 2)) * Math.PI * 2 + (l > 0 ? Math.PI : 0), m = malla(geo, new THREE.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }), this.raiz); m.castShadow = false; m.scale.setScalar(0.001);
      this.luces.push({ m, de: V(0, 0, 0), a: V(l * 1.02 + Math.cos(a) * 1.6, 5.3 + Math.sin(a) * 1.6, -0.6 + Math.sin(a) * 0.25 * l), q: 0 });
    }
    this.raiz.add(this.brote.raiz); this.brote.raiz.position.set(0, 1.4, 0.6);
  }
  private foto: THREE.Mesh;
  private tapa: THREE.Mesh;

  /** Un buen deseo: la próxima luz toma el color de quien lo mandó. */
  desear(color: string) { this.tintes.push(color); }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const k = escena === 'gracias' ? m : 0, revela = k === 2 ? suave(tramo(tm, 0.5, ritmo.parte(0.3, 2.2, 3.2))) : k > 2 ? 1 : 0, calido = k >= 3 ? 1 : 0;
    if (k < 4) { this.tintes.length = 0; this.progreso = 0; }
    this.sillas.forEach((s, i) => { s.visible = k >= 2; s.rotation.y = (i ? -1 : 1) * Math.PI * (1 - revela) + (i ? -0.12 : 0.12); });
    this.lampara.rotation.z = Math.sin(t * 1.7) * (k < 2 ? 0.16 : 0.04); this.lampara.position.y = seguir(this.lampara.position.y, calido ? 13 : 7.4, 1.5, dt);
    this.pizarra.position.y = seguir(this.pizarra.position.y, calido ? -5 : 3.05, 1.6, dt); this.pizarra.visible = this.pizarra.position.y > -4;
    // El hilo se tiende con la frase
    const teje = k === 0 ? 0 : k === 1 ? tramo(tm, 0.6, ritmo.parte(0.85, 6, 12)) : 1;
    this.hilos.forEach((h, i) => { const n = h.geometry.index!.count, q = Math.min(1, Math.max(0, teje * 4 - i)); h.geometry.setDrawRange(0, Math.floor((n * q) / 36) * 36); h.visible = q > 0.01; });
    this.duda.malla.scale.setScalar(1 + Math.sin(t * 3) * 0.07); this.duda.malla.visible = this.tapa.visible = revela < 0.4;
    const j = seguir(this.jardin.scale.y, calido || 0.001, 2.4, dt); this.jardin.scale.set(1, Math.max(0.001, j), 1); this.jardin.visible = j > 0.02;
    for (const g of this.guirnaldas) g.emissiveIntensity = seguir(g.emissiveIntensity, calido * 2.4, 2, dt);

    // Los gatos saltan a perseguir luces cuando empieza el juego
    const libres = k >= 4 && tm > (k === 4 ? ritmo.en(0.35) : 0);
    if (libres !== this.sueltos) { this.sueltos = libres; this.gatos.forEach((g, i) => { if (libres) this.raiz.attach(g.raiz); else { this.sillas[i].add(g.raiz); g.raiz.position.set(0, 0.98, 0.42); g.raiz.rotation.set(0, 0, 0); g.raiz.scale.setScalar(0.8); } }); }
    this.gatos.forEach((g, i) => {
      g.feliz = libres; g.giroCabeza = libres ? Math.sin(t * 1.5 + i) * 0.6 : 0;
      if (libres) { const p = g.raiz.position, mx = (i ? 1 : -1) * (0.35 + Math.abs(Math.sin(t * 0.5 + i)) * 0.5), q = 1 - Math.exp(-2.5 * dt); p.x += (mx - p.x) * q; p.z += (2.35 + Math.sin(t * 0.7 + i * 2) * 0.35 - p.z) * q; p.y = seguir(p.y, 0.18, 5, dt); g.raiz.rotation.y = seguir(g.raiz.rotation.y, 0, 4, dt); }
      g.actualizar(dt, t + i);
    });
    this.gente.forEach((p, i) => { p.pose = 'sentado'; p.giroCabeza = k === 3 && tm > ritmo.en(0.4) || k === 5 ? (i ? -0.6 : 0.6) : k >= 4 ? Math.sin(t + i) * 0.2 : 0; p.actualizar(dt, t + i * 0.6); });

    const n = Math.round((k === 5 ? 1 : k === 4 ? this.progreso : 0) * LUCES);
    this.luces.forEach((l, i) => {
      if (i < n && l.q === 0) { l.de.set(l.a.x * 1.4 + Math.sin(i * 7) * 1.5, -0.4, 3.4); (l.m.material as THREE.MeshBasicMaterial).color.set(this.tintes[i % Math.max(1, this.tintes.length)] ?? '#ffd98a').multiplyScalar(1.7); }
      l.q = i < n ? Math.min(1, l.q + dt * 0.75) : 0; const e = suave(l.q);
      l.m.position.lerpVectors(l.de, l.a, e); l.m.position.x += Math.sin(e * Math.PI) * Math.sin(i * 3) * 0.8; l.m.visible = l.q > 0; l.m.scale.setScalar(Math.max(0.001, Math.min(1, l.q * 4)) * (1 + Math.sin(t * 3 + i) * 0.14));
    });
    this.brote.activo = seguir(this.brote.activo, k === 5 || (k === 4 && this.progreso >= 1) ? 1 : 0, 2, dt); this.brote.actualizar(t);
  }
}

/** Dibujitos de las pistas: maletín, sobre, pala y dos figuras. */
function dibujo(c: CanvasRenderingContext2D, i: number, x: number, y: number, s: number) {
  c.save(); c.translate(x, y); c.scale(s / 60, s / 60); c.lineWidth = 7; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#ffd98a'; c.fillStyle = '#ffd98a'; c.beginPath();
  if (i === 0) { c.roundRect(-60, -28, 120, 78, 12); c.moveTo(-22, -28); c.lineTo(-22, -48); c.lineTo(22, -48); c.lineTo(22, -28); c.moveTo(-60, 8); c.lineTo(60, 8); c.stroke(); }
  else if (i === 1) { c.roundRect(-62, -42, 124, 84, 10); c.moveTo(-58, -36); c.lineTo(0, 12); c.lineTo(58, -36); c.stroke(); }
  else if (i === 2) { c.ellipse(-8, -14, 34, 42, 0.35, 0, 7); c.moveTo(-24, 24); c.lineTo(-38, 58); c.stroke(); c.beginPath(); c.arc(50, 34, 13, 0, 7); c.fill(); }
  else { for (const l of [-1, 1]) { c.moveTo(l * 32 + 17, -28); c.arc(l * 32, -28, 17, 0, 7); c.moveTo(l * 32 - 27, 48); c.quadraticCurveTo(l * 32 - 27, 0, l * 32, 0); c.quadraticCurveTo(l * 32 + 27, 0, l * 32 + 27, 48); } c.stroke(); }
  c.restore();
}
