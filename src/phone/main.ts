import './styles.css';
import type { Continuous } from '../shared/effects';
import { Connection } from '../shared/connection';
import { ERASER, COLORS, hangingGrid, INKS, MAX_WISH, MAX_NAME, ROOM_RE, type Scoreboard, type Person, type Reaction, type View } from '../shared/protocol';
import { wipeStroke, tile, squarePhoto, clearTile, BRUSH, paintFog, totalTiles, type Mural } from '../shared/mural';
import { WipeSound } from './wipe-sound';
import { onShake, context, fx, permissionsView } from './setup';
import { rings, plane, spark, meeting, bulbs, bonfire, fireflySvg, hand, racketAndBall, dumbbell, foot, miniBridge, rise, workshop } from './drawings';
import { storePhoto } from '../shared/assets';
import { ICONS } from '../shared/icons';
import { stars, reflexes } from './games';
import { DrawingPad } from './drawing-pad';
import { PHONE_TEXT } from '../content/ui-text';

const app = document.getElementById('app')!;
const room = (new URLSearchParams(location.search).get('s') ?? '').toUpperCase();

// ───────── Who I am (remembered across reloads) ─────────
const saved = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const id = saved('id') ?? [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
save('id', id);
let name = saved('name') ?? '', color = Number(saved('color') ?? Math.floor(Math.random() * COLORS.length));

let view: View = { kind: 'room' }, people: Person[] = [], bridge = 0, strength = 1, scoreboard: Scoreboard | undefined, tally: number[] = [], myVote: number | undefined, myWish = '', inside = false, calm = false, clock = 0, paintTimer = 0;
let net: Connection | undefined, clear: (() => void) | undefined;

// ───────── Background scenery ─────────
document.body.insertAdjacentHTML('afterbegin', `<div id="sky" aria-hidden="true">${Array.from({ length: 46 }, () => `<i style="left:${Math.random() * 100}%;top:${Math.random() * 62}%;--o:${(0.3 + Math.random() * 0.7).toFixed(2)}"></i>`).join('')}
<svg viewBox="0 0 400 300" preserveAspectRatio="none"><path fill="var(--hill1)" d="M0 110C50 60 90 70 140 105S230 40 290 74s70 30 110 6V300H0Z"/><path fill="var(--hill2)" d="M0 170c60-40 110-10 160 6s110-56 160-30 60 20 80 10V300H0Z"/><path fill="var(--ground)" d="M0 238c90-34 180-34 270-8s100 12 130 2V300H0Z"/></svg></div><p id="net" role="status" hidden>${PHONE_TEXT.reconnecting}</p>`);

const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const text = (e: Element | null, s: string) => { if (e) e.textContent = s; };
const vibrate = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* iPhones do not vibrate from the web */ } };

function show(v: HTMLElement, ambience: string) {
  clear?.(); clear = undefined;
  document.body.dataset.ambience = ambience;
  document.body.style.setProperty('--mine', COLORS[color]);
  app.replaceChildren(v);
}

// ───────── Joining ─────────
function entry() {
  const v = h(`<form class="view"><h1>${PHONE_TEXT.becomeFirefly}</h1><div class="center"><div class="firefly"></div></div>
<div class="join"><label>${PHONE_TEXT.yourName}<input type="text" maxlength="${MAX_NAME}" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" required></label>
<fieldset class="colors"><legend>${PHONE_TEXT.yourLight}</legend>${COLORS.map((c, i) => `<label><input type="radio" name="c" value="${i}" aria-label="${PHONE_TEXT.color(i + 1)}" ${i === color ? 'checked' : ''}><span style="--c:${c}"></span></label>`).join('')}</fieldset>
<button class="primary">${PHONE_TEXT.turnOnMyLight}</button></div></form>`);
  const field = v.querySelector('input')!, firefly = v.querySelector('.firefly')!;
  field.value = name;
  const paint = () => { firefly.innerHTML = fireflySvg(COLORS[color]); };
  paint();
  v.querySelector('.colors')!.addEventListener('change', (e) => { color = Number((e.target as HTMLInputElement).value); fx?.hop(color); paint(); });
  v.addEventListener('submit', (e) => {
    e.preventDefault();
    name = field.value.trim(); if (!name) return;
    save('name', name); save('color', String(color));
    field.blur(); show(permissionsView(color, connect), 'morning');
  });
  show(v, 'morning');
}

function connect() {
  inside = true; paint();
  net = new Connection(room, () => ({ t: 'hello', role: 'guest', id, name, color }), (m) => {
    switch (m.t) {
      case 'people': people = m.people; refresh(); break;
      case 'view': {
        // If it failed, the photo is requested again when it is needed
        for (const f of m.view.preload ?? []) if (!cachedPhotos.has(f)) cachedPhotos.set(f, storePhoto(f).then(() => squarePhoto(f, 0, SIDE)).catch(() => { cachedPhotos.delete(f); return null; }));
        const changed = JSON.stringify(view) !== JSON.stringify(m.view);
        const continues = view.kind === 'poll' && m.view.kind === 'poll' && view.id === m.view.id;
        if (view.kind === 'poll' && !continues) { tally = []; myVote = undefined; }
        view = m.view;
        if (view.kind !== 'lights' && view.kind !== 'end') lit = false;
        else if (lit) net?.send({ t: 'light' });
        // In case they voted while there was no signal
        if (!changed && view.kind === 'gallery' && !calm) net?.send({ t: 'choose', who: myChoice });
        if (changed) { clearTimeout(paintTimer); paint(); if (!calm) vibrate(30); }
        break;
      }
      case 'calm': {
        clearTimeout(clock);
        const same = calm === m.on; calm = m.on;
        // In case the computer closes mid-sentence, nobody is left in the dark
        if (calm) clock = window.setTimeout(() => { calm = false; fx?.duck(1); paint(); }, 30000);
        if (same) break;
        fx?.duck(calm ? 0.25 : 1);
        if (!calm) { vibrate(40); if (view.kind !== 'room') fx?.wakeUp(); }
        // The scene change arrives right after: this avoids flashing the previous one
        clearTimeout(paintTimer); if (calm) paint(); else paintTimer = window.setTimeout(paint, 40);
        break;
      }
      case 'mural': mural = m.mural; if (!calm && view.kind === 'memory') refresh(); break;
      case 'wipe': { const i = mural?.who[m.id]; if (i !== undefined && view.kind === 'memory') onStroke?.(i, m.pts); break; }
      case 'bridge': bridge = m.amount; strength = m.strength ?? 1; refresh(); break;
      case 'scoreboard': scoreboard = m.scoreboard; refresh(); break;
      case 'votes': tally = m.tally; myVote = m.yours; refresh(); break;
      case 'my-wish': if (myWish !== m.text) { myWish = m.text; if (view.kind === 'wish' && !document.querySelector('.lantern.above')) paint(); } break;
      case 'wasReset': myWish = ''; myVote = undefined; tally = []; bridge = 0; paint(); break;
      case 'rejected': net?.close(); show(h(`<div class="view"><div class="center"><h1></h1></div></div>`), 'morning'); text(app.querySelector('h1'), PHONE_TEXT.roomFull); break;
    }
  }, (ok) => { document.getElementById('net')!.hidden = ok; });
}

// ───────── One screen per moment ─────────
let refresh = () => {};
function paint() {
  refresh = () => {};
  if (calm && view.kind !== 'room') { if (!app.querySelector('.dim')) calmScreen(); return; }
  const v = view;
  ({ room: roomScreen, look: () => lookScreen(v as any), drawing: () => drawingScreen(v as any), stars: () => starsScreen(v as any), reflexes: reflexesScreen, portrait: () => portraitScreen(v as any), gallery: () => galleryScreen(v as any), standings: () => standingsScreen(v as any), bridge: () => bridgeScreen(v as any), steps: stepsScreen, memory: () => memoryScreen(v as any), planes: planesScreen, taps: () => tapsScreen(v as any), balloon: () => balloonScreen(v as any), poll: () => pollScreen(v as any), wish: wishScreen, lights: lightsScreen, end: endScreen } as Record<View['kind'], () => void>)[v.kind]?.();
}

/** A spark in each person's color that lingers where the firefly passed. */
const EVERY = 48;
function sparkle(x: number, y: number, c?: string) {
  const e = document.createElement('i'), s = 10 + Math.random() * 20; e.className = 'dust'; e.style.cssText = `left:${x + (Math.random() - 0.5) * 34}px;top:${y + (Math.random() - 0.5) * 34}px;width:${s}px;height:${s}px`; if (c) e.style.setProperty('--mine', c);
  document.body.append(e); setTimeout(() => e.remove(), 1100);
}
/**
 * Makes the firefly follow the finger, here and on the big screen, leaving a trail of light. A tap without dragging makes it hop.
 * With `pinned` it stays where it is left; `onMove` reports the position, from -1 to 1.
 * With `area` it reaches the whole screen and the positions, from -1 to 1, are relative to that element.
 */
function draggable(b: HTMLElement, { pinned = false, onMove, area }: { pinned?: boolean; onMove?: (x: number, y: number) => void; area?: HTMLElement } = {}) {
  b.classList.add('draggable');
  let x0 = 0, y0 = 0, carrying = false, far = false, last = 0, returnTimer = 0, x = 0, y = 0, when = 0, buzz: Continuous | undefined;
  let ember = 0;
  /** Its center without the displacement. Taken from the layout, so a flight in progress does not change it. */
  const home = () => { const r = (b.offsetParent ?? document.body).getBoundingClientRect(); return { x: r.left + b.offsetLeft + b.offsetWidth / 2, y: r.top + b.offsetTop + b.offsetHeight / 2 }; };
  const where = (): [number, number] => { if (!area) return [x / (innerWidth * 0.4), y / (innerHeight * 0.3)]; const c = home(), r = area.getBoundingClientRect(); return [((c.x + x - r.left) / r.width) * 2 - 1, ((c.y + y - r.top) / r.height) * 2 - 1]; };
  const put = () => { b.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-14, Math.min(14, x / 12))}deg)`; onMove?.(...where()); };
  let tail = 0;
  /** If they come too often it waits a moment, but the last position always goes out: it is where the finger stopped. */
  const sendNow = (force = false) => { const t = performance.now(); clearTimeout(tail); if (!force && t - last <= EVERY) tail = window.setTimeout(() => sendNow(true), EVERY); else { last = t; const [a, c] = where(); net?.send({ t: 'move', x: +a.toFixed(2), y: +c.toFixed(2) }); } };
  const hop = () => { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); fx?.hop(color); net?.send({ t: 'tap', n: 1 }); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); clearTimeout(returnTimer); x0 = e.clientX - x; y0 = e.clientY - y; carrying = true; far = false; b.classList.add('carrying'); });
  b.addEventListener('pointermove', (e) => {
    if (!carrying) return;
    const nx = e.clientX - x0, ny = e.clientY - y0;
    if (Math.hypot(nx - x, ny - y) > 6) far = true;
    if (!far) return;
    buzz ??= fx?.fly(color); buzz?.move(-ny / (innerHeight * 0.3), Math.hypot(nx - x, ny - y) / Math.max(4, e.timeStamp - when)); when = e.timeStamp;
    if (area) { const c = home(); x = Math.max(24 - c.x, Math.min(innerWidth - 24 - c.x, nx)); y = Math.max(24 - c.y, Math.min(innerHeight - 24 - c.y, ny)); }
    else { x = Math.max(-innerWidth * 0.4, Math.min(innerWidth * 0.4, nx)); y = Math.max(-innerHeight * 0.3, Math.min(innerHeight * 0.3, ny)); }
    put(); sendNow();
    if (e.timeStamp - ember > 28) { ember = e.timeStamp; const r = b.getBoundingClientRect(); sparkle(r.left + r.width / 2, r.top + r.height * 0.6); }
  });
  const release = () => {
    if (!carrying) return; carrying = false; b.classList.remove('carrying'); buzz?.release(); buzz = undefined;
    if (!far) return hop();
    sendNow(true); if (!pinned) returnTimer = window.setTimeout(() => { x = y = 0; b.style.transform = ''; }, 3500);
  };
  b.addEventListener('pointerup', release); b.addEventListener('pointercancel', release);
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hop(); } });
  const stopShake = onShake(() => { if (!carrying) { vibrate(20); hop(); } });
  /** Flies by itself to a point (from -1 to 1). */
  const goTo = (a: number, c: number) => { x = a * innerWidth * 0.4; y = c * innerHeight * 0.3; put(); sendNow(true); };
  /** Flies by itself to the center of an element. */
  const goToElement = (e: Element) => { const r = e.getBoundingClientRect(), c = home(); x = r.left + r.width / 2 - c.x; y = r.top + r.height * 0.66 - c.y; put(); sendNow(true); };
  return Object.assign(() => { stopShake(); clearTimeout(tail); clearTimeout(returnTimer); buzz?.release(); }, { goTo, goToElement });
}

/** While the Moon speaks: almost dark, so all eyes go to the big screen. */
function calmScreen() {
  const v = h(`<div class="view dim"><p>${PHONE_TEXT.lookAtBigScreen}</p><div class="center"><button class="firefly" aria-label="${PHONE_TEXT.yourFirefly}">${fireflySvg(COLORS[color])}</button></div><p></p></div>`);
  const stopShake = draggable(v.querySelector<HTMLElement>('.firefly')!);
  show(v, 'calm'); clear = stopShake;
}

/** The first tap goes out right away; if more follow quickly, they are batched so they do not flood the network. */
function batcher(each = 70) {
  let queued = 0, clock = 0;
  const sendNow = () => { clock = 0; if (!queued) return; queued = net?.send({ t: 'tap', n: Math.min(10, queued) }) ? Math.max(0, queued - 10) : Math.min(10, queued); clock = window.setTimeout(sendNow, each); };
  return { add() { queued++; if (!clock) sendNow(); }, stop() { clearTimeout(clock); clock = -1; } };
}

/** One foot and then the other: each tap is a small step for both of them. */
function stepsScreen() {
  const v = h(`<div class="view"><h1>${PHONE_TEXT.helpThemWalk}</h1><div class="center"><div class="feet"><button aria-label="${PHONE_TEXT.leftFoot}">${foot(true)}</button><button aria-label="${PHONE_TEXT.rightFoot}">${foot(false)}</button></div></div><div class="mini-bridge"></div></div>`);
  const bs = [...v.querySelectorAll<HTMLElement>('.feet button')];
  let turn = 0, arrived = false;
  const mark = () => bs.forEach((b, i) => b.classList.toggle('tap', i === turn && bridge < 1)); mark();
  const tread = (i: number) => { if (bridge >= 1 || i !== turn) return; turn = 1 - turn; outbox.add(); vibrate(14); fx?.step(i === 0); mark(); };
  bs.forEach((b, i) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); tread(i); });
    b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tread(i); } });
  });
  const outbox = batcher();
  show(v, 'afternoon');
  clear = outbox.stop;
  refresh = () => { v.querySelector('.mini-bridge')!.innerHTML = meeting(bridge); if (bridge >= 1 && !arrived) { arrived = true; text(v.querySelector('h1'), PHONE_TEXT.theyArrived); mark(); fx?.achievement(); } };
  refresh();
}

function roomScreen() {
  const v = h(`<div class="view"><h1></h1><div class="center"><button class="firefly" aria-label="${PHONE_TEXT.dragOrTap}">${fireflySvg(COLORS[color])}</button></div><p>${PHONE_TEXT.findYourself}</p><p class="people"></p><button class="primary"></button></div>`);
  text(v.querySelector('h1'), PHONE_TEXT.hello(name));
  const b = v.querySelector<HTMLElement>('.firefly')!, l = v.querySelector<HTMLButtonElement>('.primary')!;
  const stopShake = draggable(b);
  const ready = () => !!people.find((p) => p.id === id)?.ready;
  l.onclick = () => { vibrate(25); fx?.ready(!ready()); net?.send({ t: 'ready', ready: !ready() }); };
  show(v, 'morning'); clear = stopShake;
  refresh = () => {
    const online = people.filter((p) => p.connected), n = online.filter((p) => p.ready).length;
    text(l, ready() ? PHONE_TEXT.allReady : PHONE_TEXT.imHere); l.classList.toggle('done', ready());
    text(v.querySelector('.people'), online.length > 1 ? PHONE_TEXT.readyPeople(n, online.length) : '');
  };
  refresh();
}

/** Each tap drives the nail a bit; once it is in, the plank flies off to the big screen. */
function bridgeScreen(o: Extract<View, { kind: 'bridge' }>) {
  const v = h(`<div class="view"><h1>${PHONE_TEXT.nailPlanks}</h1>${o.game ? '<p class="count"></p>' : ''}<button class="center hammering" aria-label="${PHONE_TEXT.hammer}">${workshop}</button><div class="mini-bridge"></div></div>`);
  const btn = v.querySelector<HTMLElement>('.hammering')!, hammer = v.querySelector('#hammer')!, nail = v.querySelector<SVGGElement>('#nail')!, plankEl = v.querySelector('#plank')!;
  let sunk = 0, flying = false, myCount = 0, remaining = o.game ?? 0;
  const isOver = () => (o.game ? remaining <= 0 : bridge >= 1);
  const HITS = 5;
  const strike = () => {
    if (isOver()) return;
    outbox.add(); vibrate(12); fx?.hammer(sunk / HITS);
    hammer.classList.add('strike'); setTimeout(() => hammer.classList.remove('strike'), 70);
    if (flying) return;
    nail.setAttribute('transform', `translate(0 ${(++sunk / HITS) * 62})`);
    if (sunk >= HITS) {
      flying = true; myCount++; count(); vibrate([20, 30, 40]); fx?.plank(); plankEl.classList.add('fly');
      setTimeout(() => { sunk = 0; flying = false; nail.setAttribute('transform', ''); plankEl.classList.remove('fly'); }, 480);
    }
  };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); strike(); });
  btn.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); strike(); } });
  const outbox = batcher();
  const count = () => text(v.querySelector('.count'), remaining > 0 ? PHONE_TEXT.planksLeft(myCount, Math.ceil(remaining)) : '');
  const clock = o.game ? setInterval(() => { remaining -= 0.25; count(); if (remaining <= 0) { clearInterval(clock); vibrate([80, 60, 120]); fx?.whistle(true); text(v.querySelector('h1'), PHONE_TEXT.planksDone(myCount)); } }, 250) : 0;
  count(); show(v, 'afternoon');
  clear = () => { outbox.stop(); clearInterval(clock); };
  let last = -1;
  if (!o.game) refresh = () => {
    if (bridge === last) return; last = bridge;
    v.querySelector('.mini-bridge')!.innerHTML = miniBridge(bridge);
    if (bridge >= 1) { text(v.querySelector('h1'), PHONE_TEXT.weDidIt); vibrate([40, 60, 80]); fx?.achievement(); }
  };
  refresh();
}

/** A big button for lots of taps: hitting the ball back, lifting the dumbbell or sending good wishes. */
function tapsScreen(o: Extract<View, { kind: 'taps' }>) {
  const c = COLORS[color], drawing = o.motif === 'ball' ? racketAndBall(c) : o.motif === 'dumbbell' ? dumbbell(c) : spark(c);
  const v = h(`<div class="view"><h1></h1><button class="center hammering ${o.motif}" aria-label="${PHONE_TEXT.tap}">${drawing}</button><div class="mini-bridge"></div></div>`), b = v.querySelector<HTMLElement>('.hammering')!;
  let howMany = 0, side = 1;
  const give = () => {
    howMany++; outbox.add(); vibrate(12); side = -side; b.style.setProperty('--side', String(side));
    if (o.motif === 'ball') fx?.racket(); else if (o.motif === 'dumbbell') fx?.dumbbell(); else fx?.wish(color + (howMany % 3));
    b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
    if (o.motif === 'rings') { const d = h(`<div class="in-flight">${ICONS.heart}</div>`), q = b.getBoundingClientRect(); d.style.cssText = `left:${q.left + q.width / 2 - 37}px;top:${q.top + q.height / 2 - 37}px;--dx:${(Math.random() - 0.5) * 160}px;--g:${(Math.random() - 0.5) * 70}deg`; document.body.append(d); setTimeout(() => d.remove(), 1050); }
  };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); give(); });
  b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); give(); } });
  const outbox = batcher();
  show(v, o.motif === 'ball' ? 'afternoon' : 'night');
  clear = outbox.stop;
  let last = -1;
  refresh = () => {
    v.classList.toggle('cold', strength === 0 && bridge < 1);
    text(v.querySelector('h1'), bridge >= 1 ? o.achievement : strength === 0 ? PHONE_TEXT.freezingFaster : o.title);
    if (bridge === last) return; const before = last; last = bridge;
    v.querySelector('.mini-bridge')!.innerHTML = o.motif === 'rings' ? rings(bridge) : bulbs(bridge);
    if (bridge >= 1 && before >= 0) { vibrate([40, 60, 80]); fx?.achievement(); }
  };
  refresh();
}

/** It folds itself; swiping it up (or tapping it) sends it from one rooftop to the other. */
function planesScreen() {
  const v = h(`<div class="view"><h1>${PHONE_TEXT.throwPlane}</h1><div class="center"><button class="plane" aria-label="${PHONE_TEXT.throwPlaneLabel}">${plane(COLORS[color])}</button></div><p>${PHONE_TEXT.swipeItUp}</p><div class="mini-bridge"></div></div>`);
  const b = v.querySelector<HTMLElement>('.plane')!;
  let y0: number | null = null, x0 = 0, departed = false;
  const release = (dx = 0) => {
    if (departed) return; departed = true;
    net?.send({ t: 'tap', n: 1 }); vibrate(18); fx?.plane();
    b.style.setProperty('--dx', `${dx * 1.6}px`); b.style.transform = ''; b.classList.add('fly');
    setTimeout(() => { departed = false; b.classList.remove('fly'); b.classList.add('fold'); setTimeout(() => b.classList.remove('fold'), 300); }, 480);
  };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); y0 = e.clientY; x0 = e.clientX; });
  b.addEventListener('pointermove', (e) => { if (y0 !== null && !departed) b.style.transform = `translate(${(e.clientX - x0) * 0.6}px, ${Math.min(30, e.clientY - y0)}px)`; });
  const end = (e: PointerEvent) => { if (y0 === null) return; const dy = e.clientY - y0, dx = e.clientX - x0; y0 = null; if (dy < -45 || Math.hypot(dx, dy) < 9) release(dx); else b.style.transform = ''; };
  b.addEventListener('pointerup', end); b.addEventListener('pointercancel', () => { y0 = null; b.style.transform = ''; });
  b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); release(); } });
  show(v, 'night');
  let last = -1;
  refresh = () => {
    text(v.querySelector('h1'), bridge >= 1 ? PHONE_TEXT.allLit : strength === 0 ? PHONE_TEXT.freezingThrow : PHONE_TEXT.throwPlane); v.classList.toggle('cold', strength === 0 && bridge < 1);
    if (bridge === last) return; last = bridge;
    v.querySelector('.mini-bridge')!.innerHTML = bulbs(bridge);
  };
  refresh();
}

/** While fingers stay on the flame the balloon rises towards its star; when they let go, it sinks. */
function balloonScreen(_o: Extract<View, { kind: 'balloon' }>) {
  const v = h(`<div class="view"><h1></h1><div class="center balloon"><div class="riser"></div><button class="burner" aria-label="${PHONE_TEXT.feedFlame}">${bonfire}</button></div><p class="caption"></p></div>`);
  const b = v.querySelector<HTMLElement>('.burner')!;
  let burning = false, heat = 0, reached = false, last = -1;
  const put = (on: boolean) => { if (burning === on) return; burning = on; b.classList.toggle('lively', on); if (on) { vibrate(20); if (performance.now() - lastHeat > 120) { clearInterval(outbox); warmUp(); outbox = window.setInterval(warmUp, 250); } } refresh(); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); put(true); });
  for (const f of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(f, () => put(false));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); put(true); } });
  b.addEventListener('keyup', () => put(false));
  let lastHeat = 0;
  const warmUp = () => {
    lastHeat = performance.now(); heat = Math.max(0, Math.min(1, heat + (burning ? 0.12 : -0.1))); b.style.setProperty('--heat', heat.toFixed(2));
    if (burning) { if (!reached) net?.send({ t: 'tap', n: 2 }); fx?.flame(heat); }
  };
  let outbox = window.setInterval(warmUp, 250);
  show(v, 'afternoon');
  clear = () => clearInterval(outbox);
  refresh = () => {
    if (bridge >= 1 && !reached) { reached = true; vibrate([40, 60, 80]); fx?.achievement(); }
    if (bridge !== last) { last = bridge; v.querySelector('.riser')!.innerHTML = rise(bridge); }
    text(v.querySelector('h1'), reached ? PHONE_TEXT.reachedStar : burning ? PHONE_TEXT.goingUp : PHONE_TEXT.holdHere);
    text(v.querySelector('.caption'), reached ? PHONE_TEXT.lookUp : PHONE_TEXT.allFingers);
  };
  refresh();
}

function throwIt(r: Reaction, from: Element) {
  const c = from.getBoundingClientRect(), e = h(`<div class="in-flight">${ICONS[r]}</div>`);
  e.style.cssText = `left:${c.left + c.width / 2 - 37}px;top:${c.top + c.height / 2 - 37}px;--dx:${(Math.random() - 0.5) * 140}px;--g:${(Math.random() - 0.5) * 70}deg`;
  document.body.append(e); setTimeout(() => e.remove(), 1050);
  fx?.reaction(r); vibrate(15); net?.send({ t: 'reaction', r });
}
/** The firefly flies across the big screen and, from wherever it is, throws different things in each scene. */
function lookScreen(o: Extract<View, { kind: 'look' }>) {
  const v = h(`<div class="view"><h1></h1><div class="center"><button class="firefly" aria-label="${PHONE_TEXT.dragOrTap}">${fireflySvg(COLORS[color])}</button></div><div class="row">${(o.things ?? ['heart', 'star', 'laugh']).map((r) => `<button data-r="${r}" aria-label="${PHONE_TEXT.reactions[r]}">${ICONS[r]}</button>`).join('')}</div></div>`);
  text(v.querySelector('h1'), o.title);
  const b = v.querySelector<HTMLElement>('.firefly')!, stopShake = draggable(b);
  v.querySelectorAll<HTMLElement>('[data-r]').forEach((x) => { x.onclick = () => throwIt(x.dataset.r as Reaction, b); });
  show(v, o.ambience); clear = stopShake;
}

/** A drawing sheet: the firefly rides the tip of the stroke, leaving its trail, here and on the big screen. */
let myThickness = 1;
function draw(title: string, ambience: string, caption: string) {
  const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const v = h(`<div class="view draw"><h1></h1><div class="center"><div class="sheet-frame"><canvas class="sheet" aria-label="${PHONE_TEXT.sheet}"></canvas><div class="pen">${fireflySvg(COLORS[color])}</div></div></div>
<div class="inks">${INKS.map((c, i) => `<button style="--c:${c}" data-ink="${i}" aria-label="${PHONE_TEXT.inks[i]}"></button>`).join('')}</div>
<div class="tools">${PHONE_TEXT.pencils.map((label, i) => `<button data-thickness="${i}" aria-label="${label}"><i style="--t:${[7, 14, 26][i]}px"></i></button>`).join('')}<button data-ink="${ERASER}" aria-label="${PHONE_TEXT.eraser}">${svg('<path d="m8.5 19.5-5-5a1.6 1.6 0 0 1 0-2.2l8.3-8.3a1.6 1.6 0 0 1 2.2 0l5.5 5.5a1.6 1.6 0 0 1 0 2.2l-7.8 7.8ZM7.8 8l7.7 7.7M8.5 19.5H20"/>')}</button><button class="undo" aria-label="${PHONE_TEXT.undo}">${svg('<path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H9"/>')}</button><button class="empty" aria-label="${PHONE_TEXT.eraseAll}">${svg('<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5"/>')}</button></div>
<p class="people"></p><button class="primary" disabled>${PHONE_TEXT.send}</button></div>`);
  text(v.querySelector('h1'), title); text(v.querySelector('.people'), caption);
  const sheet = new DrawingPad(v.querySelector('canvas')!), pen = v.querySelector<HTMLElement>('.pen')!; let last = 0, buzz: Continuous | undefined;
  const choose = () => {
    v.querySelectorAll<HTMLElement>('[data-ink]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.ink! === sheet.ink)));
    v.querySelectorAll<HTMLElement>('[data-thickness]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.thickness! === sheet.thickness)));
    v.style.setProperty('--current-ink', sheet.wiping ? '#fff6e4' : INKS[sheet.ink]);
  };
  // It starts with the color of their firefly
  sheet.ink = color; sheet.thickness = myThickness; choose();
  v.querySelectorAll<HTMLElement>('[data-ink]').forEach((b) => { b.onclick = () => { sheet.ink = +b.dataset.ink!; choose(); fx?.button(); }; });
  v.querySelectorAll<HTMLElement>('[data-thickness]').forEach((b) => { b.onclick = () => { sheet.thickness = myThickness = +b.dataset.thickness!; choose(); fx?.button(); }; });
  sheet.onDraw = (x, y, end) => {
    pen.style.left = `${x * 100}%`; pen.style.top = `${y * 100}%`; const t = performance.now();
    if (end) { buzz?.release(); buzz = undefined; if (sheet.full()) text(v.querySelector('.people'), PHONE_TEXT.outOfInk); }
    else { buzz ??= fx?.fly(color); buzz?.move(1 - y * 2, 0.5); const r = sheet.cv.getBoundingClientRect(); sparkle(r.left + x * r.width, r.top + y * r.height, sheet.wiping ? '#fff6e4' : INKS[sheet.ink]); }
    if (end || t - last > EVERY) { last = t; net?.send({ t: 'move', x: +(x * 1.6 - 0.8).toFixed(2), y: +(y * 1.6 - 0.8).toFixed(2) }); }
  };
  v.querySelector<HTMLElement>('.undo')!.onclick = () => { sheet.undo(); fx?.button(); };
  v.querySelector<HTMLElement>('.empty')!.onclick = () => { sheet.empty(); fx?.button(); };
  show(v, ambience); clear = () => buzz?.release();
  return { v, sheet, b: v.querySelector<HTMLButtonElement>('.primary')! };
}
/** Once sent, the drawing flies to the big screen. */
function drawingScreen(o: Extract<View, { kind: 'drawing' }>) {
  const { v, sheet, b } = draw(o.title, o.ambience, PHONE_TEXT.drawWithFirefly);
  sheet.onChange = () => { b.disabled = !sheet.strokes.length; };
  b.onclick = () => {
    if (!sheet.strokes.length || !net?.send({ t: 'drawing', strokes: sheet.strokes })) return;
    vibrate([20, 40, 60]); fx?.lantern();
    const c = sheet.cv, copy = h('<canvas class="sheet fly"></canvas>') as HTMLCanvasElement, r = c.getBoundingClientRect(); copy.width = c.width; copy.height = c.height; copy.getContext('2d')!.drawImage(c, 0, 0); copy.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px`; document.body.append(copy); setTimeout(() => copy.remove(), 900);
    sheet.empty(); text(v.querySelector('.people'), PHONE_TEXT.drawingSent);
  };
}

// ───────── The Herald's challenges ─────────
const environment = () => ({ color: COLORS[color], tone: color, fx, vibrate, points: (n: number) => { net?.send({ t: 'points', n }); }, move: (x: number, y: number) => { net?.send({ t: 'move', x: +x.toFixed(2), y: +y.toFixed(2) }); } });

function starsScreen(o: Extract<View, { kind: 'stars' }>) {
  const v = h(`<div class="view"><h1>${PHONE_TEXT.catchGolden}</h1><div class="center sky"></div><p class="people">${PHONE_TEXT.starsHelp}</p></div>`);
  show(v, 'night');
  clear = stars(v.querySelector('.sky')!, o.game, environment(), (n) => { fx?.whistle(true); vibrate([80, 60, 120]); text(v.querySelector('h1'), PHONE_TEXT.starsDone(n)); text(v.querySelector('.people'), PHONE_TEXT.lookAtBigScreen); });
}
function reflexesScreen() {
  const v = h(`<div class="view reflex"><button class="everything"><h1></h1><p></p></button></div>`), b = v.querySelector<HTMLElement>('.everything')!;
  const put = (state: string, title: string, note: string) => { v.dataset.e = state; text(v.querySelector('h1'), title); text(v.querySelector('p'), note); };
  show(v, 'calm');
  clear = reflexes(put, b, environment(), (n) => { fx?.achievement(); put('good', PHONE_TEXT.points(n), PHONE_TEXT.lookAtBigScreen); });
}
/** The portrait shows up on the big screen as it is drawn; there is no need to hand it in. */
function portraitScreen(o: Extract<View, { kind: 'portrait' }>) {
  let remaining = o.game; const { v, sheet, b } = draw(PHONE_TEXT.drawHerald, 'night', ''), hush = clear; b.remove();
  let change = false; myChoice = ''; const sendNow = () => { if (change && net?.send({ t: 'drawing', strokes: sheet.strokes })) change = false; };
  const paint = () => text(v.querySelector('.people'), remaining <= 0 ? PHONE_TEXT.portraitHung : PHONE_TEXT.portraitHelp(Math.ceil(remaining))), trace = sheet.onDraw!;
  sheet.onDraw = (x, y, end) => { trace(x, y, end); if (end) sendNow(); };
  sheet.onChange = () => { change = true; };
  const clock = setInterval(() => {
    remaining -= 0.5; paint(); if (remaining % 1 === 0 || remaining <= 0.5) sendNow();
    if (remaining <= 0) { clearInterval(clock); v.classList.add('closed'); fx?.whistle(true); }
  }, 500);
  paint(); clear = () => { clearInterval(clock); hush?.(); };
}
/** Who they voted for, so it stays marked if the screen is painted again. */
let myChoice = '';
function galleryScreen(o: Extract<View, { kind: 'gallery' }>) {
  // Nobody votes for their own, unless they are alone in the room
  const solo = () => people.filter((p) => p.connected).length <= 1, alone = solo(), authors = o.authors ?? [], allowed = (q: string) => alone || q !== id, exists = authors.some((a) => allowed(a.id));
  // The same spots as on the big screen
  const { col, rows } = hangingGrid(authors.length), row = (f: number) => authors.slice(f * col, (f + 1) * col).map((a) => `<button style="--c:${COLORS[a.color]};width:${100 / col}%" class="author" data-id="${authors.indexOf(a)}"><span></span></button>`).join('');
  const v = h(`<div class="view voting gallery"><h1>${exists ? PHONE_TEXT.bestPortrait : authors.length ? PHONE_TEXT.onlyYours : PHONE_TEXT.nobodyDrew}</h1><div class="map" style="--n:${col}">${Array.from({ length: rows }, (_, f) => `<div>${row(f)}</div>`).join('')}</div><div class="track"><button class="firefly" aria-label="${PHONE_TEXT.takeToPortrait}">${fireflySvg(COLORS[color])}</button></div><p class="people"></p></div>`);
  const bs = [...v.querySelectorAll<HTMLButtonElement>('.author')], area = v.querySelector<HTMLElement>('.map')!; let closed = false, over = -1, wait = 0, ready = false;
  const vote = () => { clearTimeout(wait); wait = 0; const q = authors[over], who = q && allowed(q.id) ? q.id : ''; if (closed || who === myChoice) return; if (net?.send({ t: 'choose', who })) myChoice = who; };
  const mark = () => {
    bs.forEach((b, i) => { b.classList.toggle('mine', i === over && allowed(authors[i].id)); b.classList.toggle('own', !allowed(authors[i].id)); });
    const n = authors[over], nameTag = n?.id === id ? PHONE_TEXT.yourPortrait : PHONE_TEXT.portraitOf(n?.name ?? ''), voted = authors.find((a) => a.id === myChoice);
    text(v.querySelector('.people'), !exists ? PHONE_TEXT.lookAtBigScreen : closed ? (voted ? PHONE_TEXT.votedFor(voted.id === id ? PHONE_TEXT.yourPortrait : voted.name) : PHONE_TEXT.voteTimeUp) : !n ? PHONE_TEXT.flyToPortrait : allowed(n.id) ? PHONE_TEXT.over(nameTag) : PHONE_TEXT.thatIsYours);
  };
  const flight = draggable(v.querySelector<HTMLElement>('.firefly')!, { pinned: true, area, onMove: (x, y) => {
    if (!ready || closed) return; const r = area.getBoundingClientRect(), px = r.left + ((x + 1) / 2) * r.width, py = r.top + ((y + 1) / 2) * r.height;
    const k = bs.findIndex((b) => { const q = b.getBoundingClientRect(); return px >= q.left && px < q.right && py >= q.top && py < q.bottom; });
    if (k === over) return; over = k; if (k >= 0 && allowed(authors[k].id)) { vibrate(25); fx?.vote(k % 4); }
    mark(); clearTimeout(wait); wait = window.setTimeout(vote, 90);
  } });
  bs.forEach((b, i) => { const n = authors[i].id === id ? PHONE_TEXT.yours : authors[i].name; text(b.querySelector('span'), n); b.style.setProperty('--l', String(Math.max(4, ...n.split(' ').map((p) => p.length)))); b.setAttribute('aria-label', authors[i].id === id ? PHONE_TEXT.yourPortraitLabel : PHONE_TEXT.goToPortrait(authors[i].name)); b.onclick = () => { if (!closed && allowed(authors[i].id)) flight.goToElement(b); }; });
  // The scoreboard tells when the vote closes
  refresh = () => { if (solo() !== alone) { if (!solo() && myChoice === id) myChoice = ''; paint(); return; } const already = scoreboard?.phase === 'closed'; if (already !== closed) { if (already && wait) vote(); closed = already; v.classList.toggle('closed', closed); mark(); } };
  show(v, 'night'); clear = () => { flight(); if (wait) vote(); };
  const before = authors.findIndex((a) => a.id === myChoice); if (before >= 0) { over = before; flight.goToElement(bs[before]); } else myChoice = '';
  ready = true; net?.send({ t: 'choose', who: myChoice }); mark(); refresh();
}
/** How everyone is doing. On the podium it waits for the Herald to say the name. */
function standingsScreen(o: Extract<View, { kind: 'standings' }>) {
  const v = h(`<div class="view"><h1></h1><div class="center"><ol class="points"></ol></div><p class="people"></p></div>`); let line = '';
  show(v, 'night');
  refresh = () => {
    const f = scoreboard?.rows ?? [], me = f.find((x) => x.id === id), place = me ? f.filter((x) => x.points > me.points).length + 1 : 0, mystery = o.final && scoreboard?.phase !== 'podium', won = place === 1 && !!me?.points;
    const t = scoreboard?.phase === 'lost' ? PHONE_TEXT.taleOver : mystery ? PHONE_TEXT.crownGoesTo : o.final ? (won ? PHONE_TEXT.crownIsYours : place ? PHONE_TEXT.yourPlace(place) : PHONE_TEXT.applause) : me ? PHONE_TEXT.yourPoints(me.points) : PHONE_TEXT.standings;
    text(v.querySelector('h1'), t);
    if (t !== line) { line = t; if (o.final && !mystery && !calm) { if (won) { fx?.achievement(); vibrate([60, 60, 60, 60, 200]); } else fx?.correct(); } }
    text(v.querySelector('.people'), scoreboard?.phase === 'lost' ? PHONE_TEXT.anotherChance : '');
    v.querySelector('.points')!.replaceChildren(...(mystery || scoreboard?.phase === 'lost' ? [] : f.slice(0, 7).map((x) => { const p = people.find((g) => g.id === x.id), li = h('<li><span></span><b></b></li>'); li.style.setProperty('--c', COLORS[p?.color ?? 0]); li.classList.toggle('me', x.id === id); text(li.querySelector('span'), p?.name ?? ''); text(li.querySelector('b'), String(x.points)); return li; })));
  };
  refresh();
}

// ───────── The photo everyone wipes clean together ─────────
let mural: Mural | null = null;
/** Photos downloaded and drawn as soon as the guest joins, so they appear instantly. */
const cachedPhotos = new Map<string, Promise<HTMLCanvasElement | null>>();
const SIDE = 600, MW = 26;
/** State of the current photo: survives screen changes and also keeps what the others wipe. */
let photo: { number: number; img: HTMLCanvasElement; fog: HTMLCanvasElement; seen: Map<number, { m: Uint8Array; n: number }>; done: Set<number> } | null = null;
let onStroke: ((i: number, pts: number[]) => void) | undefined;

function preparePhoto(o: Extract<View, { kind: 'memory' }>) {
  if (!mural || mural.number !== o.number) return false;
  if (photo?.number === o.number && mural.done.length >= photo.done.size) return true;
  const fog = document.createElement('canvas'), img = document.createElement('canvas'); fog.width = fog.height = img.width = img.height = SIDE;
  const c = fog.getContext('2d')!;
  for (let i = 0; i < totalTiles(mural.rows); i++) {
    const p = people.find((g) => mural!.who[g.id] === i);
    paintFog(c, tile(mural.rows, i), SIDE, p ? COLORS[p.color] : '#aab6f0', p?.name);
  }
  photo = { number: o.number, img, fog, seen: new Map(), done: new Set() };
  const f = photo;
  void (cachedPhotos.get(o.src) ?? Promise.resolve(null)).then((cv) => cv ?? squarePhoto(o.src, o.number - 1, SIDE)).then((cv) => { f.img.getContext('2d')!.drawImage(cv, 0, 0); if (photo === f) refresh(); });
  return true;
}
/** Adds anyone's stroke and returns how much of that tile is clean. */
function add(i: number, pts: number[]) {
  if (!photo || !mural) return 0;
  const r = tile(mural.rows, i); wipeStroke(photo.fog.getContext('2d')!, r, SIDE, pts);
  let v = photo.seen.get(i); if (!v) photo.seen.set(i, (v = { m: new Uint8Array(MW * MW), n: 0 }));
  const shortSide = Math.min(r.w, r.h), rx = (BRUSH * shortSide / r.w) * MW, ry = (BRUSH * shortSide / r.h) * MW;
  const mark = (x: number, y: number) => {
    for (let b = Math.max(0, Math.ceil(y - ry)); b < Math.min(MW, y + ry); b++) for (let a = Math.max(0, Math.ceil(x - rx)); a < Math.min(MW, x + rx); a++)
      if (((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1 && !v!.m[b * MW + a]) { v!.m[b * MW + a] = 1; v!.n++; }
  };
  for (let k = 0; k < pts.length; k += 2) {
    const x = (pts[k] / 99) * MW, y = (pts[k + 1] / 99) * MW, x0 = k ? (pts[k - 2] / 99) * MW : x, y0 = k ? (pts[k - 1] / 99) * MW : y, n = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0)));
    for (let j = 1; j <= n; j++) mark(x0 + ((x - x0) * j) / n, y0 + ((y - y0) * j) / n);
  }
  return v.n / (MW * MW);
}

function memoryScreen(o: Extract<View, { kind: 'memory' }>) {
  let mode = '', rub: WipeSound | undefined, outbox = 0;
  const stop = () => { rub?.close(); rub = undefined; clearInterval(outbox); onStroke = undefined; };
  const copyRow = (cv: HTMLCanvasElement, r = { x: 0, y: 0, w: 1, h: 1 }, img = true) => {
    const c = cv.getContext('2d')!; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height);
    for (const f of img ? [photo!.img, photo!.fog] : [photo!.fog]) c.drawImage(f, r.x * SIDE, r.y * SIDE, r.w * SIDE, r.h * SIDE, 0, 0, cv.width, cv.height);
  };
  const box = (r: { w: number; h: number }) => { const W = Math.min(innerWidth - 44, 420), H = innerHeight * 0.5, k = Math.min(W / r.w, H / r.h); return `width:${Math.round(r.w * k)}px;height:${Math.round(r.h * k)}px`; };

  const clearMine = (i: number) => {
    const r = tile(mural!.rows, i);
    const v = h(`<div class="view"><h1>${PHONE_TEXT.cleanTile}</h1><div class="center"><div class="tile" style="${box(r)}"><canvas></canvas><canvas></canvas></div></div><div class="below"><div class="tile"><canvas width="312" height="312"></canvas><i class="yours" style="left:${r.x * 100}%;top:${r.y * 100}%;width:${r.w * 100}%;height:${r.h * 100}%"></i></div><p><b></b>${PHONE_TEXT.othersProgress}</p></div></div>`);
    show(v, 'dusk');
    const zone = v.querySelector<HTMLElement>('.center .tile')!, [cf, cn] = zone.querySelectorAll('canvas'), mini = v.querySelector<HTMLCanvasElement>('.below canvas')!;
    const e = Math.min(2, devicePixelRatio), side = (zone.clientWidth * e) / r.w; // pixels the whole photo would take at this scale
    for (const c of [cf, cn]) { c.width = zone.clientWidth * e; c.height = zone.clientHeight * e; }
    const cc = cn.getContext('2d')!, here = { x: 0, y: 0, w: r.w, h: r.h };
    const paintPhoto = () => { cf.getContext('2d')!.drawImage(photo!.img, r.x * SIDE, r.y * SIDE, r.w * SIDE, r.h * SIDE, 0, 0, cf.width, cf.height); };
    if (photo!.seen.has(i)) copyRow(cn, r, false); else paintFog(cc, here, side, COLORS[color]);
    paintPhoto(); copyRow(mini);
    rub = new WipeSound(context(), fx?.output);
    let queued: number[] = [], px = 0, py = 0, tp = 0, low = false, sent = false, dirty = false, progress = 0;
    const check = () => { if (progress > 0.8 && !sent) { sent = true; sendNow(); vibrate([20, 30, 40]); fx?.correct(); net?.send({ t: 'tile', i }); setTimeout(() => { sent = false; }, 1500); } };
    const sendNow = () => { if (queued.length >= 2) { net?.send({ t: 'wipe', pts: queued.slice(-80) }); queued = low ? queued.slice(-2) : []; if (low) still = true; } };
    let still = false;
    const point = (ev: PointerEvent) => {
      const b = zone.getBoundingClientRect(), x = Math.round(Math.max(0, Math.min(1, (ev.clientX - b.left) / b.width)) * 99), y = Math.round(Math.max(0, Math.min(1, (ev.clientY - b.top) / b.height)) * 99);
      if (low && x === px && y === py) return;
      const t = performance.now(), tr = low ? [px, py, x, y] : [x, y];
      if (low) rub?.rub(Math.hypot(((x - px) / 99) * b.width, ((y - py) / 99) * b.height) / Math.max(1, t - tp), progress);
      wipeStroke(cc, here, side, tr); progress = add(i, tr); dirty = true; still = false;
      queued.push(x, y); px = x; py = y; tp = t; low = true; check();
    };
    zone.addEventListener('pointerdown', (ev) => { ev.preventDefault(); zone.setPointerCapture(ev.pointerId); low = false; queued = []; point(ev); });
    zone.addEventListener('pointermove', (ev) => { if (low) point(ev); });
    const end = () => { if (!low) return; low = false; sendNow(); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    onStroke = (j, pts) => { dirty = true; const a = add(j, pts); if (j === i) { progress = a; wipeStroke(cc, here, side, pts); check(); } };
    outbox = window.setInterval(() => { if (queued.length > 2 || (queued.length === 2 && !still)) sendNow(); if (dirty) { dirty = false; copyRow(mini); } }, 60);
    return () => { paintPhoto(); copyRow(mini); const f = totalTiles(mural!.rows) - mural!.done.length; text(v.querySelector('.below b'), PHONE_TEXT.tilesLeft(f)); };
  };

  const lookAll = () => {
    const v = h(`<div class="view"><h1></h1><div class="center"><div class="tile" style="${box({ w: 1, h: 1 })}"><canvas width="${SIDE}" height="${SIDE}"></canvas></div></div><p class="people"></p></div>`), cv = v.querySelector('canvas')!;
    let dirty = false;
    onStroke = (j, pts) => { add(j, pts); dirty = true; };
    outbox = window.setInterval(() => { if (dirty) { dirty = false; copyRow(cv); } }, 60);
    show(v, 'dusk');
    return () => {
      copyRow(cv); const f = totalTiles(mural!.rows) - mural!.done.length;
      text(v.querySelector('h1'), mural!.who[id] === undefined ? PHONE_TEXT.everyoneCleaning : PHONE_TEXT.tileDone); text(v.querySelector('.people'), PHONE_TEXT.tilesLeft(f));
    };
  };

  const complete = () => {
    let sum = 0; for (const c of id) sum = (sum * 31 + c.charCodeAt(0)) >>> 0;
    const v = h(`<div class="view"><h1></h1><div class="center"><div class="tile" style="${box({ w: 1, h: 1 })}"><canvas width="${SIDE}" height="${SIDE}"></canvas></div></div>${o.secrets.length ? `<p class="secret"><small>${PHONE_TEXT.secret}</small><span></span></p>` : ''}</div>`), cv = v.querySelector('canvas')!;
    text(v.querySelector('h1'), o.caption); text(v.querySelector('.secret span'), o.secrets[(sum + o.number) % (o.secrets.length || 1)]);
    show(v, 'dusk'); vibrate([30, 40, 30, 40, 60]); fx?.achievement();
    return () => { cv.getContext('2d')!.drawImage(photo!.img, 0, 0); };
  };

  const wait = () => { show(h(`<div class="view"><h1>${PHONE_TEXT.fogging}</h1><div class="center"></div></div>`), 'dusk'); return () => {}; };

  let paintMode = () => {};
  refresh = () => {
    const exists = preparePhoto(o), mine = exists ? mural!.who[id] : undefined;
    if (exists) for (const i of mural!.done) if (!photo!.done.has(i)) { photo!.done.add(i); clearTile(photo!.fog.getContext('2d')!, tile(mural!.rows, i), SIDE); }
    const fresh = !exists ? 'wait' : mural!.done.length >= totalTiles(mural!.rows) ? 'complete' : mine === undefined || mural!.done.includes(mine) ? 'all' : 'mine-' + mine;
    if (fresh !== mode) {
      stop(); mode = fresh;
      paintMode = fresh === 'wait' ? wait() : fresh === 'complete' ? complete() : fresh === 'all' ? lookAll() : clearMine(mine!);
      clear = stop;
    }
    paintMode();
  };
  refresh();
}

/** People vote with the firefly: the side it is on is their answer. In the middle it does not count. */
function pollScreen(o: Extract<View, { kind: 'poll' }>) {
  const n = o.options.length, v = h(`<div class="view voting${n === 2 ? ' two-sides' : ''}"><div class="zones">${o.options.map((_, i) => `<button class="zone" style="--c:${['#3f8f9c', '#d9604c', '#c98a2c', '#8a6bbd'][i % 4]}"><span></span><b></b></button>`).join('')}</div><h1></h1><div class="center"><button class="firefly" aria-label="${PHONE_TEXT.takeToSide}">${fireflySvg(COLORS[color])}</button></div><p class="people"></p></div>`);
  text(v.querySelector('h1'), o.question);
  const zs = [...v.querySelectorAll<HTMLElement>('.zone')], side = (x: number) => (n === 2 ? (x < -0.24 ? 0 : x > 0.24 ? 1 : -1) : Math.max(0, Math.min(n - 1, Math.floor(((x + 1) / 2) * n))));
  let here = myVote ?? -1, wait = 0, ready = false;
  const vote = () => { clearTimeout(wait); wait = window.setTimeout(() => { if (o.closed || (myVote ?? -1) === here) return; myVote = here < 0 ? undefined : here; net?.send({ t: 'vote', poll: o.id, option: here }); refresh(); }, 90); };
  const b = v.querySelector<HTMLElement>('.firefly')!;
  const flight = draggable(b, { pinned: true, onMove: (x) => { const k = side(x); if (!ready || o.closed || k === here) return; here = k; if (k >= 0) { vibrate(25); fx?.vote(k); } vote(); refresh(); } });
  const center = (i: number) => ((i + 0.5) / n) * 2 - 1;
  zs.forEach((z, i) => { text(z.querySelector('span'), o.options[i]); z.setAttribute('aria-label', PHONE_TEXT.goToSide(o.options[i])); z.onclick = () => { if (!o.closed) flight.goTo(center(i) * 1.1, (Math.random() - 0.5) * 0.7); }; });
  show(v, 'dusk'); clear = () => { flight(); if (wait) { clearTimeout(wait); if (!o.closed && (myVote ?? -1) !== here && view.kind === 'poll' && view.id === o.id && !view.closed) net?.send({ t: 'vote', poll: o.id, option: here }); } };
  if (myVote !== undefined) flight.goTo(center(myVote) * 1.1, 0); else if (!o.closed) flight.goTo(0, 0);
  // With three or more options there is no middle: it does not count until they move it
  ready = true;
  let recovered = myVote !== undefined;
  refresh = () => {
    const tot = tally.reduce((a, c) => a + c, 0), max = Math.max(0, ...tally);
    if (!recovered && myVote !== undefined && here < 0) { recovered = true; here = myVote; flight.goTo(center(myVote) * 1.1, 0); }
    zs.forEach((z, i) => {
      z.classList.toggle('mine', here === i); z.classList.toggle('wins', !!o.closed && !o.wait && (o.answer == null ? tally[i] === max && max > 0 : o.answer === i));
      text(z.querySelector('b'), o.closed && tot ? String(tally[i] ?? 0) : '');
    });
    text(v.querySelector('.people'), o.wait ? PHONE_TEXT.juryThinking : o.closed ? PHONE_TEXT.voteClosed : here < 0 ? PHONE_TEXT.flyToAnswer : PHONE_TEXT.onSide(o.options[here]));
  };
  refresh();
  if (o.closed && !o.wait && myVote !== undefined) { if (zs[myVote]?.classList.contains('wins')) fx?.correct(); else fx?.almost(); }
}

/** People write on the lantern and release it with a swipe: it leaves the phone and appears on the big screen. */
function wishScreen() {
  if (myWish) {
    const v = h(`<div class="view"><h1>${PHONE_TEXT.lanternInSky}</h1><div class="center"><p class="mine" style="font:400 27px/1.25 Caprasimo,serif"></p></div><button class="primary done">${PHONE_TEXT.changeWish}</button></div>`);
    text(v.querySelector('.mine'), `“${myWish}”`);
    v.querySelector<HTMLElement>('.primary')!.onclick = () => { myWish = ''; fx?.button(); wishScreen(); };
    return show(v, 'night');
  }
  const v = h(`<div class="view"><h1>${PHONE_TEXT.writeWish}</h1><div class="center"><div class="lantern"><textarea maxlength="${MAX_WISH}" aria-label="${PHONE_TEXT.yourWish}" placeholder="${PHONE_TEXT.wishPlaceholder}" enterkeyhint="done"></textarea><small></small></div></div><button class="primary" disabled>${PHONE_TEXT.releaseLantern}</button></div>`);
  const l = v.querySelector<HTMLElement>('.lantern')!, a = v.querySelector('textarea')!, b = v.querySelector<HTMLButtonElement>('.primary')!, note = v.querySelector('small');
  const act = () => { const t = a.value.trim(); b.disabled = !t; text(note, t ? PHONE_TEXT.swipeLantern : PHONE_TEXT.signedBy(name)); }; act();
  a.oninput = act;
  a.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); a.blur(); } };
  let released = false;
  const release = () => {
    const t = a.value.replace(/\s+/g, ' ').trim(); if (!t || released) return;
    if (!net?.send({ t: 'wish', text: t })) { l.style.transform = ''; text(note, PHONE_TEXT.noConnection); return; }
    released = true; a.blur(); l.classList.add('above'); vibrate([20, 40, 60]); fx?.lantern();
    setTimeout(() => { myWish = t; if (view.kind === 'wish') wishScreen(); }, 1500);
  };
  b.onclick = release;
  let y0: number | null = null;
  l.addEventListener('pointerdown', (e) => { y0 = e.clientY; });
  const mv = (e: PointerEvent) => { if (y0 !== null && !released) l.style.transform = `translateY(${Math.min(0, e.clientY - y0)}px)`; };
  const up = (e: PointerEvent) => { if (y0 === null || released) return; const d = e.clientY - y0; y0 = null; if (d < -90 && a.value.trim()) release(); else l.style.transform = ''; };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  show(v, 'night');
  clear = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
}

/** Turning on the light is each person's choice: on tap, their firefly rises to the sky of the big screen. */
let lit = false;
function lightsScreen() {
  if (!lit) {
    const v = h(`<div class="view"><h1>${PHONE_TEXT.lightUp}</h1><div class="center"><button class="firefly" aria-label="${PHONE_TEXT.turnOnMyLight}">${fireflySvg(COLORS[color])}</button></div><p>${PHONE_TEXT.lightGoesUp}</p><button class="primary">${PHONE_TEXT.light}</button></div>`);
    const on = () => { if (!net?.send({ t: 'light' })) return; lit = true; vibrate([30, 50, 90]); fx?.lantern(); lightsScreen(); };
    v.querySelectorAll<HTMLElement>('button').forEach((b) => { b.onclick = on; });
    return show(v, 'calm');
  }
  shine(`${hand}<h1>${PHONE_TEXT.raiseIt}</h1>`);
}
function endScreen() { shine(`<h1>${PHONE_TEXT.goodNight}</h1>`); }

/** A lit screen that pulses in sync on every phone and lights up the room. */
function shine(inside: string) {
  const v = h(`<div class="light">${inside}</div>`);
  show(v, 'night');
  let c = 0;
  const pulse = () => { v.style.filter = `brightness(${(0.9 + 0.1 * Math.sin((Date.now() / 4000) * Math.PI * 2)).toFixed(3)})`; c = requestAnimationFrame(pulse); };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) pulse();
  clear = () => cancelAnimationFrame(c);
}

// ───────── Startup ─────────
if (!ROOM_RE.test(room)) show(h(`<div class="view"><div class="center"><h1>${PHONE_TEXT.scanCode}</h1></div></div>`), 'morning');
else {
  // Fonts first, so nothing jumps when it appears; if the network is slow, it goes on anyway
  await Promise.race([Promise.all(['400 40px "Caprasimo"', '700 40px "Figtree Variable"'].map((f) => document.fonts.load(f, 'áñ¿Aa'))).catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
  entry();
}
