import './estilos.css';
import QRCode from 'qrcode';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ENCUESTAS, FOTOS, HISTORIA, LINEAS, TITULO, suena, type IdEscena } from '../contenido/historia';
import { Conexion } from '../compartido/conexion';
import type { Persona as Invitado, Precarga, Vista } from '../compartido/protocolo';
import { COLORES, RE_SALA } from '../compartido/protocolo';
import { THREE, V, mezclar, seguir, suave, tramo } from './mundo/base';
import { Cielo, PALETAS, type Farol } from './mundo/cielo';
import { Luna } from './mundo/luna';
import { Luciernagas, Reacciones } from './mundo/gente';
import { DosIslas, Final, Libro, Tendedero, xFoto, type Mundo } from './mundo/mundos';
import { Revelado } from './revelado';
import { Azoteas } from './mundo/aviones';
import { ViajeEnGlobo, xHito } from './mundo/globo';
import { ritmo } from './mundo/ritmo';
import { Votacion } from './mundo/votacion';
import { Cancha } from './mundo/cancha';
import { Familia, Pool } from './mundo/mesas';
import { Gimnasio } from './mundo/gimnasio';
import { Gracias } from './mundo/gracias';
import { Tomates } from './mundo/lanzados';
import { Rotos } from './rotos';
import { Arena } from './mundo/arena';
import { Dibujos } from './mundo/dibujos';
import { Heraldo, IRRUPCION } from './mundo/heraldo';
import { Equipo } from './equipo';
import { Juegos, segundosDe } from './juegos';
import { Pantallas } from './pantallas';
import { golpeDe, temaDe } from './banda';
import { Sonido } from './sonido';
import { Subtitulos, estimar } from './subtitulos';
import { abrirTelon, bajarTodo, calentar } from './precarga';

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
/** Lo que se dice en este momento: su frase o, tras una votación, la que toca según el resultado. */
let dicho: { id: string; voz?: string } = PASOS[0].m;

// ───────── Mundo ─────────
// Las letras se dibujan en texturas: la fuente tiene que estar antes que el mundo
await Promise.all(['400 40px "Caprasimo"', '700 40px "Figtree Variable"', '600 40px "Figtree Variable"'].map((f) => document.fonts.load(f, 'áñ¿Aa')));
const sonido = new Sonido();
await bajarTodo(sonido);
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

const SITIO: Record<IdEscena, number> = { aviso: 0, portada: 0, mundos: 90, qr: 90, puente: 90, cancha: 180, encuesta: 270, mensajes: 360, pool: 450, familia: 540, gimnasio: 630, viaje: 720, recuerdos: 810, gracias: 900, final: 990, juego: 1080 };
function cieloDe(e: IdEscena, i: number): keyof typeof PALETAS {
  if (e === 'encuesta') { const k = ENCUESTAS[i >> 2]?.tema; return k === 'mensaje' ? (i % 4 === 3 ? 'noche' : 'misterio') : k === 'helado' ? 'tarde' : k === 'gala' ? 'gala' : 'ocaso'; }
  if (e === 'cancha') return i === 2 || i === 3 ? 'ocaso' : i === 4 || i === 5 ? 'noche' : 'tarde';
  if (e === 'familia') return i === 2 ? 'tarde' : 'misterio';
  if (e === 'gracias') return i < 3 ? 'misterio' : 'noche';
  return ({ aviso: 'madrugada', portada: 'madrugada', mundos: 'manana', qr: 'manana', puente: 'tarde', mensajes: 'noche', pool: 'noche', gimnasio: 'manana', recuerdos: 'ocaso', viaje: 'madrugada', juego: 'gala', final: 'noche' } as const)[e];
}

/** Luces cálidas de cada escena (como mucho dos). */
const FAROLES: Partial<Record<IdEscena, Farol[]>> = {
  portada: [[0, 2.6, 2.2, 14]],
  mundos: [[-9.6, 1.5, 1.6, 7], [6.9, 1.5, 1.2, 7]], qr: [[-9.6, 1.5, 1.6, 7], [6.9, 1.5, 1.2, 7]],
  puente: [[-2.6, 2.2, 1.9, 13], [2.6, 2.2, 1.9, 13]],
  mensajes: [[-6.2, 4.6, 2.2, 12], [6.2, 4.6, 2.2, 12]], viaje: [[0, 4.8, 3, 20]],
  recuerdos: [[0, 4.6, 2.4, 20]], encuesta: [[0, 5.6, 4.2, 26]], cancha: [[-4, 5.4, 1.5, 26], [4, 5.4, 1.5, 20]],
  pool: [[0, 3.4, 0.3, 24]], familia: [[-3.5, 3.6, 2.6, 14], [4.4, 3.4, 2.4, 20]], gimnasio: [[0, 3.6, 2.4, 22]], gracias: [[0, 4.9, 0.6, 24], [0, 3.2, 4, 12]], juego: [[-4, 5.6, 3.6, 26], [4, 5.6, 3.6, 26]], final: [[0, 4.2, 4.2, 30]],
};

type P3 = [number, number, number];
interface Encuadre { pos: P3; mira: P3 }
interface Toma extends Encuadre {
  luna: P3;
  /** La cámara sigue moviéndose hasta aquí mientras dura la frase. */
  hasta?: Encuadre;
  /** Cambia de plano cada `cada` segundos entre estos encuadres; al callar la voz se queda en el primero. */
  cortes?: Encuadre[]; cada?: number;
  /** Entra con un corte seco en vez de volar. */
  seco?: boolean;
  /** Franjas negras de cine. */
  cine?: boolean;
}
/** Cámara y sitio de la Luna (x, y de -1 a 1 en pantalla, y tamaño) en cada momento. */
function tomaDe(e: IdEscena, i: number): Toma | undefined {
  switch (e) {
    case 'aviso': return { pos: [2.0, 13.0, 10], mira: [2.2, 8, -4], luna: [1.6, 0.9, 0.6] };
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
    case 'encuesta': {
      const k = i >> 2, lado = k % 2 ? 0.8 : -0.8, tema = ENCUESTAS[k]?.tema, dz = (ENCUESTAS[k]?.opciones.length ?? 3) < 3 ? -3 : 0;
      return [
        tema === 'mensaje' ? { pos: [2.6, 3.4, 13.5], mira: [0.6, 3.5, 0], hasta: { pos: [0.3, 3.4, 11.4], mira: [0.1, 3.4, 0] }, luna: [0.8, 0.5, 0.7], cine: true, seco: true }
          : tema === 'gala' ? { pos: [0.6, 2.9, 12], mira: [-1.2, 2.75, 0], hasta: { pos: [0.1, 2.5, 9], mira: [-1.25, 2.5, 0] }, luna: [0.84, 0.3, 0.7], seco: true }
          : { pos: [-1.5, 3.0, 12.5], mira: [0, 2.7, 0], hasta: { pos: [0.6, 2.9, 10.2], mira: [0.2, 2.6, 0] }, luna: [0.74, 0.45, 0.95], seco: true },
        { pos: [0, 4.7, 19 + dz], mira: [0, 4.1, 0], luna: [lado, 0.3, 1.0] },
        { pos: [0, 4.9, 18 + dz], mira: [0, 4.2, 0], hasta: { pos: [0, 4.8, 17 + dz], mira: [0, 4.2, 0] }, luna: [lado, 0.36, 1.1] },
        { pos: [0, 4.7, 18.6 + dz], mira: [0, 4.15, 0], luna: [lado, 0.3, 1.05] },
      ][i % 4] as Toma;
    }
    case 'cancha': return [
      { pos: [-10, 1.5, 9], mira: [-2, 1.2, 0], hasta: { pos: [-1.5, 3.4, 13.4], mira: [0, 1.7, 0] }, luna: [0.76, 0.52, 0.95], cine: true },
      { pos: [0, 4.0, 14], mira: [0, 1.75, 0], luna: [0.8, 0.52, 0.95] },
      { pos: [2.6, 1.5, 6.2], mira: [-2.4, 1.5, 0], hasta: { pos: [1.9, 1.95, 0.9], mira: [-2.7, 1.55, 0] }, luna: [0.8, 0.55, 0.75], cine: true, seco: true },
      { pos: [0, 4.4, 14], mira: [0, 2.0, 0], hasta: { pos: [3.4, 2.5, 2.4], mira: [-2.4, 1.6, 0] }, luna: [0.76, 0.42, 1.0], seco: true },
      { pos: [0, 4.6, 14.5], mira: [0, 1.6, 0], hasta: { pos: [0, 7.5, 21], mira: [0, 1.6, 0] }, luna: [0.76, 0.5, 0.9] },
      { pos: [0, 4.6, 14.5], mira: [0, 2.6, 0], luna: [0, 0.12, 2.3] },
      { pos: [0, 4.0, 14], mira: [0, 1.75, 0], luna: [0.8, 0.52, 0.95], cada: 1.7, seco: true, cortes: [
        { pos: [0, 4.0, 14], mira: [0, 1.75, 0] }, { pos: [-1.2, 1.5, 5.4], mira: [-4.2, 1.3, 0.6] }, { pos: [-6.2, 2.7, 2.8], mira: [3, 1.0, -0.4] }, { pos: [1.4, 1.1, 4.7], mira: [-3.6, 1.6, -0.5] }, { pos: [0, 9.5, 5], mira: [0, 0.4, 0] },
      ] },
    ][i] as Toma;
    case 'pool': return { pos: [-3.1, 1.75, 2.1], mira: [0.6, 1.1, 0], hasta: { pos: [0.4, 3.5, 8.8], mira: [0, 1.55, 0] }, luna: [0.76, 0.46, 0.95], cine: true };
    case 'familia': return [
      { pos: [-1, 8.6, 17], mira: [0, 1.4, 0], hasta: { pos: [-3, 4.4, 12.5], mira: [-1, 1.5, 0] }, luna: [0.78, 0.5, 0.95], cine: true },
      { pos: [-7.4, 2.2, 4.6], mira: [-3.0, 1.7, -0.4], hasta: { pos: [1.0, 2.7, 9.2], mira: [1.5, 1.75, -0.4] }, luna: [-0.8, 0.5, 0.8], cine: true, seco: true },
      { pos: [0, 3.9, 14.2], mira: [-0.4, 1.9, 0], luna: [0.78, 0.5, 1.0] },
    ][i] as Toma;
    case 'gimnasio': return [
      { pos: [0.4, 0.9, 5.6], mira: [0, 0.6, 1.5], hasta: { pos: [0, 2.2, 9.6], mira: [0, 1.75, 0] }, luna: [0.78, 0.5, 0.95], cine: true },
      { pos: [0, 2.7, 10.6], mira: [0, 2.0, 0], luna: [-0.8, 0.45, 0.95] },
      { pos: [-2.6, 1.9, 8.8], mira: [0, 1.9, 0], hasta: { pos: [2.0, 2.4, 9.8], mira: [0, 2.0, 0] }, luna: [0.8, 0.45, 0.95] },
    ][i] as Toma;
    case 'gracias': return [
      { pos: [0, 3.4, 9.6], mira: [0, 3.0, -2.9], hasta: { pos: [0, 3.2, 6.4], mira: [0, 3.05, -2.9] }, luna: [0.8, 0.45, 0.8], cine: true, seco: true },
      { pos: [-3.0, 3.5, 2.6], mira: [-2.3, 3.4, -2.9], hasta: { pos: [2.6, 3.3, 3.6], mira: [1.3, 3.1, -2.9] }, luna: [0.82, 0.55, 0.7], cine: true },
      { pos: [0, 2.6, 10], mira: [0, 1.8, 0], hasta: { pos: [0, 2.0, 7.0], mira: [0, 1.6, 0] }, luna: [0.8, 0.45, 0.85], seco: true },
      { pos: [-2.2, 2.2, 7.6], mira: [0, 1.8, 0], hasta: { pos: [0.6, 2.4, 8.4], mira: [0, 1.9, 0] }, luna: [0.8, 0.45, 0.95] },
      { pos: [0, 3.4, 13], mira: [0, 3.6, 0], luna: [-0.8, 0.45, 0.95] },
      { pos: [0, 3.0, 12], mira: [0, 3.5, 0], hasta: { pos: [0, 3.0, 13.8], mira: [0, 3.8, 0] }, luna: [0.8, 0.4, 0.95] },
    ][i] as Toma;
    case 'juego': return [
      { pos: [-0.9, 4.4, 20.5], mira: [-0.9, 3.7, 0], luna: [-0.82, 0.62, 0.6] },
      { pos: [-1, 4.0, 19], mira: [-1, 3.5, 0], luna: [-0.82, 0.62, 0.6] },
      { pos: [-0.9, 4.4, 20.5], mira: [-0.9, 3.7, 0], luna: [-0.82, 0.62, 0.6] },
      { pos: [-1, 4.0, 19], mira: [-1, 3.5, 0], luna: [-0.82, 0.62, 0.6] },
      { pos: [-6, 2.0, 12], mira: [0, 3.0, 0], hasta: { pos: [-1, 4.0, 19], mira: [-1, 3.7, 0] }, luna: [-0.82, 0.62, 0.6], seco: true },
      { pos: [-1, 4.0, 19], mira: [-1, 3.7, 0], luna: [-0.82, 0.62, 0.6] },
    ][i > 5 ? 0 : i] as Toma;
    case 'final': return [
      { pos: [0, 3.6, 17], mira: [0, 3.9, 0], luna: [-0.78, 0.42, 1.0] },
      { pos: [2.6, 2.3, 9.8], mira: [0, 2.3, 0.4], luna: [0.74, 0.42, 1.0] },
      { pos: [0, 2.6, 21], mira: [0, 6.7, 0], luna: [0.74, -0.05, 1.15] },
      { pos: [0, 2.6, 21], mira: [0, 6.7, 0], luna: [0.74, -0.05, 1.15] },
      { pos: [0, 2.6, 21], mira: [0, 6.7, 0], luna: [0.74, -0.05, 1.15] },
      { pos: [0.4, 2.0, 7.4], mira: [0, 1.75, 0.6], luna: [0.62, 0.4, 1.3], seco: true },
    ][Math.min(i, 5)] as Toma;
  }
}

/** Si el guion tiene más momentos que tomas, se queda en la última. */
function toma(e: IdEscena, i: number): Toma { for (; i > 0; i--) { const k = tomaDe(e, i); if (k) return k; } return tomaDe(e, 0)!; }

/** Con el Heraldo en escena se abre el plano: él va a la izquierda y el marcador a la derecha. */
const PUENTE_JUEGO: Toma = { pos: [1.4, 5.0, 24], mira: [1.4, 1.2, 0], luna: [-0.84, 0.62, 0.6] };
const encuadre = () => { const { e, i, m } = actual(); return e.id === 'puente' && m.id.startsWith('juego-') ? PUENTE_JUEGO : toma(e.id, i); };

const cielo = new Cielo(escena, [...new Set(Object.values(SITIO))], calidad > 1 ? 2048 : 1024);
const libro = new Libro(), islas = new DosIslas(), tendedero = new Tendedero(), votacion = new Votacion(), final = new Final(), azoteas = new Azoteas(), globo = new ViajeEnGlobo();
const cancha = new Cancha(), pool = new Pool(), familia = new Familia(), gimnasio = new Gimnasio(), gracias = new Gracias(), arena = new Arena(), pantallas = new Pantallas();
const MUNDOS: [Mundo, number, IdEscena[]][] = [
  [libro, SITIO.portada, ['aviso', 'portada']], [cancha, SITIO.cancha, ['cancha']], [pool, SITIO.pool, ['pool']], [familia, SITIO.familia, ['familia']], [gimnasio, SITIO.gimnasio, ['gimnasio']], [gracias, SITIO.gracias, ['gracias']], [arena, SITIO.juego, ['juego']], [islas, SITIO.mundos, ['mundos', 'qr', 'puente']],
  [azoteas, SITIO.mensajes, ['mensajes']], [globo, SITIO.viaje, ['viaje']],
  [tendedero, SITIO.recuerdos, ['recuerdos']], [votacion, SITIO.encuesta, ['encuesta']], [final, SITIO.final, ['final']],
];
for (const [m, x] of MUNDOS) { m.raiz.position.x = x; escena.add(m.raiz); }
const luna = new Luna(); camara.add(luna.raiz);
const bichos = new Luciernagas(); escena.add(bichos.raiz);
const reacciones = new Reacciones(); camara.add(reacciones.raiz); reacciones.raiz.position.z = -8;
const tomates = new Tomates(luna); camara.add(tomates.raiz);
const rotos = new Rotos();
const dibujos = new Dibujos(); camara.add(dibujos.raiz); dibujos.raiz.position.z = -8;
const heraldo = new Heraldo(); camara.add(heraldo.raiz); heraldo.raiz.position.z = -8; camara.add(heraldo.telon);
heraldo.alCruzar = () => sonido.golpe('viento'); heraldo.alCaer = () => { sonido.silencio = false; sonido.golpe('impacto'); };
const dice = new Subtitulos($('bocadillo'));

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
    case 'cancha': { const { c, f } = red(8); return V(x0 + c * 1.5, 0.45 - f * 0.6, 5.6); }
    case 'pool': { const { c, f } = red(8); return V(x0 + c * 1.35, 4.5 + f * 0.7, -2.6); }
    case 'familia': { const { c, f } = red(9); return V(x0 + c * 1.6, 4.3 + f * 0.75, -2.0); }
    case 'gimnasio': { const { c, f } = red(8); return V(x0 + c * 1.2, 0.3 - f * 0.55, 4.6); }
    case 'gracias': { const a = (i / n) * Math.PI, r = 4.6 + (i % 2) * 0.7; return mom < 2 ? V(x0 + (i - (n - 1) / 2) * 1.1, 0.9, 0.6) : V(x0 + Math.cos(a) * r, 0.9 + Math.sin(a) * 2.6, -1.2); }
    case 'juego': { const p = arena.sitio(id); return p ? V(x0 + p.x, p.y, p.z) : V(x0, 1, 2); }
    case 'mensajes': { const { c, f } = red(7); return V(x0 + c * 1.6, 0.9 - f * 0.75, 4.5); }
    case 'viaje': { const a = (i / n) * 6.283 + t * 0.25, r = 1.9 + (i % 2) * 0.55; return V(x0 + globo.canasta.x + Math.cos(a) * r, globo.canasta.y - 0.15 + (i % 3) * 0.35, globo.canasta.z + Math.sin(a) * 1.3 + 0.4); }
    case 'encuesta': { const { c, f } = red(7); return V(x0 + c * 1.75, 1.0 - f * 0.7, 5.2); }
    case 'final': {
      // En el último momento, las luciérnagas de todos dibujan el corazón alrededor de la constelación
      if (mom === 3 || mom === 4 || (mom === 2 && luces.has(id))) {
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
let corteN = 0;
const cam = { p0: V(), m0: V(), p1: V(), m1: V(), pos: V(), mira: V(), t: 1, dur: 1, arco: 0 };
function volar(inmediato = false) {
  const { e, i } = actual(), k = encuadre(), x = SITIO[e.id]; corteN = 0;
  cam.p0.copy(cam.pos); cam.m0.copy(cam.mira);
  cam.p1.set(...k.pos).x += x; cam.m1.set(...k.mira).x += x;
  const d = cam.p0.distanceTo(cam.p1);
  cam.dur = d > 40 ? 3.6 : 2.2; cam.arco = d > 40 ? 6 : 0; cam.t = inmediato ? 1 : 0;
}

// ───────── Avance ─────────
let subtitulos = localStorage.getItem('subtitulos') === '1', temporizador = 0, reloj = 0, despierta = false;
let enCalma = false;
/** Mientras la Luna narra, los teléfonos se apagan casi del todo; al terminar se encienden. */
function calma(si: boolean) { enCalma = si; red.enviar({ t: 'calma', si }); }
let izquierdo = false, conteoPasos = 0, pasosEnviados = -1;
let rayos = 0, lado = 0;
const equipo = new Equipo(); let avanceEnviado = '';
/** Todos los juegos de equipo avanzan igual: según el esfuerzo promedio de quienes están conectados. */
const enEquipo = () => { const { m: { vista: v }, i } = actual(); return v.tipo === 'toques' || v.tipo === 'globo' || (v.tipo === 'aviones' && i > 0) || (v.tipo === 'puente' && !v.juego); };
const juegos = new Juegos('puntos-' + sala, HISTORIA.flatMap((x) => x.momentos).filter((x) => segundosDe(x.vista)).map((x) => x.vista.tipo));
const esJuego = (id = dicho.id) => id.startsWith('juego-');
/** Las dinámicas de la Luna suman hasta que se anuncia quién ganó; después, el total ya no se mueve. */
const PODIO = PASOS.findIndex(({ m: { vista: v } }) => v.tipo === 'tabla' && v.final);
const daPuntos = () => (PODIO < 0 || paso < PODIO) && !esJuego(actual().m.id) && actual().m.vista.tipo !== 'encuesta';
let marcadorEn = 0, revelo = false;
// Si la frase es larga, los teléfonos necesitan saber que la computadora sigue ahí
setInterval(() => { if (enCalma) calma(true); }, 10000);

function ir(n: number, o: { inmediato?: boolean; callado?: boolean } = {}) {
  n = Math.max(0, Math.min(PASOS.length - 1, n));
  const previo = actual(), antes = previo.e.id, otro = n !== paso, hacia = n < paso ? -1 : 1;
  // Al cerrar una votación se fija el resultado; si nadie votó, no hay a qué reaccionar
  let r = PASOS[n].m.reaccion ? votacion.cerrar(ENCUESTAS[PASOS[n].i >> 2].id) : null;
  while (PASOS[n].m.reaccion && !r) { n += hacia; r = null; }
  paso = n;
  const { e, m, n: lugar, i } = actual();
  juegos.cerrar();
  dicho = m.reaccion && r ? m.reaccion[r] : m.fallo && !juegos.exito ? m.fallo : m;
  // El Heraldo entra interrumpiendo, salvo que ya estuviera en pantalla
  const irrumpe = otro && !o.inmediato && esJuego(m.id) && !esJuego(previo.m.id);
  // Dos momentos seguidos con la misma toma son una sola animación: no se reinicia
  const sigue = otro && antes === e.id && previo.i === i;
  if (!sigue) { tm = 0; ritmo.inicio = irrumpe ? IRRUPCION.voz : antes !== e.id ? 2.4 : 0.8; ritmo.inicio += m.espera ?? 0; ritmo.dura = dicho.voz ? sonido.duracion(dicho.id, dicho.voz) : 0; }
  ritmo.fin = dicho.voz && !o.callado && sonido.activo ? -1 : 0;
  const aparta = irrumpe ? Math.max(3, Math.min(4.4, IRRUPCION.voz + ritmo.dura - 0.3)) : 0;
  if (irrumpe) heraldo.irrumpir(aparta);
  sonido.silencio = irrumpe;
  if (esJuego()) dice.poner(dicho.voz ?? '', sonido.palabras(dicho.id, dicho.voz ?? '') ?? estimar(dicho.voz ?? '', sonido.duracion(dicho.id, dicho.voz ?? '')), irrumpe ? IRRUPCION.cae - IRRUPCION.voz : 0);
  localStorage.setItem('lugar', m.id);
  if (e.id === 'recuerdos' && FOTOS[i].revelar === 'todos') revelado.empezar(i, gente); else revelado.terminar();
  if (e.id !== 'final' || i < 3) luces.clear();
  pintarLuces();
  calma(!!dicho.voz && !o.callado && sonido.activo && m.vista.tipo !== 'sala');
  bichos.fijas = m.vista.tipo === 'encuesta'; pintarLados();
  if (!sigue && m.vista.tipo === 'pasos') { conteoPasos = 0; islas.caminata = null; mandarPasos(0, true); }
  if (!sigue && enEquipo()) { equipo.empezar(); avance(0, true); }
  if (previo.m.vista.tipo === 'dibujo' && otro) dibujos.limpiar();
  const seg = segundosDe(m.vista);
  if (seg) { juegos.empezar(m.vista.tipo, seg, conectados().map((p) => p.id)); if (m.vista.tipo === 'retrato') dibujos.vaciar(); if (m.vista.tipo === 'puente') islas.progreso = 0; } else if (m.vista.tipo === 'tabla') juegos.tabla();
  if (seg || m.vista.tipo === 'tabla') { revelo = i === 5; mandarMarcador(); }
  if (!sigue || o.inmediato) {
    // Lejos o con corte seco: un parpadeo a negro en vez de cruzar todo el cielo
    if (!o.inmediato && otro && (irrumpe || Math.abs(SITIO[e.id] - SITIO[antes]) > 100 || toma(e.id, i).seco)) pantallas.negro(() => volar(true)); else volar(o.inmediato);
  }
  pantallas.ponerFotos(e.id === 'final' && i === 4 ? undefined : m.fotos, toma(e.id, i).luna[0] < 0);
  if (e.id === 'cancha' && (i === 4 || i === 5)) pantallas.armarCreditos('Fin', [], []);
  if (e.id === 'final' && i === 4) pantallas.armarCreditos(TITULO, gente.map((p) => p.nombre), HISTORIA.flatMap((x) => x.momentos).flatMap((x) => x.id === 'final-5' ? x.fotos ?? [] : []));
  if (!sigue) ambientar(antes !== e.id && Math.abs(SITIO[e.id] - SITIO[antes]) > 40 && !irrumpe, !!o.callado); rayos = 0;
  dibujos.conFotos = !!m.fotos?.length && toma(e.id, i).luna[0] > 0; dibujos.verGaleria = m.vista.tipo === 'galeria' || m.vista.tipo === 'retrato' || m.id === 'juego-retrato-fin'; dibujos.soloGanan = m.id === 'juego-retrato-fin'; mandarVista();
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
    }, o.inmediato ? 0 : irrumpe ? (aparta + 0.7) * 1000 : 1300);
  }
  $('qr').hidden = e.id !== 'qr';
  pintarSubtitulo();
  sonido.callar();
  if (dicho.voz && !o.callado) temporizador = window.setTimeout(decir, irrumpe ? IRRUPCION.voz * 1000 : (antes !== e.id ? 2300 : 700) + (m.espera ?? 0) * 1000);
}
/** La galería lleva quiénes dibujaron, que solo se sabe aquí. */
function mandarVista() {
  const v = actual().m.vista; const vista: Vista & Precarga = v.tipo === 'galeria' ? { ...v, autores: dibujos.orden().flatMap((q) => gente.filter((p) => p.id === q && juegos.ronda.has(q))).map(({ id, nombre, color }) => ({ id, nombre, color })) } : { ...v };
  // Los teléfonos guardan desde el principio la foto que van a limpiar
  vista.precarga = FOTOS.filter((f) => f.src && f.revelar === 'todos').map((f) => f.src);
  red.enviar({ t: 'vista', vista });
}
/** Música y golpe de entrada del momento. El disco rayado espera a que termine el silencio de la escena. */
function ambientar(lejos: boolean, callado: boolean) {
  const { e, i, m } = actual(), g = segundosDe(m.vista) ? 'disco' : golpeDe(e.id, i), entra = () => { sonido.tema(temaDe(e.id, i, ENCUESTAS[i >> 2]?.tema)); if (g && !callado) sonido.golpe(g); };
  clearTimeout(reloj);
  if (lejos && !callado) sonido.golpe('viento');
  if (g === 'disco' && m.espera) reloj = window.setTimeout(entra, m.espera * 1000); else entra();
}
/** Remate cuando la Luna termina la frase. */
function rematar() {
  const { e, i, m } = actual();
  if (e.id === 'gracias' && i === 2) sonido.golpe('aplauso');
  else if (m.id === 'final-5') sonido.golpe('claqueta');
  else if (m.reaccion && dicho === m.reaccion.acierto) sonido.efecto('acierto', 500, (f) => f.acierto());
  else if (m.reaccion && dicho === m.reaccion.fallo) sonido.golpe('trombon');
}
function decir() {
  if (dicho.voz) void sonido.hablar(dicho.id, dicho.voz, () => { $('listo').classList.add('ver'); ritmo.fin = 0; calma(false); rematar(); }, esJuego());
}
function pintarSubtitulo() {
  const s = $('subtitulo'), v = dicho.voz;
  s.hidden = !subtitulos || !v || esJuego(); s.textContent = v ?? '';
}
const siguiente = () => {
  if (!despierta) { despierta = true; sonido.activar(); }
  // Si la foto sigue empañada, el primer → la termina de limpiar y el segundo avanza
  if (revelado.pendiente && tm > 1) { revelado.completar(); return; }
  // Prueba perdida: el cuento no sigue, se repite
  ir(actual().m.fallo && !juegos.exito ? paso - 1 : paso + 1);
};

// ───────── Preparar antes de empezar ─────────
// Va antes de la red: usa invitados de mentira que no deben mezclarse con los de verdad
{
  const x = { id: '-', nombre: 'Luz', color: 0, listo: false, conectada: true }, quitar = reacciones.muestra(), quitarTomate = tomates.muestra();
  bichos.poner([x]); final.ponerDeseos([{ ...x, texto: 'Luz' }]); dibujos.retratar(x.id, [[4, 20, 20, 90, 90]], COLORES[0], 'Luz');
  arena.gente = [{ id: x.id, color: COLORES[0], gana: true, alto: 1 }]; arena.actualizar(0, 0, '', 0, 0);
  await calentar(render, comp, escena, camara, MUNDOS.map(([m, x0]) => ({ raiz: m.raiz, x: x0 })), [cielo.raiz, luna.raiz, bichos.raiz, reacciones.raiz, tomates.raiz, dibujos.raiz, heraldo.raiz, heraldo.telon]);
  quitar(); dibujos.vaciar(); quitarTomate(); final.ponerDeseos([]); arena.gente = []; arena.actualizar(0, 0, '', 0, 0);
  bichos.poner([]); bichos.actualizar(0, 0, false, camara, innerHeight);
}

// ───────── Red ─────────
let gente: Invitado[] = [];
const aviso = (x: string | null) => { $('aviso').hidden = !x; $('aviso').textContent = x ?? ''; };
const red = new Conexion(sala, () => ({ t: 'hola', rol: 'anfitrion', llave }), (m) => {
  if ((m.t === 'reaccion' || (m.t === 'toque' && m.n) || (m.t === 'dibujo' && m.trazos.length)) && daPuntos()) juegos.participar(actual().m.id, m.id, m.t === 'dibujo');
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
    case 'reaccion': if (actual().e.id === 'familia' && actual().i === 1) familia.animar(1 / (Math.max(1, gente.filter((p) => p.conectada).length) * 7)); {
      const q = bichos.enPantalla(m.id, camara), a = mitad(), p = gente.find((x) => x.id === m.id), nombre = p?.nombre ?? '', color = COLORES[p?.color ?? 0];
      bichos.brincar(m.id);
      // El tomate suena al chocar, no al salir
      if (m.r === 'tomate') { tomates.lanzar(q.x, q.y, camara, nombre, color); sonido.efecto('lanza', 150, (f) => f.lanzar(0.6)); break; }
      if (m.r === 'roto') rotos.lanzar(q.x, q.y, nombre, color); else reacciones.lanzar(m.r, q.x * a * camara.aspect, q.y * a);
      sonido.efecto(m.r, 180, (f) => f.reaccion(m.r)); break;
    }
    case 'toque': {
      bichos.brincar(m.id);
      const v = actual().m.vista.tipo;
      if (v === 'pasos') { conteoPasos += m.n; if ((islas.caminata ?? 0) < 1) sonido.efecto('paso', 170, (f) => f.paso(izquierdo = !izquierdo)); break; }
      if (!m.n) break;
      const quien = gente.find((p) => p.id === m.id), color = COLORES[quien?.color ?? 0], vista = actual().m.vista;
      if (vista.tipo === 'toques') {
        equipo.tocar(m.id, m.n * 0.13);
        if (vista.motivo === 'pelota') cancha.golpear(color);
        else if (vista.motivo === 'pesa') { gimnasio.empujar(m.n); sonido.efecto('pesa', 150, (f) => f.pesa(0.5)); }
        else for (let k = 0; k < m.n; k++) gracias.desear(color);
      } else if (vista.tipo === 'globo') equipo.tocar(m.id, m.n * 0.17);
      else if (vista.tipo === 'aviones') { equipo.tocar(m.id, 0.42); sonido.efecto('avion', 150, (f) => f.avion(0.6)); azoteas.lanzar(lado++ % 2 ? 'ella' : 'el', color, quien?.nombre); }
      else if (vista.tipo === 'puente') {
        if (vista.juego) { if (juegos.fase !== 'jugando') break; juegos.sumar(m.id, m.n); } else equipo.tocar(m.id, m.n * 0.13);
        sonido.efecto('martillo', 110, (f) => f.martillo(islas.progreso, 0.6));
      }
      break;
    }
    case 'dibujo': {
      const p = gente.find((x) => x.id === m.id); if (!p) break;
      if (actual().m.vista.tipo === 'retrato') { if (juegos.fase === 'jugando' && !m.trazos.length) { dibujos.descolgar(m.id); juegos.ronda.delete(m.id); } else if (juegos.fase === 'jugando') { dibujos.retratar(m.id, m.trazos, COLORES[p.color], p.nombre); juegos.poner(m.id, 1); sonido.efecto('dibujo', 900, (f) => f.votar(3, 0.4)); } break; }
      if (m.trazos.length) dibujos.poner(m.trazos, COLORES[p.color], p.nombre, bichos.enPantalla(m.id, camara)); bichos.brincar(m.id); sonido.efecto('dibujo', 200, (f) => f.linterna(0.6)); break;
    }
    case 'elige': juegos.elegir(m.id, m.quien); if (!m.quien) break; bichos.brincar(m.id); sonido.efecto('voto', 120, (f) => f.votar(2)); break;
    case 'puntos': {
      const antes = juegos.ronda.get(m.id) ?? 0; juegos.poner(m.id, m.n);
      if (m.n > antes) { bichos.brincar(m.id); if (juegos.cual === 'estrellas') { const q = bichos.enPantalla(m.id, camara); reacciones.lanzar('estrella', q.x * mitad() * camara.aspect, q.y * mitad()); } sonido.efecto('puntos', 120, (f) => f.votar(Math.min(4, Math.floor(m.n / 6)), 0.6)); } break;
    }
    case 'borrar': revelado.trazo(m.id, m.pts); break;
    case 'cuadrito': revelado.listo(m.id, m.i); break;
    case 'luz': if (actual().m.vista.tipo === 'luces' && !luces.has(m.id)) { luces.add(m.id); bichos.brincar(m.id); sonido.campana(luces.size + 1, 0.16); pintarLuces(); } break;
    // Al votar vuelan por la parte de abajo, para no tapar las torres
    case 'mover': if (actual().m.vista.tipo === 'galeria' && !enCalma) guiadas.set(m.id, { x: m.x, y: m.y, tm });
      bichos.mover(m.id, m.x, actual().m.vista.tipo === 'encuesta' ? 0.42 + m.y * 0.5 : m.y); break;
    case 'votos': {
      const antes = votacion.conteos[m.encuesta] ?? [], i = m.conteo.findIndex((n, k) => n > (antes[k] ?? 0));
      if (i >= 0) sonido.efecto('voto', 120, (f) => f.votar(i));
      votacion.conteos[m.encuesta] = m.conteo;
      const c = ENCUESTAS.find((x) => x.id === m.encuesta)?.correcta; if (m.quienes && typeof c === 'number') juegos.responder(m.encuesta, m.quienes, c); break;
    }
    case 'deseos': {
      if (m.deseos.length) sonido.efecto('linterna', 400, (f) => f.linterna());
      final.ponerDeseos(m.deseos); break;
    }
    case 'rechazado': aviso(m.motivo + ' Abre esta página con ?nueva al final para crear otra sala.'); red.cerrar(); break;
  }
}, (ok) => {
  if (ok) { red.enviar({ t: 'calma', si: enCalma }); mandarVista(); aviso(null); }
  else aviso('Sin conexión con los teléfonos. Reintentando… La presentación sigue funcionando.');
});
tomates.alChocar = () => sonido.efecto('tomate', 90, (f) => f.reaccion('tomate'));
cancha.alGolpe = () => sonido.efecto('raqueta', 90, (f) => f.raqueta(0.7)); pool.alChoque = () => sonido.efecto('bola', 60, (f) => f.bola(0.6));
const revelado = new Revelado(tendedero, bichos, (mural) => red.enviar({ t: 'mural', mural }), (h) => sonido.campana(h, 0.14), () => sonido.fanfarria());
function pintarLuces() {
  const con = gente.filter((p) => p.conectada), n = con.filter((p) => luces.has(p.id)).length;
  final.luces = con.length ? n / con.length : null;
  $('luces').hidden = actual().m.vista.tipo !== 'luces';
  $('luces').querySelector('p')!.textContent = !con.length ? 'Levanten su teléfono' : n < con.length ? `${n} de ${con.length} luces encendidas` : '¡Todas las luces encendidas!';
}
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
const conectados = () => gente.filter((p) => p.conectada);
/** Mitad del alto que se ve a 8 unidades de la cámara. */
const mitad = () => Math.tan((camara.fov * Math.PI) / 360) * 8;
let avanzado = 0;
/** Lleva el avance del juego de equipo a la escena y a los teléfonos. */
function avance(p: number, forzar = false) {
  const { m: { vista } } = actual(), con = conectados().length, f = con ? equipo.fuerza : null;
  if (vista.tipo === 'toques') { cancha.progreso = gimnasio.progreso = gracias.progreso = p; cancha.fuerza = gimnasio.fuerza = f; }
  else if (vista.tipo === 'aviones') azoteas.progreso = p; else if (vista.tipo === 'puente') islas.progreso = p; else if (vista.tipo === 'globo') { globo.altura = p; globo.calor = f ?? 0.4; }
  if (forzar) avanzado = 0;
  if (Math.floor(p * 13) > Math.floor(avanzado * 13)) sonido.campana(Math.floor(p * 10), 0.15);
  if (avanzado < 1 && p >= 1) sonido.efecto('logro', 1000, (x) => x.logro());
  avanzado = p;
  const q = Math.round(p * 25) / 25, n = p >= 1 || enCalma || equipo.fuerza > 0.66 ? 1 : equipo.fuerza > 0.22 ? 0.5 : 0, clave = q + ' ' + n;
  if (forzar || clave !== avanceEnviado) { avanceEnviado = clave; red.enviar({ t: 'puente', progreso: q, fuerza: n }); }
}
let pintadoEn = 0;
function colaborar(dt: number) {
  const si = enEquipo(), con = conectados(), juega = si && !enCalma && !sonido.hablando, { m: { vista } } = actual();
  if (si) {
    if (juega && con.length) {
      // En el pádel, apenas dejan de tocar se vacían las barras y la de todos retrocede
      const padel = vista.tipo === 'toques' && vista.motivo === 'pelota';
      equipo.actualizar(dt, con.map((p) => p.id), vista.tipo === 'globo' ? 0.05 : padel ? 0.14 : 0, padel ? 1.6 : 0);
    }
    // Sin teléfonos la escena se completa sola
    else if (!con.length && ritmo.fin > 0) equipo.progreso = tramo(ritmo.fin, 0, 9);
    avance(equipo.progreso);
  }
  const listo = equipo.progreso >= 1, frio = juega && con.length && !listo ? 1 - equipo.fuerza : 0;
  $('hielo').style.opacity = Math.max(0, frio * 1.15 - 0.15).toFixed(2); $('equipo').hidden = !juega || !con.length;
  if ($('equipo').hidden || (pintadoEn += dt) < 0.1) return; pintadoEn = 0;
  $('equipo-texto').textContent = listo ? '¡Lo lograron entre todos!' : equipo.fuerza < 0.3 ? (con.length > 1 ? '¡Se congela! Falta ayuda' : '¡Se congela! Más rápido') : equipo.fuerza < 0.7 ? '¡Más rápido!' : '¡Así, no paren!';
  $('equipo-avance').style.width = `${equipo.progreso * 100}%`;
  const caja = $('equipo-gente'); while (caja.children.length > con.length) caja.lastChild!.remove();
  con.forEach((p, k) => {
    let c = caja.children[k] as HTMLElement; if (!c) { c = document.createElement('span'); c.append(document.createElement('i'), document.createElement('b')); caja.append(c); }
    const a = listo ? 1 : equipo.de(p.id); c.style.setProperty('--c', COLORES[p.color]); (c.children[0] as HTMLElement).style.width = `${a * 100}%`; c.children[1].textContent = p.nombre; c.classList.toggle('duerme', a < 0.12);
  });
}

// ───────── Minijuegos ─────────
/** En el resultado final cuenta también quien jugó y ahora tiene el teléfono dormido: no pierde su premio. */
const compiten = () => { const { vista: v } = actual().m; return v.tipo === 'tabla' && v.final ? gente.filter((p) => p.conectada || juegos.total(p.id)) : conectados(); };
function mandarMarcador() {
  marcadorEn = 0; const { m: { vista } } = actual();
  red.enviar({ t: 'marcador', marcador: { filas: juegos.filas(compiten().map((p) => p.id)), fase: vista.tipo === 'tabla' && vista.final ? (revelo ? 'podio' : 'cerrado') : vista.tipo === 'tabla' && !juegos.exito ? 'perdido' : juegos.fase } });
}
/** Votación de los retratos: por dónde lleva cada quien su luciérnaga, de -1 a 1 dentro de la galería. */
const guiadas = new Map<string, { x: number; y: number; tm: number }>(); let posando = false;
/** Cada luciérnaga sigue al dedo; al soltarla se posa sobre el retrato que eligió, y las que faltan por votar esperan abajo. */
function posar() {
  const vota = actual().m.vista.tipo === 'galeria'; dibujos.detras = vota;
  if (!vota) { if (posando) { posando = false; guiadas.clear(); bichos.posadas.clear(); bichos.destino.clear(); } return; }
  posando = true; const con = conectados(), z = dibujos.zona, a = mitad(), faltan = con.filter((p) => !juegos.eleccion(p.id)), turno = new Map<string, number>(), paso = Math.min(1.1, (z.w * 1.05) / Math.max(1, faltan.length));
  for (const p of con) {
    const g = guiadas.get(p.id), q = juegos.eleccion(p.id), s = q && dibujos.sitio(q); let x: number, y: number, posada = { esc: 0.75, nombre: true };
    if (juegos.fase === 'jugando' && g && tm - g.tm < 0.8) { x = z.x + (g.x * z.w) / 2; y = z.y - (g.y * z.h) / 2; }
    else if (s) {
      // Hasta cuatro por fila en el borde de arriba, como pájaros en un cable
      const k = turno.get(q) ?? 0, n = juegos.votos(q), f = Math.floor(k / 4), en = Math.min(4, n - f * 4); turno.set(q, k + 1);
      x = s.x + ((k % 4) - (en - 1) / 2) * s.w * 0.46; y = s.y + s.h * (0.98 - f * 0.3); posada = { esc: Math.min(0.75, s.w * 0.9), nombre: false };
    } else { if (faltan.length > 6) posada = { esc: 0.56, nombre: true }; x = z.x + (faltan.indexOf(p) - (faltan.length - 1) / 2) * paso; y = Math.max(-a * 0.84, z.y - z.h / 2 - a * 0.09); }
    // Un poco más cerca de la cámara que los retratos, en el mismo punto de la pantalla
    bichos.posadas.set(p.id, posada); bichos.destino.set(p.id, V(x, y, -8).multiplyScalar(7 / 8).applyMatrix4(camara.matrixWorld));
  }
}
function competir(dt: number) {
  const { e, i, m: { vista } } = actual(), juega = !!segundosDe(vista), ve = juega || vista.tipo === 'tabla', con = compiten(), ids = con.map((p) => p.id), podio = e.id === 'juego' && (i === 4 || i === 5), retratos = vista.tipo === 'retrato' || vista.tipo === 'galeria';
  $('marcador').hidden = !ve || !con.length || !juegos.exito && !juega || (podio && !revelo) || (juega && (enCalma || sonido.hablando)); $('ganador').hidden = !(podio && revelo && con.length);
  if (!ve) return;
  if (juega && !enCalma && !sonido.hablando && (tm > 1.5 || !dicho.voz)) {
    juegos.gente = ids;
    if (juegos.actualizar(dt)) { sonido.efecto('silbato', 500, (f) => f.silbato(true)); mandarMarcador(); }
    else if ((marcadorEn += dt) > 1.2 && juegos.fase === 'jugando') mandarMarcador();
  }
  if (dibujos.verGaleria && vista.tipo !== 'retrato') dibujos.contar((id) => juegos.votos(id), juegos.fase !== 'jugando');
  if (vista.tipo === 'puente') islas.progreso = juegos.gente.length ? juegos.avance() : 0;
  if (podio && !revelo && ritmo.fin > 0.9) {
    revelo = true; mandarMarcador(); sonido.golpe('revelacion'); sonido.golpe('aplauso'); sonido.fanfarria();
  }
  arena.revelado = revelo;
  const ganan = juegos.ganan(ids), max = Math.max(1, ...ids.map((id) => juegos.total(id))), tope = Math.max(juegos.mejor(), vista.tipo === 'estrellas' ? 12 : 250), filas = juegos.filas(ids);
  const va = juegos.avance(), faltan = juegos.trampa ? [] : juegos.faltan().map((id) => con.find((p) => p.id === id)?.nombre).filter(Boolean);
  const vota = vista.tipo === 'galeria', votaron = juegos.votaron(), electores = juegos.electores();
  $('marcador-meta').hidden = !juega || !segundosDe(vista) || !(juegos.cuota || (vota && electores)); $('marcador-avance').style.width = `${(vota ? votaron / Math.max(1, electores) : va) * 100}%`;
  // Los nombres salen a mitad de la prueba, cuando ya se nota quién no ha ayudado
  $('marcador-frase').textContent = vota ? (votaron === 1 ? '1 voto' : `${votaron} votos`) + ` de ${electores}` : va >= 1 ? '¡El cuento se salva!' : juegos.fase === 'jugando' && juegos.resta > (segundosDe(vista) ?? 0) * 0.6 ? 'Hace falta la ayuda de todos' : faltan.length ? `${faltan.length > 1 ? 'Faltan' : 'Falta'} ${faltan.length > 2 ? `${faltan[0]}, ${faltan[1]} y más` : faltan.join(' y ')}` : '¡Falta poquito!';
  arena.gente = con.map((p) => ({ id: p.id, color: COLORES[p.color], gana: ganan.includes(p.id), alto: podio ? juegos.total(p.id) / max : juegos.fase === 'jugando' ? (juegos.ronda.get(p.id) ?? 0) / tope : (filas.find((f) => f.id === p.id)?.ronda ?? 0) / 100 }));
  $('marcador').classList.toggle('solo', retratos); if ($('marcador').hidden) return;
  const seg = Math.ceil(juegos.resta), quien = (id: string) => con.find((p) => p.id === id);
  $('marcador-titulo').textContent = juega ? (juegos.fase === 'jugando' ? `${seg}` : juegos.exito ? '¡Prueba superada!' : '¡No llegaron!') : podio ? 'Total de puntos' : 'Van así'; $('marcador').classList.toggle('apura', juega && seg <= 5 && juegos.fase === 'jugando'); $('marcador').classList.toggle('reloj', juega && juegos.fase === 'jugando');
  const clave = filas.map((f) => `${f.id}${f.ronda}/${f.puntos}`).join() + juegos.fase + podio; if (clave !== marcadorPintado) {
    marcadorPintado = clave;
    $('marcador-filas').replaceChildren(...filas.slice(0, podio ? 12 : 8).map((f) => {
      const li = document.createElement('li'), p = quien(f.id); li.style.setProperty('--c', COLORES[p?.color ?? 0]);
      const nom = document.createElement('span'), n = document.createElement('b'), mas = document.createElement('em');
      nom.textContent = p?.nombre ?? ''; n.textContent = String(juegos.fase === 'jugando' ? f.ronda : f.puntos); mas.textContent = juegos.fase === 'jugando' || podio ? '' : `+${f.ronda}`; li.classList.toggle('gana', podio && ganan.includes(f.id)); li.append(nom, mas, n); return li;
    }));
  }
  if (!$('ganador').hidden && $('ganador').dataset.de !== clave) { $('ganador').dataset.de = clave; const n = ganan.map((id) => quien(id)?.nombre ?? ''); $('ganador').textContent = !n.length ? 'Nadie reclamó la corona' : n.length > 1 ? `¡Comparten la corona: ${n.join(' y ')}!` : `¡La corona es de ${n[0]}!`; if (n.length) { const s = document.createElement('small'); s.textContent = `${max} puntos${n.length > 1 ? ' cada quien' : ' en total'}`; $('ganador').append(s); } }
}
let marcadorPintado = '';

/** Los lados de la votación: cada quien lleva su luciérnaga hacia su respuesta. */
function pintarLados() {
  const v = actual().m.vista, si = v.tipo === 'encuesta' && !v.cerrada; $('lados').hidden = !si; if (!si || v.tipo !== 'encuesta') return;
  $('lados').replaceChildren(...v.opciones.map((o, k) => { const d = document.createElement('div'), s = document.createElement('span'); d.style.setProperty('--c', ['#3f8f9c', '#f0705c', '#f2b04c', '#8a6bbd'][k % 4]); s.textContent = o; if (v.opciones.length === 2) d.className = k ? 'der' : 'izq'; d.append(s); return d; }));
}
/** La advertencia tapa el mundo, así que las luciérnagas van por encima. En los créditos no salen. */
function pintarSobre(t: number) {
  const caja = $('sobre'), si = !$('advertencia').hidden && $('creditos').hidden, con = si ? conectados() : [];
  while (caja.children.length > con.length) caja.lastChild!.remove();
  con.forEach((p, k) => {
    let c = caja.children[k] as HTMLElement; if (!c) { c = document.createElement('div'); c.append(document.createElement('i'), document.createElement('span')); caja.append(c); }
    const q = bichos.enPantalla(p.id, camara); c.style.setProperty('--c', COLORES[p.color]); c.children[1].textContent = p.nombre;
    c.style.transform = `translate(${(q.x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - q.y * 0.5) * innerHeight + Math.sin(t * 2 + k) * 4}px)`;
  });
}

// ───────── Teclado (y control remoto de presentaciones) ─────────
$('ayuda').innerHTML = `<div><h2>Controles</h2><dl>
<dt>→ o espacio</dt><dd>Siguiente momento</dd><dt>←</dt><dd>Momento anterior</dd><dt>R</dt><dd>Repetir la voz</dd>
<dt>S</dt><dd>Subtítulos</dd><dt>M</dt><dd>Música</dd><dt>Q</dt><dd>Mostrar u ocultar el QR</dd><dt>F</dt><dd>Pantalla completa</dd>
<dt>Mayús + Z</dt><dd>Volver al principio, sin borrar nada</dd><dt>Mayús + X</dt><dd>Borrar votos, deseos y puntos de los ensayos</dd><dt>H</dt><dd>Esta ayuda</dd></dl></div>`;
addEventListener('keydown', (ev) => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const k = ev.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { ev.preventDefault(); if (!ev.repeat) siguiente(); return; }
  if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { ev.preventDefault(); if (!ev.repeat) { sonido.activar(); ir(paso - 1); } return; }
  switch (k.toLowerCase()) {
    case 'home': ir(0); break;
    case 'z': if (ev.shiftKey && !ev.repeat) { $('ayuda').hidden = true; ir(0); } break;
    case 'r': sonido.activar(); decir(); break;
    case 's': subtitulos = !subtitulos; localStorage.setItem('subtitulos', subtitulos ? '1' : '0'); pintarSubtitulo(); break;
    case 'm': sonido.musica = !sonido.musica; break;
    case 'q': $('qr').hidden = !$('qr').hidden; break;
    case 'f': document.fullscreenElement ? void document.exitFullscreen() : void document.documentElement.requestFullscreen(); break;
    case 'x': if (ev.shiftKey) { red.enviar({ t: 'reiniciar' }); juegos.borrar(); aviso('Listo: se borraron los votos, los deseos y los puntos.'); setTimeout(() => aviso(null), 2500); } break;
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
  const { e, i, m } = actual(), k = encuadre(), centro = SITIO[e.id];

  if (cam.t >= 1 || k.hasta) {
    const c = k.cortes?.[ritmo.fin > 0.8 ? 0 : Math.floor(tm / (k.cada ?? 2)) % k.cortes.length], nc = c ? k.cortes!.indexOf(c) : 0;
    if (c && nc !== corteN) { corteN = nc; cam.p1.set(...c.pos).x += centro; cam.m1.set(...c.mira).x += centro; cam.t = 1; }
    if (k.hasta && Math.abs(cam.p1.x - centro) < 60) {
      const u = suave(tramo(tm, 0.3, Math.max(4, ritmo.inicio + ritmo.dura)));
      cam.p1.set(...k.pos).lerp(V(...k.hasta.pos), u).x += centro; cam.m1.set(...k.mira).lerp(V(...k.hasta.mira), u).x += centro;
    }
  }
  cam.t = Math.min(1, cam.t + dt / cam.dur);
  const q = suave(cam.t);
  cam.pos.lerpVectors(cam.p0, cam.p1, q); cam.pos.y += Math.sin(q * Math.PI) * cam.arco; cam.pos.z += Math.sin(q * Math.PI) * cam.arco * 1.2;
  cam.mira.lerpVectors(cam.m0, cam.m1, q);
  camara.position.copy(cam.pos).add(V(Math.sin(t * 0.21) * 0.16, Math.sin(t * 0.29) * 0.1, 0));
  camara.lookAt(cam.mira); camara.updateMatrixWorld();

  pantallas.actualizar(dt, t, e.id, i, tm, heraldo.irrumpe || !!k.cine && !(ritmo.fin > 0.4));
  // Truenos de película al llegar a la casa de la familia
  if (e.id === 'familia' && i === 0 && rayos < 2 && tm > ritmo.en(rayos ? 0.8 : 0.3)) { rayos++; pantallas.relampago(); sonido.efecto('trueno', 500, (f) => f.trueno()); }
  pasos(); colaborar(dt); competir(dt); revelado.actualizar(dt, sonido.hablando || tm < 2.5);
  // Solo se dibujan los mundos cercanos a la cámara
  for (const [w, x, ids] of MUNDOS) {
    w.raiz.visible = Math.abs(x - cam.pos.x) < 62;
    if (w.raiz.visible || ids.includes(e.id)) w.actualizar(dt, t, e.id, e.id === 'puente' && dicho.id === 'juego-fallo' ? 0 : i, tm);
  }
  cielo.actualizar(dt, t, PALETAS[cieloDe(e.id, i)], camara.position, Math.abs(cam.pos.x - centro) < 45 ? (e.id === 'recuerdos' || e.id === 'viaje' ? cam.mira.x : centro) : cam.pos.x,
    lunaPos.x, FAROLES[e.id] ?? [], e.id === 'recuerdos' || e.id === 'viaje' ? cam.m1.x : centro, innerHeight * calidad);

  const prof = 6, hh = Math.tan((camara.fov * Math.PI) / 360) * prof, hw = hh * camara.aspect;
  lunaPos.x = seguir(lunaPos.x, k.luna[0], 2.2, dt); lunaPos.y = seguir(lunaPos.y, k.luna[1], 2.2, dt); lunaPos.s = seguir(lunaPos.s, k.luna[2], 2.2, dt);
  luna.raiz.position.set(lunaPos.x * hw, lunaPos.y * hh, -prof);
  luna.raiz.scale.setScalar(lunaPos.s * 0.82);
  luna.brillo = e.id === 'final' || e.id === 'mensajes' ? 0.75 : 0.42;
  luna.dormida = e.id === 'portada' && i === 0;
  luna.caida = lunaPos.x > 0.3 ? -1 : 1;
  luna.boca = esJuego() ? 0 : sonido.nivel();
  heraldo.visible = esJuego(m.id); heraldo.boca = esJuego() ? sonido.nivel() : 0; heraldo.furia = dicho.id === 'juego-fallo' ? 1 : 0; heraldo.actualizar(dt, t, mitad() * camara.aspect, mitad());
  $('apagon').classList.toggle('ver', dicho.id === 'juego-fallo');
  // Al callar, la última línea se queda un momento
  dice.actualizar(!heraldo.visible || !dicho.voz ? -1 : sonido.hablando ? sonido.segundo() : ritmo.fin > 0 && ritmo.fin < 1.2 && sonido.activo ? 1e3 : -1); $('bocadillo').classList.toggle('sube', !$('ganador').hidden);
  const alCentro = -Math.sign(Math.abs(k.luna[0]) < 0.1 ? 0 : k.luna[0]);
  const miraPublico = sonido.hablando && t % 7 < 4.5;
  luna.mirada.x = seguir(luna.mirada.x, luna.dormida ? 0 : alCentro * (miraPublico ? 0.25 : 1), 4, dt);
  luna.mirada.y = seguir(luna.mirada.y, luna.dormida ? 0 : miraPublico ? 0 : -0.5, 4, dt);
  luna.actualizar(dt, t); tomates.actualizar(dt);

  bichos.tam = e.id === 'juego' ? 1.35 : 1;
  bichos.actualizar(dt, t, !k.cine && e.id !== 'recuerdos' && (e.id !== 'final' || i >= 2) && !(e.id === 'puente' && i === 2), camara, innerHeight * calidad);
  posar(); pintarSobre(t); dibujos.actualizar(dt, t, mitad() * camara.aspect, mitad());
  reacciones.actualizar(dt, t, mitad());
  brillo.strength = mezclar(brillo.strength, e.id === 'final' || e.id === 'mensajes' ? 0.42 : 0.34, 1 - Math.exp(-2 * dt));
}

$('qr-img').innerHTML = await QRCode.toString(enlace, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1a2150', light: '#0000' } });
// El enlace no se muestra: solo el código. Con una copia local sí se avisa, porque los teléfonos no podrían abrirla
const local = /^https?:\/\/(localhost|127\.)/.test(enlace); $('qr-url').hidden = !local;
if (local) $('qr-url').textContent = 'Esta copia es local: los teléfonos no pueden abrirla. Mira docs/presentar.md';
const guardado = PASOS.findIndex((p) => p.m.id === (params.get('ir') ?? localStorage.getItem('lugar')));
ir(Math.max(0, guardado), { inmediato: true, callado: true });
if (paso > 0) despierta = false;
volar(true);
avanzar(30); tm = 0; // asienta colores y posiciones antes del primer cuadro

if (params.has('manual')) {
  // Para pruebas: el reloj lo mueve quien prueba, no la pantalla
  (window as any).__pres = { equipo, juegos, arena, dibujos, heraldo, cancha, pool, familia, gimnasio, gracias, pantallas, LINEAS, dicho: () => dicho, ir, avanzar, dibujar: () => comp.render(), bichos, calma, revelado, luces, final, reacciones, camara, brillo, comp, pasos: PASOS.map((p) => p.m.id), islas, azoteas, tomates, luna, globo, votacion, ritmo, estado: () => ({ paso, tm, gente, conteos: votacion.conteos, progreso: islas.progreso }), render, sonido };
} else {
  let ultimo = performance.now();
  render.setAnimationLoop((ahora) => { avanzar(Math.min(0.05, (ahora - ultimo) / 1000)); ultimo = ahora; comp.render(); });
}
void abrirTelon();
