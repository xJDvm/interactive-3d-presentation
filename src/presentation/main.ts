import './styles.css';
import QRCode from 'qrcode';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { POLLS, PHOTOS, STORY, LINES, TITLE, pronounce, type SceneId } from '../content/story';
import { Connection } from '../shared/connection';
import type { Person as Guest, Preload, View } from '../shared/protocol';
import { COLORS, ROOM_RE } from '../shared/protocol';
import { THREE, V, lerp, approach, smooth, segment } from './world/base';
import { Sky, PALETTES, type Lamp } from './world/sky';
import { Moon } from './world/moon';
import { Fireflies, Reactions } from './world/people';
import { TwoIslands, Final, Book, Clothesline, photoX, type World } from './world/worlds';
import { Reveal } from './reveal';
import { Rooftops } from './world/planes';
import { BalloonJourney, milestoneX } from './world/balloon';
import { timing } from './world/timing';
import { Voting } from './world/voting';
import { Court } from './world/court';
import { Family, Pool } from './world/tables';
import { Gym } from './world/gym';
import { Thanks } from './world/thanks';
import { Tomatoes } from './world/throwables';
import { BrokenHearts } from './broken-hearts';
import { Arena } from './world/arena';
import { Drawings } from './world/drawings';
import { Herald, INTERRUPTION } from './world/herald';
import { Team } from './team';
import { Games, secondsOf } from './games';
import { Screens } from './screens';
import { stingFor, themeFor } from './soundtrack';
import { Sound } from './sound';
import { Subtitles, estimate } from './subtitles';
import { openCurtain, downloadAll, warmUp } from './preload';
import { STAGE_TEXT } from '../content/ui-text';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const params = new URLSearchParams(location.search);
document.title = STAGE_TEXT.pageTitle(TITLE);

// ───────── Room: remembered so a reload does not kick anyone out ─────────
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const atRandom = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => LETTERS[b % LETTERS.length]).join('');
let room = localStorage.getItem('room') ?? '', hostKey = localStorage.getItem('key') ?? '';
if (!ROOM_RE.test(room) || !hostKey || params.has('new')) {
  room = atRandom(5); hostKey = atRandom(32);
  localStorage.setItem('room', room); localStorage.setItem('key', hostKey); localStorage.removeItem('place');
  if (params.has('new')) history.replaceState(null, '', location.pathname);
}
const link = `${params.get('base') ?? location.origin}/?s=${room}`;

// ───────── Script ─────────
// `i` is the shot (what is seen) and `n` the position: the script can split a line without changing the animation
const STEPS = STORY.flatMap((e) => e.moments.map((m, n) => ({ e, m, n, i: m.shot ?? n })));
let step = 0, tm = 0;
const current = () => STEPS[step];
/** What is said in this moment: its line or, after a vote, the one that matches the result. */
let line: { id: string; voice?: string } = STEPS[0].m;

// ───────── World ─────────
// Text is drawn into textures: the font has to be ready before the world
await Promise.all(['400 40px "Caprasimo"', '700 40px "Figtree Variable"', '600 40px "Figtree Variable"'].map((f) => document.fonts.load(f, 'áñ¿Aa')));
const sound = new Sound();
await downloadAll(sound);
const canvasEl = $<HTMLCanvasElement>('canvas');
const quality = params.get('quality') === 'low' ? 1 : Math.min(devicePixelRatio, 2);
const render = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: false, powerPreference: 'high-performance' });
render.setPixelRatio(quality);
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFSoftShadowMap;
render.toneMapping = THREE.ACESFilmicToneMapping;
render.toneMappingExposure = 0.92;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.5, 400);
scene.add(camera);

const PLACE: Record<SceneId, number> = { notice: 0, cover: 0, worlds: 90, qr: 90, bridge: 90, court: 180, poll: 270, messages: 360, pool: 450, family: 540, gym: 630, journey: 720, memories: 810, thanks: 900, final: 990, game: 1080 };
function skyOf(e: SceneId, i: number): keyof typeof PALETTES {
  if (e === 'poll') { const k = POLLS[i >> 2]?.theme; return k === 'message' ? (i % 4 === 3 ? 'night' : 'mystery') : k === 'iceCream' ? 'afternoon' : k === 'gala' ? 'gala' : 'dusk'; }
  if (e === 'court') return i === 2 || i === 3 ? 'dusk' : i === 4 || i === 5 ? 'night' : 'afternoon';
  if (e === 'family') return i === 2 ? 'afternoon' : 'mystery';
  if (e === 'thanks') return i < 3 ? 'mystery' : 'night';
  return ({ notice: 'dawn', cover: 'dawn', worlds: 'morning', qr: 'morning', bridge: 'afternoon', messages: 'night', pool: 'night', gym: 'morning', memories: 'dusk', journey: 'dawn', game: 'gala', final: 'night' } as const)[e];
}

/** Warm lights of each scene (two at most). */
const LAMPS: Partial<Record<SceneId, Lamp[]>> = {
  cover: [[0, 2.6, 2.2, 14]],
  worlds: [[-9.6, 1.5, 1.6, 7], [6.9, 1.5, 1.2, 7]], qr: [[-9.6, 1.5, 1.6, 7], [6.9, 1.5, 1.2, 7]],
  bridge: [[-2.6, 2.2, 1.9, 13], [2.6, 2.2, 1.9, 13]],
  messages: [[-6.2, 4.6, 2.2, 12], [6.2, 4.6, 2.2, 12]], journey: [[0, 4.8, 3, 20]],
  memories: [[0, 4.6, 2.4, 20]], poll: [[0, 5.6, 4.2, 26]], court: [[-4, 5.4, 1.5, 26], [4, 5.4, 1.5, 20]],
  pool: [[0, 3.4, 0.3, 24]], family: [[-3.5, 3.6, 2.6, 14], [4.4, 3.4, 2.4, 20]], gym: [[0, 3.6, 2.4, 22]], thanks: [[0, 4.9, 0.6, 24], [0, 3.2, 4, 12]], game: [[-4, 5.6, 3.6, 26], [4, 5.6, 3.6, 26]], final: [[0, 4.2, 4.2, 30]],
};

type P3 = [number, number, number];
interface Framing { pos: P3; look: P3 }
interface Take extends Framing {
  moon: P3;
  /** The camera keeps moving up to here while the line lasts. */
  until?: Framing;
  /** Switches framing every `each` seconds among these; when the voice stops it stays on the first one. */
  cuts?: Framing[]; each?: number;
  /** Enters with a hard cut instead of flying. */
  dry?: boolean;
  /** Black cinema bars. */
  cinema?: boolean;
}
/** Camera and position of the Moon (x, y from -1 to 1 on screen, and size) in each moment. */
function takeFor(e: SceneId, i: number): Take | undefined {
  switch (e) {
    case 'notice': return { pos: [2.0, 13.0, 10], look: [2.2, 8, -4], moon: [1.6, 0.9, 0.6] };
    case 'cover': return [
      { pos: [2.0, 12.0, 8.6], look: [2.35, 0.9, -0.55], moon: [0.68, 0.3, 1.25] },
      { pos: [2.1, 9.4, 11.4], look: [2.6, 1.5, 0], moon: [0.52, 0.12, 1.7] },
      { pos: [0, 6.4, 13.2], look: [0, 1.5, -0.2], moon: [0.77, 0.42, 1.0] },
    ][i] as Take;
    case 'worlds': return [
      { pos: [-5.4, 3.6, 12.8], look: [-7.2, 1.5, 0], moon: [0.68, 0.2, 1.15] },
      { pos: [5.6, 3.6, 12.8], look: [8.0, 1.7, 0], moon: [-0.68, 0.0, 1.15] },
      { pos: [0, 5.2, 27], look: [0, 1.4, 0], moon: [0, 0.42, 1.2] },
    ][i] as Take;
    case 'qr': return { pos: [-4.5, 5.6, 27], look: [-4.5, 2.6, 0], moon: [0.76, 0.42, 1.0] };
    case 'bridge': return [
      { pos: [0, 4.4, 19.5], look: [0, 1.5, 0], moon: [-0.76, 0.42, 1.0] },
      { pos: [0, 3.0, 13.5], look: [0, 1.4, 0.9], moon: [0.78, 0.45, 0.95] },
      { pos: [0.5, 2.2, 9.4], look: [0, 1.45, 0.9], moon: [0.74, 0.42, 1.05] },
    ][i] as Take;
    case 'memories': { const x = photoX(i); return { pos: [x + 0.1, 3.0, 9.4], look: [x + 0.35, 2.85, 0], moon: [-0.77, 0.12, 0.95] }; }
    case 'messages': return [
      { pos: [0, 4.6, 17.5], look: [0, 3.5, 0], moon: [0, 0.5, 1.15] },
      { pos: [0, 4.2, 18.5], look: [0, 3.7, 0], moon: [0, 0.6, 0.95] },
      { pos: [0, 3.4, 17.5], look: [0, 4.0, 0], moon: [0.8, 0.62, 0.9] },
    ][i] as Take;
    case 'journey': { const x = milestoneX(i); return { pos: [x + 0.2, 4.2, 18.5], look: [x + 0.2, 3.1, 0], moon: [0.76, 0.5, 1.0] }; }
    case 'poll': {
      const k = i >> 2, side = k % 2 ? 0.8 : -0.8, theme = POLLS[k]?.theme, dz = (POLLS[k]?.options.length ?? 3) < 3 ? -3 : 0;
      return [
        theme === 'message' ? { pos: [2.6, 3.4, 13.5], look: [0.6, 3.5, 0], until: { pos: [0.3, 3.4, 11.4], look: [0.1, 3.4, 0] }, moon: [0.8, 0.5, 0.7], cinema: true, dry: true }
          : theme === 'gala' ? { pos: [0.6, 2.9, 12], look: [-1.2, 2.75, 0], until: { pos: [0.1, 2.5, 9], look: [-1.25, 2.5, 0] }, moon: [0.84, 0.3, 0.7], dry: true }
          : { pos: [-1.5, 3.0, 12.5], look: [0, 2.7, 0], until: { pos: [0.6, 2.9, 10.2], look: [0.2, 2.6, 0] }, moon: [0.74, 0.45, 0.95], dry: true },
        { pos: [0, 4.7, 19 + dz], look: [0, 4.1, 0], moon: [side, 0.3, 1.0] },
        { pos: [0, 4.9, 18 + dz], look: [0, 4.2, 0], until: { pos: [0, 4.8, 17 + dz], look: [0, 4.2, 0] }, moon: [side, 0.36, 1.1] },
        { pos: [0, 4.7, 18.6 + dz], look: [0, 4.15, 0], moon: [side, 0.3, 1.05] },
      ][i % 4] as Take;
    }
    case 'court': return [
      { pos: [-10, 1.5, 9], look: [-2, 1.2, 0], until: { pos: [-1.5, 3.4, 13.4], look: [0, 1.7, 0] }, moon: [0.76, 0.52, 0.95], cinema: true },
      { pos: [0, 4.0, 14], look: [0, 1.75, 0], moon: [0.8, 0.52, 0.95] },
      { pos: [2.6, 1.5, 6.2], look: [-2.4, 1.5, 0], until: { pos: [1.9, 1.95, 0.9], look: [-2.7, 1.55, 0] }, moon: [0.8, 0.55, 0.75], cinema: true, dry: true },
      { pos: [0, 4.4, 14], look: [0, 2.0, 0], until: { pos: [3.4, 2.5, 2.4], look: [-2.4, 1.6, 0] }, moon: [0.76, 0.42, 1.0], dry: true },
      { pos: [0, 4.6, 14.5], look: [0, 1.6, 0], until: { pos: [0, 7.5, 21], look: [0, 1.6, 0] }, moon: [0.76, 0.5, 0.9] },
      { pos: [0, 4.6, 14.5], look: [0, 2.6, 0], moon: [0, 0.12, 2.3] },
      { pos: [0, 4.0, 14], look: [0, 1.75, 0], moon: [0.8, 0.52, 0.95], each: 1.7, dry: true, cuts: [
        { pos: [0, 4.0, 14], look: [0, 1.75, 0] }, { pos: [-1.2, 1.5, 5.4], look: [-4.2, 1.3, 0.6] }, { pos: [-6.2, 2.7, 2.8], look: [3, 1.0, -0.4] }, { pos: [1.4, 1.1, 4.7], look: [-3.6, 1.6, -0.5] }, { pos: [0, 9.5, 5], look: [0, 0.4, 0] },
      ] },
    ][i] as Take;
    case 'pool': return { pos: [-3.1, 1.75, 2.1], look: [0.6, 1.1, 0], until: { pos: [0.4, 3.5, 8.8], look: [0, 1.55, 0] }, moon: [0.76, 0.46, 0.95], cinema: true };
    case 'family': return [
      { pos: [-1, 8.6, 17], look: [0, 1.4, 0], until: { pos: [-3, 4.4, 12.5], look: [-1, 1.5, 0] }, moon: [0.78, 0.5, 0.95], cinema: true },
      { pos: [-7.4, 2.2, 4.6], look: [-3.0, 1.7, -0.4], until: { pos: [1.0, 2.7, 9.2], look: [1.5, 1.75, -0.4] }, moon: [-0.8, 0.5, 0.8], cinema: true, dry: true },
      { pos: [0, 3.9, 14.2], look: [-0.4, 1.9, 0], moon: [0.78, 0.5, 1.0] },
    ][i] as Take;
    case 'gym': return [
      { pos: [0.4, 0.9, 5.6], look: [0, 0.6, 1.5], until: { pos: [0, 2.2, 9.6], look: [0, 1.75, 0] }, moon: [0.78, 0.5, 0.95], cinema: true },
      { pos: [0, 2.7, 10.6], look: [0, 2.0, 0], moon: [-0.8, 0.45, 0.95] },
      { pos: [-2.6, 1.9, 8.8], look: [0, 1.9, 0], until: { pos: [2.0, 2.4, 9.8], look: [0, 2.0, 0] }, moon: [0.8, 0.45, 0.95] },
    ][i] as Take;
    case 'thanks': return [
      { pos: [0, 3.4, 9.6], look: [0, 3.0, -2.9], until: { pos: [0, 3.2, 6.4], look: [0, 3.05, -2.9] }, moon: [0.8, 0.45, 0.8], cinema: true, dry: true },
      { pos: [-3.0, 3.5, 2.6], look: [-2.3, 3.4, -2.9], until: { pos: [2.6, 3.3, 3.6], look: [1.3, 3.1, -2.9] }, moon: [0.82, 0.55, 0.7], cinema: true },
      { pos: [0, 2.6, 10], look: [0, 1.8, 0], until: { pos: [0, 2.0, 7.0], look: [0, 1.6, 0] }, moon: [0.8, 0.45, 0.85], dry: true },
      { pos: [-2.2, 2.2, 7.6], look: [0, 1.8, 0], until: { pos: [0.6, 2.4, 8.4], look: [0, 1.9, 0] }, moon: [0.8, 0.45, 0.95] },
      { pos: [0, 3.4, 13], look: [0, 3.6, 0], moon: [-0.8, 0.45, 0.95] },
      { pos: [0, 3.0, 12], look: [0, 3.5, 0], until: { pos: [0, 3.0, 13.8], look: [0, 3.8, 0] }, moon: [0.8, 0.4, 0.95] },
    ][i] as Take;
    case 'game': return [
      { pos: [-0.9, 4.4, 20.5], look: [-0.9, 3.7, 0], moon: [-0.82, 0.62, 0.6] },
      { pos: [-1, 4.0, 19], look: [-1, 3.5, 0], moon: [-0.82, 0.62, 0.6] },
      { pos: [-0.9, 4.4, 20.5], look: [-0.9, 3.7, 0], moon: [-0.82, 0.62, 0.6] },
      { pos: [-1, 4.0, 19], look: [-1, 3.5, 0], moon: [-0.82, 0.62, 0.6] },
      { pos: [-6, 2.0, 12], look: [0, 3.0, 0], until: { pos: [-1, 4.0, 19], look: [-1, 3.7, 0] }, moon: [-0.82, 0.62, 0.6], dry: true },
      { pos: [-1, 4.0, 19], look: [-1, 3.7, 0], moon: [-0.82, 0.62, 0.6] },
    ][i > 5 ? 0 : i] as Take;
    case 'final': return [
      { pos: [0, 3.6, 17], look: [0, 3.9, 0], moon: [-0.78, 0.42, 1.0] },
      { pos: [2.6, 2.3, 9.8], look: [0, 2.3, 0.4], moon: [0.74, 0.42, 1.0] },
      { pos: [0, 2.6, 21], look: [0, 6.7, 0], moon: [0.74, -0.05, 1.15] },
      { pos: [0, 2.6, 21], look: [0, 6.7, 0], moon: [0.74, -0.05, 1.15] },
      { pos: [0, 2.6, 21], look: [0, 6.7, 0], moon: [0.74, -0.05, 1.15] },
      { pos: [0.4, 2.0, 7.4], look: [0, 1.75, 0.6], moon: [0.62, 0.4, 1.3], dry: true },
    ][Math.min(i, 5)] as Take;
  }
}

/** If the script has more moments than shots, it stays on the last one. */
function take(e: SceneId, i: number): Take { for (; i > 0; i--) { const k = takeFor(e, i); if (k) return k; } return takeFor(e, 0)!; }

/** With the Herald on stage the framing opens up: he goes on the left and the scoreboard on the right. */
const BRIDGE_GAME: Take = { pos: [1.4, 5.0, 24], look: [1.4, 1.2, 0], moon: [-0.84, 0.62, 0.6] };
const framing = () => { const { e, i, m } = current(); return e.id === 'bridge' && m.id.startsWith('game-') ? BRIDGE_GAME : take(e.id, i); };

const sky = new Sky(scene, [...new Set(Object.values(PLACE))], quality > 1 ? 2048 : 1024);
const book = new Book(), islands = new TwoIslands(), clothesline = new Clothesline(), voting = new Voting(), final = new Final(), rooftops = new Rooftops(), balloon = new BalloonJourney();
const court = new Court(), pool = new Pool(), family = new Family(), gym = new Gym(), thanks = new Thanks(), arena = new Arena(), screens = new Screens();
const WORLDS: [World, number, SceneId[]][] = [
  [book, PLACE.cover, ['notice', 'cover']], [court, PLACE.court, ['court']], [pool, PLACE.pool, ['pool']], [family, PLACE.family, ['family']], [gym, PLACE.gym, ['gym']], [thanks, PLACE.thanks, ['thanks']], [arena, PLACE.game, ['game']], [islands, PLACE.worlds, ['worlds', 'qr', 'bridge']],
  [rooftops, PLACE.messages, ['messages']], [balloon, PLACE.journey, ['journey']],
  [clothesline, PLACE.memories, ['memories']], [voting, PLACE.poll, ['poll']], [final, PLACE.final, ['final']],
];
for (const [m, x] of WORLDS) { m.root.position.x = x; scene.add(m.root); }
const moon = new Moon(); camera.add(moon.root);
const fireflies = new Fireflies(); scene.add(fireflies.root);
const reactions = new Reactions(); camera.add(reactions.root); reactions.root.position.z = -8;
const tomatoes = new Tomatoes(moon); camera.add(tomatoes.root);
const brokenHearts = new BrokenHearts();
const drawings = new Drawings(); camera.add(drawings.root); drawings.root.position.z = -8;
const herald = new Herald(); camera.add(herald.root); herald.root.position.z = -8; camera.add(herald.curtain);
herald.onCross = () => sound.sting('whoosh'); herald.onLand = () => { sound.silence = false; sound.sting('impact'); };
const speech = new Subtitles($('speech-bubble'));

/** Heart outline with evenly spaced points, starting at the bottom tip, so nobody ends up on top of anyone else. */
const HEART = (() => {
  const p = Array.from({ length: 721 }, (_, k) => { const q = Math.PI + (k / 720) * Math.PI * 2; return [16 * Math.sin(q) ** 3, 13 * Math.cos(q) - 5 * Math.cos(2 * q) - 2 * Math.cos(3 * q) - Math.cos(4 * q)]; });
  const length = [0]; for (let k = 1; k < p.length; k++) length.push(length[k - 1] + Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]));
  return Array.from({ length: 360 }, (_, k) => p[length.findIndex((l) => l >= (k / 360) * length[720])]);
})();
const lights = new Set<string>();
fireflies.nest = (i, n, t, id) => {
  const { e: { id: e }, i: shot } = current(), x0 = PLACE[e];
  // Lays them out in centered rows of `cols` columns
  const grid = (cols: number) => { const f = Math.floor(i / cols), at = Math.min(cols, n - f * cols); return { c: (i % cols) - (at - 1) / 2, f }; };
  switch (e) {
    case 'qr': { const cols = n > 9 ? 4 : 3, { c, f } = grid(cols); return V(x0 - 1.3 + c * (cols === 4 ? 1.75 : 2) + (f % 2) * 0.4, 5.1 - f * 1.05, 9); }
    case 'bridge': { const { c, f } = grid(4), z = shot === 2 ? 1.45 : 1.9; return V(x0 + c * z - (shot === 2 ? 0.6 : 0), 3.3 + f * 0.85, -0.6); }
    case 'memories': { const { c, f } = grid(8); return V(x0 + photoX(shot) + 0.3 + c * 0.78, 1.02 - f * 0.5, 2.2); }
    case 'court': { const { c, f } = grid(8); return V(x0 + c * 1.5, 0.45 - f * 0.6, 5.6); }
    case 'pool': { const { c, f } = grid(8); return V(x0 + c * 1.35, 4.5 + f * 0.7, -2.6); }
    case 'family': { const { c, f } = grid(9); return V(x0 + c * 1.6, 4.3 + f * 0.75, -2.0); }
    case 'gym': { const { c, f } = grid(8); return V(x0 + c * 1.2, 0.3 - f * 0.55, 4.6); }
    case 'thanks': { const a = (i / n) * Math.PI, r = 4.6 + (i % 2) * 0.7; return shot < 2 ? V(x0 + (i - (n - 1) / 2) * 1.1, 0.9, 0.6) : V(x0 + Math.cos(a) * r, 0.9 + Math.sin(a) * 2.6, -1.2); }
    case 'game': { const p = arena.spot(id); return p ? V(x0 + p.x, p.y, p.z) : V(x0, 1, 2); }
    case 'messages': { const { c, f } = grid(7); return V(x0 + c * 1.6, 0.9 - f * 0.75, 4.5); }
    case 'journey': { const a = (i / n) * 6.283 + t * 0.25, r = 1.9 + (i % 2) * 0.55; return V(x0 + balloon.basket.x + Math.cos(a) * r, balloon.basket.y - 0.15 + (i % 3) * 0.35, balloon.basket.z + Math.sin(a) * 1.3 + 0.4); }
    case 'poll': { const { c, f } = grid(7); return V(x0 + c * 1.75, 1.0 - f * 0.7, 5.2); }
    case 'final': {
      // In the last moment, everyone's fireflies draw the heart around the constellation
      if (shot === 3 || shot === 4 || (shot === 2 && lights.has(id))) {
        const [x, y] = HEART[Math.floor((i / n) * HEART.length)];
        return V(x0 + x * 0.3, 12.1 + y * 0.285, -5.6);
      }
      const a = (i / n) * 6.283 + t * 0.12; return V(x0 + Math.cos(a) * 3.6, 2.1 + Math.sin(a * 2) * 0.4, 0.8 + Math.sin(a) * 1.8);
    }
    default: { const { c, f } = grid(6); return V(x0 + c * 1.9, 5.2 + f, -1); }
  }
};

// ───────── Post-processing ─────────
const composer = new EffectComposer(render, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: quality > 1 ? 4 : 2 }));
composer.setPixelRatio(quality);
composer.addPass(new RenderPass(scene, camera));
const glow = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.3, 0.6, 1.45); composer.addPass(glow);
composer.addPass(new OutputPass());
function measure() {
  const w = innerWidth, h = innerHeight;
  render.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h;
  // On squarer screens the angle opens up so the sides are not cut off
  const halfWidth = Math.tan((34 * Math.PI) / 360) * Math.min(16 / 9, Math.max(1.5, 16 / 9));
  camera.fov = Math.max(34, (Math.atan(halfWidth / camera.aspect) * 360) / Math.PI);
  camera.updateProjectionMatrix();
}
addEventListener('resize', measure); measure();

// ───────── Camera ─────────
let cutCount = 0;
const cam = { p0: V(), m0: V(), p1: V(), m1: V(), pos: V(), look: V(), t: 1, dur: 1, arc: 0 };
function fly(immediate = false) {
  const { e, i } = current(), k = framing(), x = PLACE[e.id]; cutCount = 0;
  cam.p0.copy(cam.pos); cam.m0.copy(cam.look);
  cam.p1.set(...k.pos).x += x; cam.m1.set(...k.look).x += x;
  const d = cam.p0.distanceTo(cam.p1);
  cam.dur = d > 40 ? 3.6 : 2.2; cam.arc = d > 40 ? 6 : 0; cam.t = immediate ? 1 : 0;
}

// ───────── Moving forward ─────────
let subtitles = localStorage.getItem('subtitles') === '1', timer = 0, clock = 0, awake = false;
let isCalm = false;
/** While the Moon narrates the phones go almost dark; when she finishes they light up. */
function calm(on: boolean) { isCalm = on; net.send({ t: 'calm', on }); }
let left = false, stepCount = 0, sentSteps = -1;
let rays = 0, side = 0;
const team = new Team(); let sentProgress = '';
/** All team games progress the same way: by the average effort of whoever is connected. */
const isTeamwork = () => { const { m: { view: v }, i } = current(); return v.kind === 'taps' || v.kind === 'balloon' || (v.kind === 'planes' && i > 0) || (v.kind === 'bridge' && !v.game); };
const games = new Games('points-' + room, STORY.flatMap((x) => x.moments).filter((x) => secondsOf(x.view)).map((x) => x.view.kind));
const isGame = (id = line.id) => id.startsWith('game-');
/** The Moon's activities score until the winner is announced; after that, the total no longer changes. */
const PODIUM = STEPS.findIndex(({ m: { view: v } }) => v.kind === 'standings' && v.final);
const givesPoints = () => (PODIUM < 0 || step < PODIUM) && !isGame(current().m.id) && current().m.view.kind !== 'poll';
let scoreboardAt = 0, revealed = false;
// If the line is long, the phones need to know the computer is still there
setInterval(() => { if (isCalm) calm(true); }, 10000);

function goTo(n: number, o: { immediate?: boolean; silent?: boolean } = {}) {
  n = Math.max(0, Math.min(STEPS.length - 1, n));
  const previous = current(), before = previous.e.id, other = n !== step, toward = n < step ? -1 : 1;
  // Closing a vote settles the result; if nobody voted, there is nothing to react to
  let r = STEPS[n].m.reaction ? voting.close(POLLS[STEPS[n].i >> 2].id) : null;
  while (STEPS[n].m.reaction && !r) { n += toward; r = null; }
  step = n;
  const { e, m, n: place, i } = current();
  games.close();
  line = m.reaction && r ? m.reaction[r] : m.miss && !games.success ? m.miss : m;
  // The Herald enters by interrupting, unless he was already on screen
  const interrupts = other && !o.immediate && isGame(m.id) && !isGame(previous.m.id);
  // Two consecutive moments with the same shot are a single animation: it does not restart
  const continues = other && before === e.id && previous.i === i;
  if (!continues) { tm = 0; timing.startAt = interrupts ? INTERRUPTION.voice : before !== e.id ? 2.4 : 0.8; timing.startAt += m.wait ?? 0; timing.duration = line.voice ? sound.durationOf(line.id, line.voice) : 0; }
  timing.end = line.voice && !o.silent && sound.active ? -1 : 0;
  const asideTime = interrupts ? Math.max(3, Math.min(4.4, INTERRUPTION.voice + timing.duration - 0.3)) : 0;
  if (interrupts) herald.interrupt(asideTime);
  sound.silence = interrupts;
  if (isGame()) speech.put(line.voice ?? '', sound.words(line.id, line.voice ?? '') ?? estimate(line.voice ?? '', sound.durationOf(line.id, line.voice ?? '')), interrupts ? INTERRUPTION.landTime - INTERRUPTION.voice : 0);
  localStorage.setItem('place', m.id);
  if (e.id === 'memories' && PHOTOS[i].reveal === 'all') reveal.start(i, people); else reveal.finish();
  if (e.id !== 'final' || i < 3) lights.clear();
  paintLights();
  calm(!!line.voice && !o.silent && sound.active && m.view.kind !== 'room');
  fireflies.pinned = m.view.kind === 'poll'; paintSides();
  if (!continues && m.view.kind === 'steps') { stepCount = 0; islands.stroll = null; sendSteps(0, true); }
  if (!continues && isTeamwork()) { team.start(); progress(0, true); }
  if (previous.m.view.kind === 'drawing' && other) drawings.clear();
  const seconds = secondsOf(m.view);
  if (seconds) { games.start(m.view.kind, seconds, connectedPeople().map((p) => p.id)); if (m.view.kind === 'portrait') drawings.empty(); if (m.view.kind === 'bridge') islands.amount = 0; } else if (m.view.kind === 'standings') games.standings();
  if (seconds || m.view.kind === 'standings') { revealed = i === 5; sendScoreboard(); }
  if (!continues || o.immediate) {
    // Far away or with a hard cut: a blink to black instead of crossing the whole sky
    if (!o.immediate && other && (interrupts || Math.abs(PLACE[e.id] - PLACE[before]) > 100 || take(e.id, i).dry)) screens.black(() => fly(true)); else fly(o.immediate);
  }
  screens.putPhotos(e.id === 'final' && i === 4 ? undefined : m.photos, take(e.id, i).moon[0] < 0);
  if (e.id === 'court' && (i === 4 || i === 5)) screens.buildCredits(STAGE_TEXT.theEnd, [], []);
  if (e.id === 'final' && i === 4) screens.buildCredits(TITLE, people.map((p) => p.name), STORY.flatMap((x) => x.moments).flatMap((x) => x.id === 'final-5' ? x.photos ?? [] : []));
  if (!continues) setMood(before !== e.id && Math.abs(PLACE[e.id] - PLACE[before]) > 40 && !interrupts, !!o.silent); rays = 0;
  drawings.withPhotos = !!m.photos?.length && take(e.id, i).moon[0] > 0; drawings.showGallery = m.view.kind === 'gallery' || m.view.kind === 'portrait' || m.id === 'game-portrait-end'; drawings.winnersOnly = m.id === 'game-portrait-end'; sendView();
  $('ready').classList.remove('display');
  clearTimeout(timer);

  $('step-number').textContent = String(step + 1); $('step-total').textContent = String(STEPS.length);
  // The little moon of the counter grows from new to full as the story progresses
  const phase = STEPS.length > 1 ? step / (STEPS.length - 1) : 1, rx = Math.abs(1 - 2 * phase) * 9;
  $('step-light').setAttribute('d', `M12 3A9 9 0 0 1 12 21A${rx.toFixed(2)} 9 0 0 ${phase < 0.5 ? 0 : 1} 12 3Z`);

  const poster = $('act');
  poster.classList.remove('display');
  if (e.title && place === 0 && before !== e.id) {
    setTimeout(() => {
      if (current().e.id !== e.id) return;
      poster.classList.toggle('right', take(e.id, 0).moon[0] < 0);
      poster.children[0].textContent = e.act ?? ''; poster.children[1].textContent = e.title!;
      poster.classList.add('display'); setTimeout(() => poster.classList.remove('display'), 4600);
    }, o.immediate ? 0 : interrupts ? (asideTime + 0.7) * 1000 : 1300);
  }
  $('qr').hidden = e.id !== 'qr';
  paintSubtitle();
  sound.hush();
  if (line.voice && !o.silent) timer = window.setTimeout(say, interrupts ? INTERRUPTION.voice * 1000 : (before !== e.id ? 2300 : 700) + (m.wait ?? 0) * 1000);
}
/** The gallery includes who drew, which is only known here. */
function sendView() {
  const v = current().m.view; const view: View & Preload = v.kind === 'gallery' ? { ...v, authors: drawings.order().flatMap((q) => people.filter((p) => p.id === q && games.round.has(q))).map(({ id, name, color }) => ({ id, name, color })) } : { ...v };
  // Phones store from the beginning the photo they are going to wipe clean
  view.preload = PHOTOS.filter((f) => f.src && f.reveal === 'all').map((f) => f.src);
  net.send({ t: 'view', view });
}
/** Music and opening hit of the moment. The record scratch waits for the silence of the scene to end. */
function setMood(far: boolean, silent: boolean) {
  const { e, i, m } = current(), g = secondsOf(m.view) ? 'record' : stingFor(e.id, i), enter = () => { sound.theme(themeFor(e.id, i, POLLS[i >> 2]?.theme)); if (g && !silent) sound.sting(g); };
  clearTimeout(clock);
  if (far && !silent) sound.sting('whoosh');
  if (g === 'record' && m.wait) clock = window.setTimeout(enter, m.wait * 1000); else enter();
}
/** Closing touch when the Moon finishes the line. */
function playOutro() {
  const { e, i, m } = current();
  if (e.id === 'thanks' && i === 2) sound.sting('applause');
  else if (m.id === 'final-5') sound.sting('clapper');
  else if (m.reaction && line === m.reaction.correct) sound.effect('correct', 500, (f) => f.correct());
  else if (m.reaction && line === m.reaction.miss) sound.sting('trombone');
}
function say() {
  if (line.voice) void sound.talk(line.id, line.voice, () => { $('ready').classList.add('display'); timing.end = 0; calm(false); playOutro(); }, isGame());
}
function paintSubtitle() {
  const s = $('subtitle'), v = line.voice;
  s.hidden = !subtitles || !v || isGame(); s.textContent = v ?? '';
}
const next = () => {
  if (!awake) { awake = true; sound.activate(); }
  // If the photo is still foggy, the first → finishes cleaning it and the second moves forward
  if (reveal.pending && tm > 1) { reveal.complete(); return; }
  // Challenge lost: the tale does not go on, it repeats
  goTo(current().m.miss && !games.success ? step - 1 : step + 1);
};

// ───────── Warm up before starting ─────────
// Goes before the network: it uses fake guests that must not mix with the real ones
{
  const x = { id: '-', name: STAGE_TEXT.sampleName, color: 0, ready: false, connected: true }, remove = reactions.sample(), removeTomato = tomatoes.sample();
  fireflies.put([x]); final.putWishes([{ ...x, text: STAGE_TEXT.sampleName }]); drawings.portray(x.id, [[4, 20, 20, 90, 90]], COLORS[0], STAGE_TEXT.sampleName);
  arena.people = [{ id: x.id, color: COLORS[0], wins: true, height: 1 }]; arena.update(0, 0, '', 0, 0);
  await warmUp(render, composer, scene, camera, WORLDS.map(([m, x0]) => ({ root: m.root, x: x0 })), [sky.root, moon.root, fireflies.root, reactions.root, tomatoes.root, drawings.root, herald.root, herald.curtain]);
  remove(); drawings.empty(); removeTomato(); final.putWishes([]); arena.people = []; arena.update(0, 0, '', 0, 0);
  fireflies.put([]); fireflies.update(0, 0, false, camera, innerHeight);
}

// ───────── Network ─────────
let people: Guest[] = [];
const notice = (x: string | null) => { $('notice').hidden = !x; $('notice').textContent = x ?? ''; };
const net = new Connection(room, () => ({ t: 'hello', role: 'host', hostKey }), (m) => {
  if ((m.t === 'reaction' || (m.t === 'tap' && m.n) || (m.t === 'drawing' && m.strokes.length)) && givesPoints()) games.participate(current().m.id, m.id, m.t === 'drawing');
  switch (m.t) {
    case 'people': {
      const before = new Set(people.filter((p) => p.connected).map((p) => p.id));
      people = m.people; fireflies.put(people); reveal.peopleChanged(people); paintLights();
      const online = people.filter((p) => p.connected), readyCount = online.filter((p) => p.ready).length;
      online.forEach((p) => { if (!before.has(p.id)) sound.effect('join', 120, (f) => f.join(p.color)); });
      $('qr-people').textContent = !online.length ? STAGE_TEXT.scanToJoin
        : readyCount === online.length ? (online.length === 1 ? STAGE_TEXT.firstReady : STAGE_TEXT.everyoneReady(online.length))
        : STAGE_TEXT.joined(online.length, readyCount);
      break;
    }
    case 'reaction': if (current().e.id === 'family' && current().i === 1) family.animate(1 / (Math.max(1, people.filter((p) => p.connected).length) * 7)); {
      const q = fireflies.onScreen(m.id, camera), a = half(), p = people.find((x) => x.id === m.id), name = p?.name ?? '', color = COLORS[p?.color ?? 0];
      fireflies.hop(m.id);
      // The tomato sounds when it lands, not when it leaves
      if (m.r === 'tomato') { tomatoes.throwIt(q.x, q.y, camera, name, color); sound.effect('throw', 150, (f) => f.throwIt(0.6)); break; }
      if (m.r === 'broken') brokenHearts.throwIt(q.x, q.y, name, color); else reactions.throwIt(m.r, q.x * a * camera.aspect, q.y * a);
      sound.effect(m.r, 180, (f) => f.reaction(m.r)); break;
    }
    case 'tap': {
      fireflies.hop(m.id);
      const v = current().m.view.kind;
      if (v === 'steps') { stepCount += m.n; if ((islands.stroll ?? 0) < 1) sound.effect('step', 170, (f) => f.step(left = !left)); break; }
      if (!m.n) break;
      const who = people.find((p) => p.id === m.id), color = COLORS[who?.color ?? 0], view = current().m.view;
      if (view.kind === 'taps') {
        team.tap(m.id, m.n * 0.13);
        if (view.motif === 'ball') court.hit(color);
        else if (view.motif === 'dumbbell') { gym.addPush(m.n); sound.effect('dumbbell', 150, (f) => f.dumbbell(0.5)); }
        else for (let k = 0; k < m.n; k++) thanks.sendWish(color);
      } else if (view.kind === 'balloon') team.tap(m.id, m.n * 0.17);
      else if (view.kind === 'planes') { team.tap(m.id, 0.42); sound.effect('plane', 150, (f) => f.plane(0.6)); rooftops.throwIt(side++ % 2 ? 'she' : 'he', color, who?.name); }
      else if (view.kind === 'bridge') {
        if (view.game) { if (games.phase !== 'playing') break; games.add(m.id, m.n); } else team.tap(m.id, m.n * 0.13);
        sound.effect('hammer', 110, (f) => f.hammer(islands.amount, 0.6));
      }
      break;
    }
    case 'drawing': {
      const p = people.find((x) => x.id === m.id); if (!p) break;
      if (current().m.view.kind === 'portrait') { if (games.phase === 'playing' && !m.strokes.length) { drawings.takeDown(m.id); games.round.delete(m.id); } else if (games.phase === 'playing') { drawings.portray(m.id, m.strokes, COLORS[p.color], p.name); games.put(m.id, 1); sound.effect('drawing', 900, (f) => f.vote(3, 0.4)); } break; }
      if (m.strokes.length) drawings.put(m.strokes, COLORS[p.color], p.name, fireflies.onScreen(m.id, camera)); fireflies.hop(m.id); sound.effect('drawing', 200, (f) => f.lantern(0.6)); break;
    }
    case 'choose': games.choose(m.id, m.who); if (!m.who) break; fireflies.hop(m.id); sound.effect('vote', 120, (f) => f.vote(2)); break;
    case 'points': {
      const before = games.round.get(m.id) ?? 0; games.put(m.id, m.n);
      if (m.n > before) { fireflies.hop(m.id); if (games.which === 'stars') { const q = fireflies.onScreen(m.id, camera); reactions.throwIt('star', q.x * half() * camera.aspect, q.y * half()); } sound.effect('points', 120, (f) => f.vote(Math.min(4, Math.floor(m.n / 6)), 0.6)); } break;
    }
    case 'wipe': reveal.stroke(m.id, m.pts); break;
    case 'tile': reveal.ready(m.id, m.i); break;
    case 'light': if (current().m.view.kind === 'lights' && !lights.has(m.id)) { lights.add(m.id); fireflies.hop(m.id); sound.bell(lights.size + 1, 0.16); paintLights(); } break;
    // While voting they fly along the bottom, so they do not cover the towers
    case 'move': if (current().m.view.kind === 'gallery' && !isCalm) guided.set(m.id, { x: m.x, y: m.y, tm });
      fireflies.move(m.id, m.x, current().m.view.kind === 'poll' ? 0.42 + m.y * 0.5 : m.y); break;
    case 'votes': {
      const before = voting.tallies[m.poll] ?? [], i = m.tally.findIndex((n, k) => n > (before[k] ?? 0));
      if (i >= 0) sound.effect('vote', 120, (f) => f.vote(i));
      voting.tallies[m.poll] = m.tally;
      const c = POLLS.find((x) => x.id === m.poll)?.answer; if (m.voterChoices && typeof c === 'number') games.respond(m.poll, m.voterChoices, c); break;
    }
    case 'wishes': {
      if (m.wishes.length) sound.effect('lantern', 400, (f) => f.lantern());
      final.putWishes(m.wishes); break;
    }
    case 'rejected': notice(STAGE_TEXT.roomTaken); net.close(); break;
  }
}, (ok) => {
  if (ok) { net.send({ t: 'calm', on: isCalm }); sendView(); notice(null); }
  else notice(STAGE_TEXT.noConnection);
});
tomatoes.onImpact = () => sound.effect('tomato', 90, (f) => f.reaction('tomato'));
court.onHit = () => sound.effect('racket', 90, (f) => f.racket(0.7)); pool.onCrash = () => sound.effect('poolBall', 60, (f) => f.poolBall(0.6));
const reveal = new Reveal(clothesline, fireflies, (mural) => net.send({ t: 'mural', mural }), (h) => sound.bell(h, 0.14), () => sound.fanfare());
function paintLights() {
  const online = people.filter((p) => p.connected), n = online.filter((p) => lights.has(p.id)).length;
  final.lights = online.length ? n / online.length : null;
  $('lights').hidden = current().m.view.kind !== 'lights';
  $('lights').querySelector('p')!.textContent = !online.length ? STAGE_TEXT.raisePhones : n < online.length ? STAGE_TEXT.lightsOn(n, online.length) : STAGE_TEXT.allLightsOn;
}
/** Each tap is a small step. If nobody taps they arrive on their own, only slower. */
function steps() {
  if (current().m.view.kind !== 'steps') { islands.stroll = null; return; }
  const n = people.filter((p) => p.connected).length;
  if (!n) { islands.stroll = null; return; }
  islands.stroll = Math.min(1, stepCount / Math.max(16, n * 14) + Math.max(0, timing.end - 2) / 18);
  sendSteps(islands.stroll);
}
function sendSteps(v: number, force = false) {
  const p = Math.round(v * 25) / 25;
  if (force || p !== sentSteps) { sentSteps = p; net.send({ t: 'bridge', amount: p }); }
}
const connectedPeople = () => people.filter((p) => p.connected);
/** Half the height visible 8 units away from the camera. */
const half = () => Math.tan((camera.fov * Math.PI) / 360) * 8;
let advanced = 0;
/** Carries the progress of the team game to the scene and the phones. */
function progress(p: number, force = false) {
  const { m: { view } } = current(), online = connectedPeople().length, f = online ? team.strength : null;
  if (view.kind === 'taps') { court.amount = gym.amount = thanks.amount = p; court.strength = gym.strength = f; }
  else if (view.kind === 'planes') rooftops.amount = p; else if (view.kind === 'bridge') islands.amount = p; else if (view.kind === 'balloon') { balloon.altitude = p; balloon.heat = f ?? 0.4; }
  if (force) advanced = 0;
  if (Math.floor(p * 13) > Math.floor(advanced * 13)) sound.bell(Math.floor(p * 10), 0.15);
  if (advanced < 1 && p >= 1) sound.effect('achievement', 1000, (x) => x.achievement());
  advanced = p;
  const q = Math.round(p * 25) / 25, n = p >= 1 || isCalm || team.strength > 0.66 ? 1 : team.strength > 0.22 ? 0.5 : 0, key = q + ' ' + n;
  if (force || key !== sentProgress) { sentProgress = key; net.send({ t: 'bridge', amount: q, strength: n }); }
}
let paintedAt = 0;
function collaborate(dt: number) {
  const on = isTeamwork(), online = connectedPeople(), playing = on && !isCalm && !sound.talking, { m: { view } } = current();
  if (on) {
    if (playing && online.length) {
      // In padel, as soon as they stop tapping the bars drain and everyone's progress goes back
      const padel = view.kind === 'taps' && view.motif === 'ball';
      team.update(dt, online.map((p) => p.id), view.kind === 'balloon' ? 0.05 : padel ? 0.14 : 0, padel ? 1.6 : 0);
    }
    // With no phones the scene completes itself
    else if (!online.length && timing.end > 0) team.amount = segment(timing.end, 0, 9);
    progress(team.amount);
  }
  const ready = team.amount >= 1, cold = playing && online.length && !ready ? 1 - team.strength : 0;
  $('ice').style.opacity = Math.max(0, cold * 1.15 - 0.15).toFixed(2); $('team').hidden = !playing || !online.length;
  if ($('team').hidden || (paintedAt += dt) < 0.1) return; paintedAt = 0;
  $('team-text').textContent = ready ? STAGE_TEXT.teamDone : team.strength < 0.3 ? (online.length > 1 ? STAGE_TEXT.freezingHelp : STAGE_TEXT.freezingFaster) : team.strength < 0.7 ? STAGE_TEXT.faster : STAGE_TEXT.keepGoing;
  $('team-progress').style.width = `${team.amount * 100}%`;
  const box = $('team-people'); while (box.children.length > online.length) box.lastChild!.remove();
  online.forEach((p, k) => {
    let c = box.children[k] as HTMLElement; if (!c) { c = document.createElement('span'); c.append(document.createElement('i'), document.createElement('b')); box.append(c); }
    const a = ready ? 1 : team.from(p.id); c.style.setProperty('--c', COLORS[p.color]); (c.children[0] as HTMLElement).style.width = `${a * 100}%`; c.children[1].textContent = p.name; c.classList.toggle('asleep', a < 0.12);
  });
}

// ───────── Minigames ─────────
/** The final result also counts whoever played and now has a sleeping phone: they do not lose their prize. */
const competing = () => { const { view: v } = current().m; return v.kind === 'standings' && v.final ? people.filter((p) => p.connected || games.total(p.id)) : connectedPeople(); };
function sendScoreboard() {
  scoreboardAt = 0; const { m: { view } } = current();
  net.send({ t: 'scoreboard', scoreboard: { rows: games.rows(competing().map((p) => p.id)), phase: view.kind === 'standings' && view.final ? (revealed ? 'podium' : 'closed') : view.kind === 'standings' && !games.success ? 'lost' : games.phase } });
}
/** Portrait vote: where each person is dragging their firefly, from -1 to 1 inside the gallery. */
const guided = new Map<string, { x: number; y: number; tm: number }>(); let perching = false;
/** Each firefly follows the finger; when released it perches on the chosen portrait, and those yet to vote wait below. */
function perchAll() {
  const isVoting = current().m.view.kind === 'gallery'; drawings.behind = isVoting;
  if (!isVoting) { if (perching) { perching = false; guided.clear(); fireflies.perches.clear(); fireflies.destination.clear(); } return; }
  perching = true; const online = connectedPeople(), z = drawings.zone, a = half(), missing = online.filter((p) => !games.choiceOf(p.id)), turn = new Map<string, number>(), step = Math.min(1.1, (z.w * 1.05) / Math.max(1, missing.length));
  for (const p of online) {
    const g = guided.get(p.id), q = games.choiceOf(p.id), s = q && drawings.spot(q); let x: number, y: number, perch = { scale: 0.75, name: true };
    if (games.phase === 'playing' && g && tm - g.tm < 0.8) { x = z.x + (g.x * z.w) / 2; y = z.y - (g.y * z.h) / 2; }
    else if (s) {
      // Up to four per row on the top edge, like birds on a wire
      const k = turn.get(q) ?? 0, n = games.votes(q), f = Math.floor(k / 4), at = Math.min(4, n - f * 4); turn.set(q, k + 1);
      x = s.x + ((k % 4) - (at - 1) / 2) * s.w * 0.46; y = s.y + s.h * (0.98 - f * 0.3); perch = { scale: Math.min(0.75, s.w * 0.9), name: false };
    } else { if (missing.length > 6) perch = { scale: 0.56, name: true }; x = z.x + (missing.indexOf(p) - (missing.length - 1) / 2) * step; y = Math.max(-a * 0.84, z.y - z.h / 2 - a * 0.09); }
    // Slightly closer to the camera than the portraits, at the same point on screen
    fireflies.perches.set(p.id, perch); fireflies.destination.set(p.id, V(x, y, -8).multiplyScalar(7 / 8).applyMatrix4(camera.matrixWorld));
  }
}
function compete(dt: number) {
  const { e, i, m: { view } } = current(), playing = !!secondsOf(view), shows = playing || view.kind === 'standings', online = competing(), ids = online.map((p) => p.id), podium = e.id === 'game' && (i === 4 || i === 5), portraits = view.kind === 'portrait' || view.kind === 'gallery';
  $('scoreboard').hidden = !shows || !online.length || !games.success && !playing || (podium && !revealed) || (playing && (isCalm || sound.talking)); $('winner').hidden = !(podium && revealed && online.length);
  if (!shows) return;
  if (playing && !isCalm && !sound.talking && (tm > 1.5 || !line.voice)) {
    games.people = ids;
    if (games.update(dt)) { sound.effect('whistle', 500, (f) => f.whistle(true)); sendScoreboard(); }
    else if ((scoreboardAt += dt) > 1.2 && games.phase === 'playing') sendScoreboard();
  }
  if (drawings.showGallery && view.kind !== 'portrait') drawings.count((id) => games.votes(id), games.phase !== 'playing');
  if (view.kind === 'bridge') islands.amount = games.people.length ? games.progress() : 0;
  if (podium && !revealed && timing.end > 0.9) {
    revealed = true; sendScoreboard(); sound.sting('revelation'); sound.sting('applause'); sound.fanfare();
  }
  arena.revealed = revealed;
  const winners = games.winners(ids), max = Math.max(1, ...ids.map((id) => games.total(id))), limit = Math.max(games.best(), view.kind === 'stars' ? 12 : 250), rows = games.rows(ids);
  const progressNow = games.progress(), missing = games.rigged ? [] : games.missing().flatMap((id) => online.find((p) => p.id === id)?.name || []);
  const isVoting = view.kind === 'gallery', votedCount = games.votedCount(), voters = games.voters();
  $('scoreboard-goal').hidden = !playing || !secondsOf(view) || !(games.quota || (isVoting && voters)); $('scoreboard-progress').style.width = `${(isVoting ? votedCount / Math.max(1, voters) : progressNow) * 100}%`;
  // Names appear halfway through the challenge, when it is clear who has not helped
  $('scoreboard-line').textContent = isVoting ? STAGE_TEXT.votes(votedCount, voters) : progressNow >= 1 ? STAGE_TEXT.taleSaved : games.phase === 'playing' && games.remaining > (secondsOf(view) ?? 0) * 0.6 ? STAGE_TEXT.needEveryone : missing.length ? STAGE_TEXT.missing(missing) : STAGE_TEXT.almostThere;
  arena.people = online.map((p) => ({ id: p.id, color: COLORS[p.color], wins: winners.includes(p.id), height: podium ? games.total(p.id) / max : games.phase === 'playing' ? (games.round.get(p.id) ?? 0) / limit : (rows.find((f) => f.id === p.id)?.round ?? 0) / 100 }));
  $('scoreboard').classList.toggle('solo', portraits); if ($('scoreboard').hidden) return;
  const seconds = Math.ceil(games.remaining), who = (id: string) => online.find((p) => p.id === id);
  $('scoreboard-title').textContent = playing ? (games.phase === 'playing' ? `${seconds}` : games.success ? STAGE_TEXT.passed : STAGE_TEXT.failed) : podium ? STAGE_TEXT.totalPoints : STAGE_TEXT.standings; $('scoreboard').classList.toggle('hurry', playing && seconds <= 5 && games.phase === 'playing'); $('scoreboard').classList.toggle('clock', playing && games.phase === 'playing');
  const key = rows.map((f) => `${f.id}${f.round}/${f.points}`).join() + games.phase + podium; if (key !== paintedScoreboard) {
    paintedScoreboard = key;
    $('scoreboard-rows').replaceChildren(...rows.slice(0, podium ? 12 : 8).map((f) => {
      const li = document.createElement('li'), p = who(f.id); li.style.setProperty('--c', COLORS[p?.color ?? 0]);
      const nameTag = document.createElement('span'), n = document.createElement('b'), more = document.createElement('em');
      nameTag.textContent = p?.name ?? ''; n.textContent = String(games.phase === 'playing' ? f.round : f.points); more.textContent = games.phase === 'playing' || podium ? '' : `+${f.round}`; li.classList.toggle('wins', podium && winners.includes(f.id)); li.append(nameTag, more, n); return li;
    }));
  }
  if (!$('winner').hidden && $('winner').dataset.from !== key) { $('winner').dataset.from = key; const n = winners.map((id) => who(id)?.name ?? ''); $('winner').textContent = n.length ? STAGE_TEXT.winners(n) : STAGE_TEXT.nobodyWon; if (n.length) { const s = document.createElement('small'); s.textContent = STAGE_TEXT.winnerPoints(max, n.length); $('winner').append(s); } }
}
let paintedScoreboard = '';

/** The sides of the vote: each person takes their firefly to their answer. */
function paintSides() {
  const v = current().m.view, on = v.kind === 'poll' && !v.closed; $('sides').hidden = !on; if (!on || v.kind !== 'poll') return;
  $('sides').replaceChildren(...v.options.map((o, k) => { const d = document.createElement('div'), s = document.createElement('span'); d.style.setProperty('--c', ['#3f8f9c', '#f0705c', '#f2b04c', '#8a6bbd'][k % 4]); s.textContent = o; if (v.options.length === 2) d.className = k ? 'right' : 'left'; d.append(s); return d; }));
}
/** The warning covers the world, so the fireflies go on top. They are not shown during the credits. */
function paintOverlay(t: number) {
  const box = $('overlay'), on = !$('warning').hidden && $('credits').hidden, online = on ? connectedPeople() : [];
  while (box.children.length > online.length) box.lastChild!.remove();
  online.forEach((p, k) => {
    let c = box.children[k] as HTMLElement; if (!c) { c = document.createElement('div'); c.append(document.createElement('i'), document.createElement('span')); box.append(c); }
    const q = fireflies.onScreen(p.id, camera); c.style.setProperty('--c', COLORS[p.color]); c.children[1].textContent = p.name;
    c.style.transform = `translate(${(q.x * 0.5 + 0.5) * innerWidth}px, ${(0.5 - q.y * 0.5) * innerHeight + Math.sin(t * 2 + k) * 4}px)`;
  });
}

// ───────── Keyboard (and presentation remote) ─────────
$('help').innerHTML = `<div><h2>${STAGE_TEXT.controls}</h2><dl>${STAGE_TEXT.help.map(([key, action]) => `<dt>${key}</dt><dd>${action}</dd>`).join('')}</dl></div>`;
addEventListener('keydown', (ev) => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const k = ev.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { ev.preventDefault(); if (!ev.repeat) next(); return; }
  if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { ev.preventDefault(); if (!ev.repeat) { sound.activate(); goTo(step - 1); } return; }
  switch (k.toLowerCase()) {
    case 'home': goTo(0); break;
    case 'z': if (ev.shiftKey && !ev.repeat) { $('help').hidden = true; goTo(0); } break;
    case 'r': sound.activate(); say(); break;
    case 's': subtitles = !subtitles; localStorage.setItem('subtitles', subtitles ? '1' : '0'); paintSubtitle(); break;
    case 'm': sound.music = !sound.music; break;
    case 'q': $('qr').hidden = !$('qr').hidden; break;
    case 'f': document.fullscreenElement ? void document.exitFullscreen() : void document.documentElement.requestFullscreen(); break;
    case 'x': if (ev.shiftKey) { net.send({ t: 'reset' }); games.wipe(); notice(STAGE_TEXT.wasReset); setTimeout(() => notice(null), 2500); } break;
    case 'h': $('help').hidden = !$('help').hidden; break;
    case 'escape': $('help').hidden = true; break;
  }
});
canvasEl.addEventListener('click', next);
let mouse = 0;
addEventListener('mousemove', () => { document.body.classList.remove('still'); clearTimeout(mouse); mouse = window.setTimeout(() => document.body.classList.add('still'), 1800); });

// ───────── Loop ─────────
let t = 0;
const moonPos = { x: 0.68, y: 0.42, s: 1.25 };
function advance(dt: number) {
  t += dt; tm += dt; if (timing.end >= 0) timing.end += dt;
  const { e, i, m } = current(), k = framing(), center = PLACE[e.id];

  if (cam.t >= 1 || k.until) {
    const c = k.cuts?.[timing.end > 0.8 ? 0 : Math.floor(tm / (k.each ?? 2)) % k.cuts.length], nc = c ? k.cuts!.indexOf(c) : 0;
    if (c && nc !== cutCount) { cutCount = nc; cam.p1.set(...c.pos).x += center; cam.m1.set(...c.look).x += center; cam.t = 1; }
    if (k.until && Math.abs(cam.p1.x - center) < 60) {
      const u = smooth(segment(tm, 0.3, Math.max(4, timing.startAt + timing.duration)));
      cam.p1.set(...k.pos).lerp(V(...k.until.pos), u).x += center; cam.m1.set(...k.look).lerp(V(...k.until.look), u).x += center;
    }
  }
  cam.t = Math.min(1, cam.t + dt / cam.dur);
  const q = smooth(cam.t);
  cam.pos.lerpVectors(cam.p0, cam.p1, q); cam.pos.y += Math.sin(q * Math.PI) * cam.arc; cam.pos.z += Math.sin(q * Math.PI) * cam.arc * 1.2;
  cam.look.lerpVectors(cam.m0, cam.m1, q);
  camera.position.copy(cam.pos).add(V(Math.sin(t * 0.21) * 0.16, Math.sin(t * 0.29) * 0.1, 0));
  camera.lookAt(cam.look); camera.updateMatrixWorld();

  screens.update(dt, t, e.id, i, tm, herald.interrupts || !!k.cinema && !(timing.end > 0.4));
  // Movie thunder on arriving at the family's house
  if (e.id === 'family' && i === 0 && rays < 2 && tm > timing.at(rays ? 0.8 : 0.3)) { rays++; screens.lightning(); sound.effect('thunder', 500, (f) => f.thunder()); }
  steps(); collaborate(dt); compete(dt); reveal.update(dt, sound.talking || tm < 2.5);
  // Only the worlds near the camera are drawn
  for (const [w, x, ids] of WORLDS) {
    w.root.visible = Math.abs(x - cam.pos.x) < 62;
    if (w.root.visible || ids.includes(e.id)) w.update(dt, t, e.id, e.id === 'bridge' && line.id === 'game-miss' ? 0 : i, tm);
  }
  sky.update(dt, t, PALETTES[skyOf(e.id, i)], camera.position, Math.abs(cam.pos.x - center) < 45 ? (e.id === 'memories' || e.id === 'journey' ? cam.look.x : center) : cam.pos.x,
    moonPos.x, LAMPS[e.id] ?? [], e.id === 'memories' || e.id === 'journey' ? cam.m1.x : center, innerHeight * quality);

  const depth = 6, hh = Math.tan((camera.fov * Math.PI) / 360) * depth, hw = hh * camera.aspect;
  moonPos.x = approach(moonPos.x, k.moon[0], 2.2, dt); moonPos.y = approach(moonPos.y, k.moon[1], 2.2, dt); moonPos.s = approach(moonPos.s, k.moon[2], 2.2, dt);
  moon.root.position.set(moonPos.x * hw, moonPos.y * hh, -depth);
  moon.root.scale.setScalar(moonPos.s * 0.82);
  moon.glow = e.id === 'final' || e.id === 'messages' ? 0.75 : 0.42;
  moon.asleep = e.id === 'cover' && i === 0;
  moon.fall = moonPos.x > 0.3 ? -1 : 1;
  moon.mouth = isGame() ? 0 : sound.level();
  herald.visible = isGame(m.id); herald.mouth = isGame() ? sound.level() : 0; herald.fury = line.id === 'game-miss' ? 1 : 0; herald.update(dt, t, half() * camera.aspect, half());
  $('blackout').classList.toggle('display', line.id === 'game-miss');
  // When the voice stops, the last line stays for a moment
  speech.update(!herald.visible || !line.voice ? -1 : sound.talking ? sound.second() : timing.end > 0 && timing.end < 1.2 && sound.active ? 1e3 : -1); $('speech-bubble').classList.toggle('rise', !$('winner').hidden);
  const toCenter = -Math.sign(Math.abs(k.moon[0]) < 0.1 ? 0 : k.moon[0]);
  const looksAtAudience = sound.talking && t % 7 < 4.5;
  moon.gaze.x = approach(moon.gaze.x, moon.asleep ? 0 : toCenter * (looksAtAudience ? 0.25 : 1), 4, dt);
  moon.gaze.y = approach(moon.gaze.y, moon.asleep ? 0 : looksAtAudience ? 0 : -0.5, 4, dt);
  moon.update(dt, t); tomatoes.update(dt);

  fireflies.size = e.id === 'game' ? 1.35 : 1;
  fireflies.update(dt, t, !k.cinema && e.id !== 'memories' && (e.id !== 'final' || i >= 2) && !(e.id === 'bridge' && i === 2), camera, innerHeight * quality);
  perchAll(); paintOverlay(t); drawings.update(dt, t, half() * camera.aspect, half());
  reactions.update(dt, t, half());
  glow.strength = lerp(glow.strength, e.id === 'final' || e.id === 'messages' ? 0.42 : 0.34, 1 - Math.exp(-2 * dt));
}

$('qr-img').innerHTML = await QRCode.toString(link, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#1a2150', light: '#0000' } });
// The link is not shown, only the code. A local copy does warn, because phones could not open it
const local = /^https?:\/\/(localhost|127\.)/.test(link); $('qr-url').hidden = !local;
if (local) $('qr-url').textContent = STAGE_TEXT.localCopy;
const saved = STEPS.findIndex((p) => p.m.id === (params.get('at') ?? localStorage.getItem('place')));
goTo(Math.max(0, saved), { immediate: true, silent: true });
if (step > 0) awake = false;
fly(true);
advance(30); tm = 0; // settles colors and positions before the first frame

if (params.has('manual')) {
  // For tests: the clock is moved by the tester, not by the screen
  (window as any).__pres = { team, games, arena, drawings, herald, court, pool, family, gym, thanks, screens, LINES, line: () => line, goTo, advance, draw: () => composer.render(), fireflies, calm, reveal, lights, final, reactions, camera, glow, composer, steps: STEPS.map((p) => p.m.id), islands, rooftops, tomatoes, moon, balloon, voting, timing, state: () => ({ step, tm, people, tallies: voting.tallies, amount: islands.amount }), render, sound };
} else {
  let last = performance.now();
  render.setAnimationLoop((now) => { advance(Math.min(0.05, (now - last) / 1000)); last = now; composer.render(); });
}
void openCurtain();
