import './estilos.css';
import QRCode from 'qrcode';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FOTOS, HISTORIA, TITULO, type IdEscena } from '../contenido/historia';
import { Conexion } from '../compartido/conexion';
import type { Persona as Invitado, Vista } from '../compartido/protocolo';
import { COLORES, RE_SALA } from '../compartido/protocolo';
import { THREE, V, mezclar, seguir, suave } from './mundo/base';
import { Cielo, PALETAS, type Farol } from './mundo/cielo';
import { Luna } from './mundo/luna';
import { Luciernagas, Reacciones } from './mundo/gente';
import { DosIslas, Final, Libro, Tendedero, Votacion, xFoto, type Mundo } from './mundo/mundos';
import { Revelado } from './revelado';
import { Azoteas } from './mundo/aviones';
import { ViajeEnGlobo, xHito } from './mundo/globo';
import { ritmo } from './mundo/ritmo';
import { Sonido } from './sonido';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
document.title = `${TITULO} · Presentación`;

// ───────── Sala: se recuerda para que recargar no expulse a nadie ─────────
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const alAzar = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => LETRAS[b % LETRAS.length]).join('');
let sala = localStorage.getItem('sala') ?? '', llave = localStorage.getItem('llave') ?? '';
if (!RE_SALA.test(sala) || !llave || params.has('nueva')) {
  sala = alAzar(5); llave = alAzar(32);
  localStorage.setItem('sala', sala); localStorage.setItem('llave', llave); localStorage.removeItem('lugar');
  if (params.has('nueva')) history.replaceState(null, '', location.pathname);
}
const enlace = `${params.get('base') ?? location.origin}/?s=${sala}`;

// ───────── Guion ─────────
// `i` es la toma (lo que se ve) y `n` la posición: el guion puede partir una frase sin cambiar la animación
const PASOS = HISTORIA.flatMap((e) => e.momentos.map((m, n) => ({ e, m, n, i: m.plano ?? n })));
let paso = 0, tm = 0;
const actual = () => PASOS[paso];

// ───────── Mundo ─────────
// Las letras se dibujan en texturas: la fuente tiene que estar antes que el mundo
await Promise.all(['400 40px "Caprasimo"', '700 40px "Figtree Variable"', '600 40px "Figtree Variable"'].map((f) => document.fonts.load(f, 'áñ¿Aa')));
const lienzoEl = $<HTMLCanvasElement>('lienzo');
const calidad = params.get('calidad') === 'baja' ? 1 : Math.min(devicePixelRatio, 2);
const render = new THREE.WebGLRenderer({ canvas: lienzoEl, antialias: false, powerPreference: 'high-performance' });
render.setPixelRatio(calidad);
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFSoftShadowMap;
render.toneMapping = THREE.ACESFilmicToneMapping;
render.toneMappingExposure = 0.92;

const escena = new THREE.Scene();
const camara = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 400);
escena.add(camara);

const SITIO: Record<IdEscena, number> = { portada: 0, mundos: 90, qr: 90, puente: 90, mensajes: 180, recuerdos: 270, viaje: 360, encuesta: 450, final: 540 };
const CIELO: Record<IdEscena, keyof typeof PALETAS> = { portada: 'madrugada', mundos: 'manana', qr: 'manana', puente: 'tarde', mensajes: 'noche', recuerdos: 'ocaso', viaje: 'madrugada', encuesta: 'ocaso', final: 'noche' };

/** Luces cálidas de cada escena (como mucho dos). */
const FAROLES: Partial<Record<IdEscena, Farol[]>> = {
  portada: [[0, 2.6, 2.2, 14]],
  mundos: [[-9.6, 1.5, 1.6, 7], [6.9, 1.5, 1.2, 7]], qr: [[-9.6, 1.5, 1.6, 7], [6.9, 1.5, 1.2, 7]],
  puente: [[-2.6, 2.2, 1.9, 13], [2.6, 2.2, 1.9, 13]],
  mensajes: [[-6.2, 4.6, 2.2, 12], [6.2, 4.6, 2.2, 12]], viaje: [[0, 4.8, 3, 20]],
  recuerdos: [[0, 4.6, 2.4, 20]], encuesta: [[0, 5.6, 4.2, 26]], final: [[0, 4.2, 4.2, 30]],
};

interface Toma { pos: [number, number, number]; mira: [number, number, number]; luna: [number, number, number] }
/** Cámara y sitio de la Luna (x, y de -1 a 1 en pantalla, y tamaño) en cada momento. */
function tomaDe(e: IdEscena, i: number): Toma | undefined {
  switch (e) {
    case 'portada': return [
      { pos: [2.0, 12.0, 8.6], mira: [2.35, 0.9, -0.55], luna: [0.68, 0.3, 1.25] },
      { pos: [2.1, 9.4, 11.4], mira: [2.6, 1.5, 0], luna: [0.52, 0.12, 1.7] },
      { pos: [0, 6.4, 13.2], mira: [0, 1.5, -0.2], luna: [0.77, 0.42, 1.0] },
    ][i] as Toma;
    case 'mundos': return [
      { pos: [-5.4, 3.6, 12.8], mira: [-7.2, 1.5, 0], luna: [0.68, 0.2, 1.15] },
      { pos: [5.6, 3.6, 12.8], mira: [8.0, 1.7, 0], luna: [-0.68, 0.0, 1.15] },
      { pos: [0, 5.2, 27], mira: [0, 1.4, 0], luna: [0, 0.42, 1.2] },
    ][i] as Toma;
    case 'qr': return { pos: [-4.5, 5.6, 27], mira: [-4.5, 2.6, 0], luna: [0.76, 0.42, 1.0] };
    case 'puente': return [
      { pos: [0, 4.4, 19.5], mira: [0, 1.5, 0], luna: [-0.76, 0.42, 1.0] },
      { pos: [0, 3.0, 13.5], mira: [0, 1.4, 0.9], luna: [0.78, 0.45, 0.95] },
      { pos: [0.5, 2.2, 9.4], mira: [0, 1.45, 0.9], luna: [0.74, 0.42, 1.05] },
    ][i] as Toma;
    case 'recuerdos': { const x = xFoto(i); return { pos: [x + 0.1, 3.0, 9.4], mira: [x + 0.35, 2.85, 0], luna: [-0.77, 0.12, 0.95] }; }
    case 'mensajes': return [
      { pos: [0, 4.6, 17.5], mira: [0, 3.5, 0], luna: [0, 0.5, 1.15] },
      { pos: [0, 4.2, 18.5], mira: [0, 3.7, 0], luna: [0, 0.6, 0.95] },
      { pos: [0, 3.4, 17.5], mira: [0, 4.0, 0], luna: [0.8, 0.62, 0.9] },
    ][i] as Toma;
    case 'viaje': { const x = xHito(i); return { pos: [x + 0.2, 4.2, 18.5], mira: [x + 0.2, 3.1, 0], luna: [0.76, 0.5, 1.0] }; }
    case 'encuesta': return { pos: [0, 4.6, 19], mira: [0, 3.6, 0], luna: i % 2 ? [0.8, 0.3, 1.0] : [-0.8, 0.3, 1.0] };
    case 'final': return [
      { pos: [0, 3.6, 17], mira: [0, 3.9, 0], luna: [-0.78, 0.42, 1.0] },
      { pos: [2.6, 2.3, 9.8], mira: [0, 2.3, 0.4], luna: [0.74, 0.42, 1.0] },
      { pos: [0, 2.6, 21], mira: [0, 6.7, 0], luna: [0.74, -0.05, 1.15] },
    ][Math.min(i, 2)] as Toma;
  }
}

/** Si el guion tiene más momentos que tomas, se queda en la última. */
function toma(e: IdEscena, i: number): Toma { for (; i > 0; i--) { const k = tomaDe(e, i); if (k) return k; } return tomaDe(e, 0)!; }

const cielo = new Cielo(escena, [...new Set(Object.values(SITIO))], calidad > 1 ? 2048 : 1024);
const libro = new Libro(), islas = new DosIslas(), tendedero = new Tendedero(), votacion = new Votacion(), final = new Final(), azoteas = new Azoteas(), globo = new ViajeEnGlobo();
const MUNDOS: [Mundo, number, IdEscena[]][] = [
  [libro, SITIO.portada, ['portada']], [islas, SITIO.mundos, ['mundos', 'qr', 'puente']],
  [azoteas, SITIO.mensajes, ['mensajes']], [globo, SITIO.viaje, ['viaje']],
  [tendedero, SITIO.recuerdos, ['recuerdos']], [votacion, SITIO.encuesta, ['encuesta']], [final, SITIO.final, ['final']],
];
for (const [m, x] of MUNDOS) { m.raiz.position.x = x; escena.add(m.raiz); }
const luna = new Luna(); camara.add(luna.raiz);
const bichos = new Luciernagas(); escena.add(bichos.raiz);
const reacciones = new Reacciones(); camara.add(reacciones.raiz); reacciones.raiz.position.z = -8;

/** Contorno de corazón con puntos a la misma distancia, desde la punta de abajo, para que nadie quede encima de otro. */
const CORAZON = (() => {
  const p = Array.from({ length: 721 }, (_, k) => { const q = Math.PI + (k / 720) * Math.PI * 2; return [16 * Math.sin(q) ** 3, 13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q)]; });
  const largo = [0]; for (let k = 1; k < p.length; k++) largo.push(largo[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
  return Array.from({ length: 360 }, (_, k) => p[largo.findIndex((l) => l >= (k / 360) * largo[720])]);
})();
const luces = new Set<string>();
bichos.nido = (i, n, t, id) => {
  const { e: { id: e }, i: mom } = actual(), x0 = SITIO[e];
  // Reparte en filas centradas de `co` columnas
  const red = (co: number) => { const f = Math.floor(i / co), en = Math.min(co, n - f * co); return { c: (i % co) - (en - 1) / 2, f }; };
  switch (e) {
    case 'qr': { const co = n > 9 ? 4 : 3, { c, f } = red(co); return V(x0 - 1.3 + c * (co === 4 ? 1.75 : 2) + (f % 2) * 0.4, 5.1 - f * 1.05, 9); }
    case 'puente': { const { c, f } = red(4), z = mom === 2 ? 1.45 : 1.9; return V(x0 + c * z - (mom === 2 ? 0.6 : 0), 3.3 + f * 0.85, -0.6); }
    case 'recuerdos': { const { c, f } = red(8); return V(x0 + xFoto(mom) + 0.3 + c * 0.78, 1.02 - f * 0.5, 2.2); }
    case 'mensajes': { const { c, f } = red(7); return V(x0 + c * 1.6, 0.9 - f * 0.75, 4.5); }
    case 'viaje': { const a = (i / n) * 6.283 + t * 0.25, r = 1.9 + (i % 2) * 0.55; return V(x0 + globo.canasta.x + Math.cos(a) * r, globo.canasta.y - 0.15 + (i % 3) * 0.35, globo.canasta.z + Math.sin(a) * 1.3 + 0.4); }
    case 'encuesta': { const { c, f } = red(7); return V(x0 + c * 1.75, 1.0 - f * 0.7, 5.2); }
    case 'final': {
      // En el último momento, las luciérnagas de todos dibujan el corazón alrededor de la constelación
      if (mom === 3 || (mom === 2 && luces.has(id))) {
        const [x, y] = CORAZON[Math.floor((i / n) * CORAZON.length)];
        return V(x0 + x * 0.3, 12.1 + y * 0.285, -5.6);
      }
      const a = (i / n) * 6.283 + t * 0.12; return V(x0 + Math.cos(a) * 3.6, 2.1 + Math.sin(a * 2) * 0.4, 0.8 + Math.sin(a) * 1.8);
    }
    default: { const { c, f } = red(6); return V(x0 + c * 1.9, 5.2 + f, -1); }
  }
};

// ───────── Posproceso ─────────
const comp = new EffectComposer(render, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: calidad > 1 ? 4 : 2 }));
comp.setPixelRatio(calidad);
comp.addPass(new RenderPass(escena, camara));
const brillo = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.3, 0.6, 1.45); comp.addPass(brillo);
comp.addPass(new OutputPass());
function medir() {
  const w = innerWidth, h = innerHeight;
  render.setSize(w, h, false); comp.setSize(w, h);
  camara.aspect = w / h;
  // En pantallas más cuadradas se abre el ángulo para no cortar los lados
  const hor = Math.tan((34 * Math.PI) / 360) * Math.min(16 / 9, Math.max(1.5, 16 / 9));
  camara.fov = Math.max(34, (Math.atan(hor / camara.aspect) * 360) / Math.PI);
  camara.updateProjectionMatrix();
}
addEventListener('resize', medir); medir();

// ───────── Cámara ─────────
const cam = { p0: V(), m0: V(), p1: V(), m1: V(), pos: V(), mira: V(), t: 1, dur: 1, arco: 0 };
function volar(inmediato = false) {
  const { e, i } = actual(), k = toma(e.id, i), x = SITIO[e.id];
  cam.p0.copy(cam.pos); cam.m0.copy(cam.mira);
  cam.p1.set(...k.pos).x += x; cam.m1.set(...k.mira).x += x;
  const d = cam.p0.distanceTo(cam.p1);
  cam.dur = d > 40 ? 3.6 : 2.2; cam.arco = d > 40 ? 6 : 0; cam.t = inmediato ? 1 : 0;
}

// ───────── Avance ─────────
const sonido = new Sonido();
let subtitulos = localStorage.getItem('subtitulos') === '1', temporizador = 0, despierta = false;
let enCalma = false;
/** Mientras la Luna narra, los teléfonos se apagan casi del todo; al terminar se encienden. */
function calma(si: boolean) { enCalma = si; red.enviar({ t: 'calma', si }); }
let izquierdo = false, conteoPasos = 0, pasosEnviados = -1;
let conteoPuente = 0, progresoEnviado = -1;
let conteoAviones = 0, lado = 0, avionesEnviados = -1;
// Si la frase es larga, los teléfonos necesitan saber que la computadora sigue ahí
setInterval(() => { if (enCalma) calma(true); }, 10000);

function ir(n: number, o: { inmediato?: boolean; callado?: boolean } = {}) {
  n = Math.max(0, Math.min(PASOS.length - 1, n));
  const previo = actual(), antes = previo.e.id, otro = n !== paso;
  paso = n;
  const { e, m, n: lugar, i } = actual();
  // Dos momentos seguidos con la misma toma son una sola animación: no se reinicia
  const sigue = otro && antes === e.id && previo.i === i;
  if (!sigue) { tm = 0; ritmo.inicio = antes !== e.id ? 2.4 : 0.8; ritmo.dura = m.voz ? sonido.duracion(m.id, m.voz) : 0; }
  ritmo.fin = m.voz && !o.callado && sonido.activo ? -1 : 0;
  localStorage.setItem('lugar', m.id);
  if (e.id === 'recuerdos' && FOTOS[i].revelar === 'todos') revelado.empezar(i, gente); else revelado.terminar();
  if (e.id !== 'final' || i < 3) luces.clear();
  pintarLuces();
  calma(!!m.voz && !o.callado && sonido.activo && m.vista.tipo !== 'sala');
  if (!sigue && m.vista.tipo === 'pasos') { conteoPasos = 0; islas.caminata = null; mandarPasos(0, true); }
  if (!sigue && m.vista.tipo === 'aviones') { if (i === 0 || antes !== e.id) { conteoAviones = 0; azoteas.progreso = 0; } mandarAviones(true); }
  if (!sigue && m.vista.tipo === 'puente') { conteoPuente = 0; islas.progreso = 0; mandarPuente(true); }
  if (!sigue || o.inmediato) volar(o.inmediato);
  red.enviar({ t: 'vista', vista: m.vista });
  $('listo').classList.remove('ver');
  clearTimeout(temporizador);

  $('paso-n').textContent = String(paso + 1); $('paso-total').textContent = String(PASOS.length);
  // La lunita del contador crece de nueva a llena según lo que lleva la historia
  const fase = PASOS.length > 1 ? paso / (PASOS.length - 1) : 1, rx = Math.abs(1 - 2 * fase) * 9;
  $('paso-luz').setAttribute('d', `M12 3A9 9 0 0 1 12 21A${rx.toFixed(2)} 9 0 0 ${fase < 0.5 ? 0 : 1} 12 3Z`);

  const cartel = $('acto');
  cartel.classList.remove('ver');
  if (e.titulo && lugar === 0 && antes !== e.id) {
    setTimeout(() => {
      if (actual().e.id !== e.id) return;
      cartel.classList.toggle('der', toma(e.id, 0).luna[0] < 0);
      cartel.children[0].textContent = e.acto ?? ''; cartel.children[1].textContent = e.titulo!;
      cartel.classList.add('ver'); setTimeout(() => cartel.classList.remove('ver'), 4600);
    }, o.inmediato ? 0 : 1300);
  }
  $('qr').hidden = e.id !== 'qr';
  pintarSubtitulo();
  sonido.callar();
  if (m.voz && !o.callado) temporizador = window.setTimeout(decir, antes !== e.id ? 2300 : 700);
}
function decir() {
  const { m } = actual();
  if (m.voz) void sonido.hablar(m.id, m.voz, () => { $('listo').classList.add('ver'); ritmo.fin = 0; calma(false); });
}
function pintarSubtitulo() {
  const s = $('subtitulo'), v = actual().m.voz;
  s.hidden = !subtitulos || !v; s.textContent = v ?? '';
}
const siguiente = () => {
  if (!despierta) { despierta = true; sonido.activar(); }
  // Si la foto sigue empañada, el primer → la termina de limpiar y el segundo avanza
  if (revelado.pendiente && tm > 1) { revelado.completar(); return; }
  ir(paso + 1);
};

// ───────── Red ─────────
let gente: Invitado[] = [];
const aviso = (x: string | null) => { $('aviso').hidden = !x; $('aviso').textContent = x ?? ''; };
const red = new Conexion(sala, () => ({ t: 'hola', rol: 'anfitrion', llave }), (m) => {
  switch (m.t) {
    case 'gente': {
      const antes = new Set(gente.filter((p) => p.conectada).map((p) => p.id));
      gente = m.gente; bichos.poner(gente); revelado.cambioGente(gente); pintarLuces();
      const con = gente.filter((p) => p.conectada), listos = con.filter((p) => p.listo).length;
      con.forEach((p) => { if (!antes.has(p.id)) sonido.efecto('entrar', 120, (f) => f.entrar(p.color)); });
      $('qr-gente').textContent = !con.length ? 'Escanea para entrar'
        : listos === con.length ? (con.length === 1 ? '¡Ya está lista la primera persona!' : `¡Las ${con.length} personas están listas!`)
        : `${con.length} ${con.length === 1 ? 'conectada' : 'conectadas'}, ${listos} ${listos === 1 ? 'lista' : 'listas'}`;
      break;
    }
    case 'reaccion': reacciones.lanzar(m.r, Math.tan((camara.fov * Math.PI) / 360) * 8 * camara.aspect); bichos.brincar(m.id); sonido.efecto(m.r, 180, (f) => f.reaccion(m.r)); break;
    case 'toque': {
      bichos.brincar(m.id);
      const v = actual().m.vista.tipo, con = Math.max(1, gente.filter((p) => p.conectada).length);
      if (v === 'pasos') { conteoPasos += m.n; if ((islas.caminata ?? 0) < 1) sonido.efecto('paso', 170, (f) => f.paso(izquierdo = !izquierdo)); break; }
      if (v === 'globo') { globo.soplar((m.n / con) * 0.16); break; }
      if (v === 'aviones') {
        if (!m.n) break;
        sonido.efecto('avion', 150, (f) => f.avion(0.6)); azoteas.lanzar(lado++ % 2 ? 'ella' : 'el', COLORES[gente.find((p) => p.id === m.id)?.color ?? 0]);
        if (actual().i < 1) break;
        azoteas.progreso = Math.min(1, ++conteoAviones / Math.max(10, con * 5)); mandarAviones(); break;
      }
      if (v !== 'puente') break;
      conteoPuente += m.n;
      const antes = Math.floor(islas.progreso * 13);
      islas.progreso = Math.min(1, conteoPuente / metaPuente());
      const ahora = Math.floor(islas.progreso * 13);
      if (antes < 13) sonido.efecto('martillo', 110, (f) => f.martillo(islas.progreso, 0.6));
      if (ahora === 13 && antes < 13) sonido.efecto('logro', 1000, (f) => f.logro());
      else if (ahora > antes) sonido.campana(ahora, 0.16);
      mandarPuente(); break;
    }
    case 'borrar': revelado.trazo(m.id, m.pts); break;
    case 'cuadrito': revelado.listo(m.id, m.i); break;
    case 'luz': if (actual().m.vista.tipo === 'luces' && !luces.has(m.id)) { luces.add(m.id); bichos.brincar(m.id); sonido.campana(luces.size + 1, 0.16); pintarLuces(); } break;
    case 'mover': bichos.mover(m.id, m.x, m.y); break;
    case 'votos': {
      const antes = votacion.conteos[m.encuesta] ?? [], i = m.conteo.findIndex((n, k) => n > (antes[k] ?? 0));
      if (i >= 0) sonido.efecto('voto', 120, (f) => f.votar(i));
      votacion.conteos[m.encuesta] = m.conteo; break;
    }
    case 'deseos': {
      if (m.deseos.length) sonido.efecto('linterna', 400, (f) => f.linterna());
      final.ponerDeseos(m.deseos); break;
    }
    case 'rechazado': aviso(m.motivo + ' Abre esta página con ?nueva al final para crear otra sala.'); red.cerrar(); break;
  }
}, (ok) => {
  if (ok) { red.enviar({ t: 'calma', si: enCalma }); red.enviar({ t: 'vista', vista: actual().m.vista as Vista }); aviso(null); }
  else aviso('Sin conexión con los teléfonos. Reintentando… La presentación sigue funcionando.');
});
const revelado = new Revelado(tendedero, bichos, (mural) => red.enviar({ t: 'mural', mural }), (h) => sonido.campana(h, 0.14), () => sonido.fanfarria());
function pintarLuces() {
  const con = gente.filter((p) => p.conectada), n = con.filter((p) => luces.has(p.id)).length;
  final.luces = con.length ? n / con.length : null;
  $('luces').hidden = actual().m.vista.tipo !== 'luces';
  $('luces').querySelector('p')!.textContent = !con.length ? 'Levanten su teléfono' : n < con.length ? `${n} de ${con.length} luces encendidas` : '¡Todas las luces encendidas!';
}
const metaPuente = () => Math.max(20, gente.filter((p) => p.conectada).length * 22);
/** Cada toque es un pasito. Si nadie toca, llegan solos, solo que más despacio. */
function pasos() {
  if (actual().m.vista.tipo !== 'pasos') { islas.caminata = null; return; }
  const n = gente.filter((p) => p.conectada).length;
  if (!n) { islas.caminata = null; return; }
  islas.caminata = Math.min(1, conteoPasos / Math.max(16, n * 14) + Math.max(0, ritmo.fin - 2) / 18);
  mandarPasos(islas.caminata);
}
function mandarPasos(v: number, forzar = false) {
  const p = Math.round(v * 25) / 25;
  if (forzar || p !== pasosEnviados) { pasosEnviados = p; red.enviar({ t: 'puente', progreso: p }); }
}
function mandarAviones(forzar = false) {
  const p = Math.round(azoteas.progreso * 25) / 25;
  if (forzar || p !== avionesEnviados) { avionesEnviados = p; red.enviar({ t: 'puente', progreso: p }); }
}
function mandarPuente(forzar = false) {
  const p = Math.round(islas.progreso * 50) / 50;
  if (forzar || p !== progresoEnviado) { progresoEnviado = p; red.enviar({ t: 'puente', progreso: p }); }
}

// ───────── Teclado (y control remoto de presentaciones) ─────────
$('ayuda').innerHTML = `<div><h2>Controles</h2><dl>
<dt>→ o espacio</dt><dd>Siguiente momento</dd><dt>←</dt><dd>Momento anterior</dd><dt>R</dt><dd>Repetir la voz</dd>
<dt>S</dt><dd>Subtítulos</dd><dt>M</dt><dd>Música</dd><dt>Q</dt><dd>Mostrar u ocultar el QR</dd><dt>F</dt><dd>Pantalla completa</dd>
<dt>Inicio</dt><dd>Volver al principio</dd><dt>Mayús + X</dt><dd>Borrar votos y deseos de los ensayos</dd><dt>H</dt><dd>Esta ayuda</dd></dl></div>`;
addEventListener('keydown', (ev) => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const k = ev.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { ev.preventDefault(); if (!ev.repeat) siguiente(); return; }
  if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { ev.preventDefault(); if (!ev.repeat) { sonido.activar(); ir(paso - 1); } return; }
  switch (k.toLowerCase()) {
    case 'home': ir(0); break;
    case 'r': sonido.activar(); decir(); break;
    case 's': subtitulos = !subtitulos; localStorage.setItem('subtitulos', subtitulos ? '1' : '0'); pintarSubtitulo(); break;
    case 'm': sonido.musica = !sonido.musica; break;
    case 'q': $('qr').hidden = !$('qr').hidden; break;
    case 'f': document.fullscreenElement ? void document.exitFullscreen() : void document.documentElement.requestFullscreen(); break;
    case 'x': if (ev.shiftKey) { red.enviar({ t: 'reiniciar' }); aviso('Listo: se borraron los votos y los deseos.'); setTimeout(() => aviso(null), 2500); } break;
    case 'h': $('ayuda').hidden = !$('ayuda').hidden; break;
    case 'escape': $('ayuda').hidden = true; break;
  }
});
lienzoEl.addEventListener('click', siguiente);
let raton = 0;
addEventListener('mousemove', () => { document.body.classList.remove('quieto'); clearTimeout(raton); raton = window.setTimeout(() => document.body.classList.add('quieto'), 1800); });

// ───────── Bucle ─────────
let t = 0;
const lunaPos = { x: 0.68, y: 0.42, s: 1.25 };
function avanzar(dt: number) {
  t += dt; tm += dt; if (ritmo.fin >= 0) ritmo.fin += dt;
  const { e, i } = actual(), k = toma(e.id, i), centro = SITIO[e.id];

  cam.t = Math.min(1, cam.t + dt / cam.dur);
  const q = suave(cam.t);
  cam.pos.lerpVectors(cam.p0, cam.p1, q); cam.pos.y += Math.sin(q * Math.PI) * cam.arco; cam.pos.z += Math.sin(q * Math.PI) * cam.arco * 1.2;
  cam.mira.lerpVectors(cam.m0, cam.m1, q);
  camara.position.copy(cam.pos).add(V(Math.sin(t * 0.21) * 0.16, Math.sin(t * 0.29) * 0.1, 0));
  camara.lookAt(cam.mira);

  pasos(); revelado.actualizar(dt, sonido.hablando || tm < 2.5);
  // Solo se dibujan los mundos cercanos a la cámara
  for (const [m, x, ids] of MUNDOS) {
    m.raiz.visible = Math.abs(x - cam.pos.x) < 62;
    if (m.raiz.visible || ids.includes(e.id)) m.actualizar(dt, t, e.id, i, tm);
  }
  cielo.actualizar(dt, t, PALETAS[CIELO[e.id]], camara.position, Math.abs(cam.pos.x - centro) < 45 ? (e.id === 'recuerdos' || e.id === 'viaje' ? cam.mira.x : centro) : cam.pos.x,
    lunaPos.x, FAROLES[e.id] ?? [], e.id === 'recuerdos' || e.id === 'viaje' ? cam.m1.x : centro, innerHeight * calidad);

  const prof = 6, hh = Math.tan((camara.fov * Math.PI) / 360) * prof, hw = hh * camara.aspect;
  lunaPos.x = seguir(lunaPos.x, k.luna[0], 2.2, dt); lunaPos.y = seguir(lunaPos.y, k.luna[1], 2.2, dt); lunaPos.s = seguir(lunaPos.s, k.luna[2], 2.2, dt);
  luna.raiz.position.set(lunaPos.x * hw, lunaPos.y * hh, -prof);
  luna.raiz.scale.setScalar(lunaPos.s * 0.82);
  luna.brillo = e.id === 'final' || e.id === 'mensajes' ? 0.75 : 0.42;
  luna.dormida = e.id === 'portada' && i === 0;
  luna.caida = lunaPos.x > 0.3 ? -1 : 1;
  luna.boca = sonido.nivel();
  const alCentro = -Math.sign(Math.abs(k.luna[0]) < 0.1 ? 0 : k.luna[0]);
  const miraPublico = sonido.hablando && t % 7 < 4.5;
  luna.mirada.x = seguir(luna.mirada.x, luna.dormida ? 0 : alCentro * (miraPublico ? 0.25 : 1), 4, dt);
  luna.mirada.y = seguir(luna.mirada.y, luna.dormida ? 0 : miraPublico ? 0 : -0.5, 4, dt);
  luna.actualizar(dt, t);

  bichos.tam = e.id === 'final' && i >= 2 ? 1.5 : e.id === 'recuerdos' ? 0.62 : 1;
  bichos.alcance.set(...(({ qr: [2.4, 1.6, 0], puente: [2.4, 1.1, 0], mensajes: [1.6, 0.6, 0], recuerdos: [0.5, 0.3, 0], viaje: [1.3, 0.9, 0], encuesta: [1.6, 0.7, 0], final: i >= 2 ? [0.9, 0.9, 0] : [2.6, 1.3, 0] } as Record<string, [number, number, number]>)[e.id] ?? [1.5, 1, 0]));
  bichos.actualizar(dt, t, e.id !== 'portada', e.id !== 'recuerdos' && (e.id !== 'final' || i >= 2) && e.id !== 'viaje' && !(e.id === 'puente' && i === 2));
  reacciones.actualizar(dt, t, Math.tan((camara.fov * Math.PI) / 360) * 8);
  brillo.strength = mezclar(brillo.strength, e.id === 'final' || e.id === 'mensajes' ? 0.42 : 0.34, 1 - Math.exp(-2 * dt));
}

$('qr-img').innerHTML = await QRCode.toString(enlace, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1a2150', light: '#0000' } });
$('qr-url').textContent = enlace.replace(/^https?:\/\//, '');
if (/^https?:\/\/(localhost|127\.)/.test(enlace)) $('qr-url').textContent = 'Esta copia es local: los teléfonos no pueden abrirla. Mira docs/presentar.md';
void sonido.cargar();
const guardado = PASOS.findIndex((p) => p.m.id === (params.get('ir') ?? localStorage.getItem('lugar')));
ir(Math.max(0, guardado), { inmediato: true, callado: true });
if (paso > 0) despierta = false;
volar(true);
avanzar(30); tm = 0; // asienta colores y posiciones antes del primer cuadro

if (params.has('manual')) {
  // Para pruebas: el reloj lo mueve quien prueba, no la pantalla
  (window as any).__pres = { ir, avanzar, dibujar: () => comp.render(), bichos, calma, revelado, luces, final, reacciones, camara, brillo, comp, pasos: PASOS.map((p) => p.m.id), islas, azoteas, globo, votacion, ritmo, estado: () => ({ paso, tm, gente, conteos: votacion.conteos, progreso: islas.progreso }), render, sonido };
} else {
  let ultimo = performance.now();
  render.setAnimationLoop((ahora) => { avanzar(Math.min(0.05, (ahora - ultimo) / 1000)); ultimo = ahora; comp.render(); });
}
