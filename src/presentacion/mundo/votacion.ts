import { THREE, malla, grupo, mate, caja, esfera, lienzo, escribir, limitar, mezclar, rebote, seguir, suave, tramo } from './base';
import { Persona } from './persona';
import { Brote, isla } from './piezas';
import { Confeti, Helado, Rotulo, mueble, reflector } from './reparto';
import { ritmo } from './ritmo';
import type { Mundo } from './mundos';
import { DISFRACES, ENCUESTAS, TEXTOS, vestidos, veredicto, type Encuesta, type Veredicto } from '../../contenido/historia';

/** De cada pregunta: 0 la escenografía de su tema, 1 votar, 2 cómo reacciona el narrador, 3 la verdad. */
type Fase = 0 | 1 | 2 | 3;

export class Votacion implements Mundo {
  raiz = new THREE.Group();
  /** Votos de cada pregunta, por su id. */
  conteos: Record<string, number[]> = {};
  /** Resultado de cada pregunta cerrada. Se fija al cerrar, para que voz y animación digan lo mismo. */
  fijo: Record<string, Veredicto | null> = {};
  private torres = ENCUESTAS.map((e) => new Torres(e));
  private temas = ENCUESTAS.map((e) => (e.tema === 'helado' ? new Heladeria() : e.tema === 'mensaje' ? new Telefonote() : e.tema === 'gala' && e.previa ? new Gala(e.letrero) : null));
  private esc = ENCUESTAS.map(() => 0);
  private temaEsc = ENCUESTAS.map(() => 0);
  private ultima = 0;

  constructor() {
    const n = Math.max(1, ...ENCUESTAS.map((e) => e.opciones.length)), paso = n > 3 ? 3.1 : 3.9;
    const suelo = isla(5, 30, { pasto: '#7f9ad0', pasto2: '#5a76b4', tierra: '#4c5590', loma: 0.3 });
    suelo.scale.x = Math.max(1.25, (paso * n) / 9); this.raiz.add(suelo, ...this.torres.map((k) => k.raiz), ...this.temas.flatMap((k) => (k ? [k.raiz] : [])));
  }
  cerrar(id: string) { const e = ENCUESTAS.find((x) => x.id === id)!; return (this.fijo[id] = veredicto(e, this.conteos[id])); }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number) {
    const en = escena === 'encuesta'; if (en) this.ultima = Math.min(ENCUESTAS.length - 1, m >> 2);
    const cual = this.ultima, fase = (en ? m & 3 : 3) as Fase;
    this.torres.forEach((k, i) => {
      const mia = i === cual && fase > 0, tema = this.temas[i];
      // La anterior se hunde antes de que suba la nueva
      const otra = this.esc.some((x, j) => j !== i && x > 0.05) || (this.temaEsc[i] > 0.4 && ENCUESTAS[i].tema === 'mensaje');
      this.esc[i] = mia ? (otra ? this.esc[i] : Math.min(1, this.esc[i] + dt * 1.6)) : Math.max(0, this.esc[i] - dt * 3);
      k.raiz.visible = this.esc[i] > 0.01; k.raiz.scale.setScalar(Math.max(0.001, mia ? rebote(this.esc[i]) : suave(this.esc[i])));
      k.conteo = this.conteos[ENCUESTAS[i].id] ?? k.conteo;
      if (k.raiz.visible) k.actualizar(dt, t, i === cual ? fase : 1, this.fijo[ENCUESTAS[i].id] ?? null, en ? tm : 99);
      if (tema) {
        const s = (this.temaEsc[i] = limitar(this.temaEsc[i] + dt * (i === cual && fase === 0 ? 1.4 : -2.2)));
        tema.raiz.visible = s > 0.01; tema.raiz.scale.setScalar(Math.max(0.001, i === cual && fase === 0 ? rebote(s) : suave(s))); if (tema.raiz.visible) tema.actualizar(dt, t, fase === 0 ? tm : 99);
      }
    });
  }
}

/** Una pregunta: su letrero y una torre por opción. */
class Torres {
  raiz = new THREE.Group();
  conteo: number[];
  private cols: { g: THREE.Group; x: number; cuerpo: THREE.Mesh; arriba: THREE.Group; alto: number; gente: Persona[]; num: THREE.Mesh; n: number; brote: Brote; cono?: Helado }[] = [];
  private confeti: Confeti;
  private foco = reflector();
  private focoX = 0;

  constructor(private e: Encuesta) {
    const n = e.opciones.length, paso = n > 3 ? 3.1 : 3.9, ropa = e.tema === 'gala' ? DISFRACES : vestidos(e.tema === 'helado' ? 'padel' : 'casual');
    this.conteo = e.opciones.map(() => 0);
    this.confeti = new Confeti(150, 13, 9, e.tema === 'gala' ? ['#ffd166', '#f2c25c', '#fff1c4', '#e0a83c'] : undefined);
    const letrero = grupo(this.raiz, 0, 7.75, -1.6);
    malla(caja(8.6, 1.25, 0.16, 0.12), mate('#26306b'), letrero);
    for (const l of [-1, 1]) malla(new THREE.CylinderGeometry(0.05, 0.07, 8, 10), mate('#26306b'), letrero, l * 4.05, -4.3, -0.1);
    malla(new THREE.PlaneGeometry(8.2, 1.1), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: lienzo(1640, 220, (c, w, h) => { c.fillStyle = '#fff1d0'; escribir(c, e.pregunta, w / 2, h / 2 + 4, w * 0.95, 130); }) }), letrero, 0, 0, 0.1).castShadow = false;
    e.opciones.forEach((op, i) => {
      const x = (i - (n - 1) / 2) * paso, g = grupo(this.raiz, x, 0.2, 0.2);
      const c = ['#3f8f9c', '#f0705c', '#f2b04c', '#8a6bbd'][i % 4];
      const geo = caja(1.9, 1, 1.7, 0.16); geo.translate(0, 0.5, 0);
      const cuerpo = malla(geo, mate(c), g), arriba = grupo(g);
      malla(caja(2.15, 0.2, 1.95, 0.09), mate('#fff1d6'), arriba, 0, 0.08, 0);
      const cartel = malla(new THREE.PlaneGeometry(1.8, 0.62), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: lienzo(900, 310, (k, w, h) => { k.fillStyle = '#fff8e8'; escribir(k, op, w / 2, h / 2, w * 0.92, 150, 2); }) }), arriba, 0, -0.4, 0.88);
      cartel.castShadow = false;
      const num = malla(new THREE.PlaneGeometry(1.1, 0.85), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }), g, 0, 0.45, 1.13); num.castShadow = false;
      malla(caja(1.1, 0.8, 0.2, 0.1), mate('#1f2656'), g, 0, 0.42, 1.0);
      const gente: Persona[] = [], fig = e.figuras[i];
      if (fig !== 'ella') gente.push(new Persona(ropa.el));
      if (fig !== 'el') gente.push(new Persona(ropa.ella));
      gente.forEach((p, k) => { p.raiz.position.set(gente.length > 1 ? (k ? 0.42 : -0.42) : 0, 0.18, 0); arriba.add(p.raiz); });
      let cono: Helado | undefined;
      if (e.tema === 'helado' && gente.length === 1) { cono = new Helado(i === e.correcta ? 3 : 1); cono.raiz.position.set(0.72, 0.85, 0.42); arriba.add(cono.raiz); }
      const brote = new Brote(14); arriba.add(brote.raiz); brote.raiz.position.y = 1.9;
      this.cols.push({ g, x, cuerpo, arriba, alto: 1, gente, num, n: -1, brote, cono });
    });
    this.raiz.add(this.confeti.raiz, this.foco.g);
  }

  actualizar(dt: number, t: number, fase: Fase, r: Veredicto | null, tm: number) {
    const max = Math.max(1, ...this.conteo), gana = this.e.correcta, lider = Math.max(0, ...this.conteo), verdad = fase === 3;
    this.cols.forEach((c, i) => {
      const v = this.conteo[i] ?? 0, arriba = v === lider && lider > 0;
      c.alto = seguir(c.alto, 1.95 + (v / Math.max(max, 3)) * 2.6 * (fase > 1 ? 1 : 0.7), 3, dt);
      c.cuerpo.scale.y = c.alto; c.arriba.position.y = c.alto;
      const premiada = (verdad && (gana === null ? arriba : i === gana)) || (fase === 2 && r === 'acierto' && i === gana);
      const ofendida = fase === 2 && r === 'fallo' && i === gana, apenada = fase === 2 && r === 'fallo' && arriba;
      // Empate: las torres empatadas se inclinan hasta chocar. Fallo: la más votada tiembla.
      const choca = fase === 2 && r === 'empate' && arriba ? Math.abs(Math.sin(tm * 2.6)) * 0.13 * Math.sign(c.x || 1) : 0;
      c.g.rotation.z = seguir(c.g.rotation.z, choca + (apenada ? Math.sin(t * 30) * 0.02 : 0), 14, dt);
      c.gente.forEach((p, k) => {
        p.pose = premiada ? 'celebrar' : apenada ? 'mirar' : fase === 2 && r === 'empate' && arriba ? 'manos' : fase > 1 ? 'mirar' : 'quieto';
        const otro = -Math.sign(c.x) * (Math.PI / 2 - 0.4);
        p.raiz.rotation.y = seguir(p.raiz.rotation.y, ofendida ? Math.PI * 0.86 : fase === 2 && r === 'empate' && arriba ? otro : 0, 6, dt);
        p.giroCabeza = verdad && !premiada && gana !== null && c.gente.length === 1 ? Math.sign((gana - i) || 0) * 0.8 : 0;
        p.actualizar(dt, t + i + k * 0.5);
      });
      if (c.cono) {
        const pierde = i !== gana && fase >= 2; c.cono.derretir((c.cono.raiz.userData.q = seguir(c.cono.raiz.userData.q ?? 0, pierde ? 1 : 0, 0.9, dt)));
        c.cono.raiz.scale.setScalar(seguir(c.cono.raiz.scale.x, verdad && i === gana ? 1.75 : 1.15, 4, dt)); c.cono.raiz.rotation.set(0, t * 0.6, Math.sin(t * 2 + i) * 0.06);
      }
      c.brote.activo = seguir(c.brote.activo, verdad && premiada ? 1 : 0, 2, dt); c.brote.actualizar(t + i);
      if (v !== c.n) {
        c.n = v;
        const mt = c.num.material as THREE.MeshBasicMaterial; mt.map?.dispose();
        mt.map = lienzo(256, 200, (q, w, h) => { q.fillStyle = '#ffe2a0'; escribir(q, String(v), w / 2, h / 2 + 6, w * 0.8, 160); }); mt.needsUpdate = true;
        c.num.scale.setScalar(1.35);
      }
      c.num.scale.setScalar(seguir(c.num.scale.x, 1, 7, dt));
    });
    this.confeti.activo = seguir(this.confeti.activo, (fase === 2 && r === 'acierto') || (verdad && this.e.tema === 'gala') ? 1 : 0, 2.5, dt); this.confeti.actualizar(dt, t);
    // El reflector busca: si la sala falló, apunta a quien votaron, duda y se va hasta la respuesta
    const cierta = gana === null ? 0 : this.cols[gana].x, votada = this.cols[Math.max(0, this.conteo.indexOf(lider))].x;
    const meta = fase === 1 ? Math.sin(t * 0.9) * 3.4 : fase === 2 && r === 'fallo' ? mezclar(votada, cierta, suave(tramo(tm, ritmo.en(0.5), 1.2))) : fase === 2 && r === 'empate' ? Math.sin(tm * 3) * 2.2 : cierta;
    this.focoX = seguir(this.focoX, meta, 6, dt); const col = this.cols.reduce((a, c) => (Math.abs(c.x - this.focoX) < Math.abs(a.x - this.focoX) ? c : a));
    this.foco.g.position.set(this.focoX, col.alto + 0.4, 0.2); this.foco.g.rotation.z = -this.focoX * 0.03; this.foco.fuerza(this.e.tema === 'mensaje' ? (fase > 1 ? 1 : 0.55) : 0);
  }
}

/** Carrito de helados, con los dos esperando el suyo. */
class Heladeria {
  raiz = new THREE.Group();
  private gente = [new Persona(vestidos('padel').el), new Persona(vestidos('padel').ella)];
  private conos = [new Helado(1), new Helado(3)];
  private ruedas: THREE.Mesh[] = [];
  private carro = grupo(this.raiz, 0, 0.3, -0.5);
  constructor() {
    const c = this.carro; mueble(2.7, 1.1, 1.2, '#fff1d6', c, 0, 0.95, 0, 0.14); mueble(2.8, 0.14, 1.3, '#5cc8d7', c, 0, 1.5, 0, 0.06); mueble(2.72, 0.22, 1.22, '#f0705c', c, 0, 0.62, 0, 0.05);
    for (const x of [-0.85, 0.85]) { const r = malla(new THREE.TorusGeometry(0.33, 0.07, 12, 30), mate('#26306b'), c, x, 0.36, 0.62); for (let i = 0; i < 4; i++) malla(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6), mate('#cfd6e2'), r).rotation.z = (i / 4) * Math.PI; this.ruedas.push(r); }
    for (const x of [-1.2, 1.2]) malla(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 10), mate('#fff6e4'), c, x, 2.3, 0);
    for (let i = 0; i < 8; i++) { const f = malla(caja(0.4, 0.09, 1.7, 0.04), mate(i % 2 ? '#fff6e4' : '#f0705c'), c, -1.4 + i * 0.4, 3.12, 0.12); f.rotation.x = 0.2; malla(esfera(0.2, 16), mate(i % 2 ? '#fff6e4' : '#f0705c'), c, -1.4 + i * 0.4, 2.94, 0.96).scale.set(1, 0.7, 0.35); }
    const cart = grupo(c, 0, 1.0, 0.63); malla(new THREE.PlaneGeometry(1.9, 0.6), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: lienzo(950, 300, (k, w, h) => { k.fillStyle = '#26306b'; escribir(k, 'Helados', w / 2, h / 2, w * 0.95, 200); }) }), cart).castShadow = false;
    this.gente.forEach((p, i) => { p.raiz.position.set(i ? 1.5 : -1.5, 0.3, 1.0); this.raiz.add(p.raiz); const h = this.conos[i]; this.raiz.add(h.raiz); });
  }
  actualizar(dt: number, t: number, tm: number) {
    // Llega rodando y frena
    const q = 1 - (1 - tramo(tm, 0.2, 1.8)) ** 3, x = -9 * (1 - q); this.carro.position.x = x; for (const r of this.ruedas) r.rotation.z = -x / 0.36; this.carro.rotation.z = -Math.sin(tramo(tm, 1.6, 0.7) * Math.PI) * 0.05;
    this.gente.forEach((p, i) => {
      const sale = rebote(tramo(tm, ritmo.en(0.72) + i * 0.6, 0.6)); this.conos[i].raiz.visible = sale > 0.01; this.conos[i].raiz.scale.setScalar(Math.max(0.001, sale * (i ? 1.5 : 1)));
      this.conos[i].raiz.position.set(i ? 0.72 : -0.78, 1.1 + Math.sin(t * 2 + i) * 0.03, 1.7);
      p.pose = tm < 2 ? 'saludar' : sale > 0.5 ? (i ? 'celebrar' : 'mirar') : 'quieto'; p.raiz.rotation.y = i ? -0.4 : 0.4; p.giroCabeza = !i && sale > 0.9 && tm > ritmo.en(0.72) + 1.4 ? 0.7 : 0; p.actualizar(dt, t + i);
    });
  }
}

/** Noche de gala: los dos disfrazados bajo un arco dorado de los años veinte. */
class Gala {
  raiz = new THREE.Group();
  private gente = [new Persona(DISFRACES.el), new Persona(DISFRACES.ella)];
  private rayos: THREE.Mesh[] = [];
  private confeti = new Confeti(120, 9, 7, ['#ffd166', '#f2c25c', '#fff1c4', '#e0a83c']);
  constructor(letrero?: [string, string]) {
    const oro = new THREE.MeshStandardMaterial({ color: '#e8b95a', roughness: 0.3, metalness: 0.45, emissive: '#c98a2c', emissiveIntensity: 0.35 }), noche = mate('#1b2458');
    for (const [r, h] of [[2.5, 0.3], [2.15, 0.52]]) { malla(new THREE.CylinderGeometry(r, r + 0.05, 0.26, 56), noche, this.raiz, 0, h, 0.3); const a = malla(new THREE.TorusGeometry(r + 0.01, 0.035, 8, 72), oro, this.raiz, 0, h + 0.12, 0.3); a.rotation.x = Math.PI / 2; }
    // Abanico dorado detrás, con el sol bajo el letrero
    const fondo = grupo(this.raiz, 0, 1.35, -1.3); malla(new THREE.CircleGeometry(2.55, 48, 0, Math.PI), noche, fondo, 0, 0, -0.06);
    for (let i = 0; i < 13; i++) { const a = (i / 12) * Math.PI, g = grupo(fondo); g.rotation.z = a - Math.PI / 2; const alto = i % 2 ? 1.35 : 1.75; this.rayos.push(malla(caja(i % 2 ? 0.05 : 0.09, alto, 0.05, 0.02), oro, g, 0, 0.72 + alto / 2, 0)); }
    for (const r of [0.66, 2.55]) malla(new THREE.TorusGeometry(r, 0.045, 10, 60, Math.PI), oro, fondo);
    for (const l of [-1, 1]) for (const k of [0, 1, 2]) malla(caja(0.16, 1.6 + k * 0.4, 0.16, 0.03), k === 1 ? oro : noche, this.raiz, l * (2.95 - k * 0.2), 0.55 + (1.6 + k * 0.4) / 2, -1.25);
    if (letrero) { const a = new Rotulo(3.2, 0.5, '#ffe2a0'), b = new Rotulo(4.6, 0.85, '#fff1d0'); a.poner(letrero[0]); b.poner(letrero[1]); a.malla.position.set(0, 4.95, -1.2); b.malla.position.set(0, 4.35, -1.2); this.raiz.add(a.malla, b.malla); }
    this.gente.forEach((p, i) => { p.raiz.position.set(i ? -0.66 : 0.66, 0.65, 0.85); p.raiz.scale.setScalar(1.4); this.raiz.add(p.raiz); }); this.raiz.add(this.confeti.raiz);
  }
  actualizar(dt: number, t: number, tm: number) {
    const posa = tm > ritmo.en(0.55);
    this.gente.forEach((p, i) => { p.pose = posa ? (Math.floor(t / 2.4) % 2 === i ? 'saludar' : 'quieto') : 'quieto'; p.raiz.rotation.y = seguir(p.raiz.rotation.y, posa ? (i ? 0.12 : -0.12) : i ? 0.45 : -0.45, 4, dt); p.giroCabeza = posa ? 0 : i ? 0.35 : -0.35; p.actualizar(dt, t + i * 1.3); });
    this.rayos.forEach((r, i) => { const q = rebote(tramo(tm, 0.5 + Math.abs(i - 6) * 0.09, 0.6)); r.scale.y = Math.max(0.001, q * (1 + Math.sin(t * 2 + i) * 0.03)); });
    this.confeti.activo = seguir(this.confeti.activo, tm > 1 ? 0.8 : 0, 2, dt); this.confeti.actualizar(dt, t);
  }
}

/** Un teléfono gigante en la oscuridad: alguien escribe, borra y vuelve a escribir. */
class Telefonote {
  raiz = new THREE.Group();
  private c: CanvasRenderingContext2D;
  private tx: THREE.CanvasTexture;
  private tel = grupo(this.raiz, 0, 3.5, 0);
  private antes = '';
  constructor() {
    malla(caja(3.3, 6.2, 0.36, 0.17), mate('#1b2458', { roughness: 0.35 }), this.tel);
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 1160; this.c = cv.getContext('2d')!; this.tx = new THREE.CanvasTexture(cv); this.tx.colorSpace = THREE.SRGBColorSpace; this.tx.anisotropy = 8;
    malla(new THREE.PlaneGeometry(3.0, 5.8), new THREE.MeshBasicMaterial({ map: this.tx, toneMapped: false }), this.tel, 0, 0, 0.19).castShadow = false; this.pintar('', false, 0);
  }
  private pintar(texto: string, enviado: boolean, cursor: number) {
    const k = this.c, w = 600, h = 1160, clave = texto + enviado + cursor; if (clave === this.antes) return; this.antes = clave;
    k.fillStyle = '#0f1740'; k.fillRect(0, 0, w, h); k.fillStyle = '#1c2760'; k.fillRect(0, 0, w, 150); k.fillStyle = '#ffd98a'; k.beginPath(); k.arc(88, 78, 40, 0, 7); k.fill();
    k.fillStyle = '#1b2458'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '52px Caprasimo'; k.fillText('?', 88, 82); k.fillStyle = '#fff1d0'; k.textAlign = 'left'; k.font = '40px Caprasimo'; k.fillText('Mensaje nuevo', 150, 80);
    if (enviado) { k.font = '54px Caprasimo'; const a = Math.min(470, k.measureText(texto).width + 70); k.fillStyle = '#ff9e7a'; k.beginPath(); k.roundRect(w - a - 34, 560, a, 118, 44); k.fill(); k.fillStyle = '#2a1520'; k.fillText(texto, w - a, 622); k.fillStyle = '#9fb0f0'; k.font = '600 30px "Figtree Variable"'; k.textAlign = 'right'; k.fillText('Enviado', w - 44, 712); }
    k.fillStyle = '#26337a'; k.beginPath(); k.roundRect(30, 1010, 430, 110, 55); k.fill(); k.fillStyle = enviado || !texto ? '#46549c' : '#ff9e7a'; k.beginPath(); k.arc(526, 1065, 52, 0, 7); k.fill(); k.fillStyle = '#fff6e4'; k.beginPath(); k.moveTo(508, 1042); k.lineTo(550, 1065); k.lineTo(508, 1088); k.closePath(); k.fill();
    if (!enviado) { k.textAlign = 'left'; k.font = '46px Caprasimo'; k.fillStyle = '#fff6e4'; k.fillText(texto, 66, 1067); if (cursor) k.fillRect(72 + k.measureText(texto).width, 1036, 5, 58); }
    this.tx.needsUpdate = true;
  }
  actualizar(_dt: number, t: number, tm: number) {
    this.tel.position.y = 3.5 + Math.sin(t * 0.8) * 0.07; this.tel.rotation.set(Math.sin(t * 0.5) * 0.02, Math.sin(t * 0.4) * 0.12, 0);
    const T = TEXTOS.tecleo, envio = Math.max(5, ritmo.en(0.94)), por = (envio - 1.2) / T.length, i = Math.min(T.length - 1, Math.floor(Math.max(0, tm - 0.8) / por)), q = (Math.max(0, tm - 0.8) - i * por) / por, s = T[i], ultimo = i === T.length - 1;
    const parte = ultimo ? limitar(q / 0.5) : q < 0.4 ? q / 0.4 : q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3;
    this.pintar(tm > envio ? T[T.length - 1] : s.slice(0, Math.round(s.length * parte)), tm > envio, Math.floor(tm * 2.2) % 2);
  }
}
