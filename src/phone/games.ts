import type { Effects } from '../shared/effects';
import { fireflySvg } from './drawings';
import { PHONE_TEXT } from '../content/ui-text';

interface Environment { color: string; tone: number; fx?: Effects; vibrate(ms: number | number[]): void; points(n: number): void; move(x: number, y: number): void }

/** Star shower: the firefly follows the finger and catches the golden ones. Red ones take two away. */
export function stars(box: HTMLElement, seconds: number, o: Environment, atEnd: (n: number) => void) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!, d = Math.min(2, devicePixelRatio || 1); box.append(cv);
  const me = new Image(); me.src = 'data:image/svg+xml,' + encodeURIComponent(fireflySvg(o.color).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" '));
  let w = 0, h = 0, x = 0.5, y = 0.78, mx = x, my = y, n = 0, sent = -1, remaining = seconds, before = performance.now(), nextSpawn = 0, frame = 0, seen = 0;
  const falling: { x: number; y: number; v: number; g: number; red: boolean; spin: number }[] = [], sparks: { x: number; y: number; t: number; red: boolean }[] = [], trail: { x: number; y: number; t: number }[] = [];
  const measure = () => { const r = box.getBoundingClientRect(); w = r.width; h = r.height; cv.width = w * d; cv.height = h * d; };
  const finger = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mx = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width)); my = Math.max(0.1, Math.min(0.94, (e.clientY - r.top) / r.height - 0.05)); };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); finger(e); }); cv.addEventListener('pointermove', finger);
  const star = (px: number, py: number, r: number, spin: number) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = spin + (i / 10) * 6.283, q = i % 2 ? r * 0.5 : r; c.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } c.closePath(); };
  const cycle = (t: number) => {
    const dt = Math.min(0.05, (t - before) / 1000); before = t; remaining -= dt; if (!w) measure();
    // More of them fall each time, and faster
    const hurry = 1 + (1 - Math.max(0, remaining) / seconds) * 0.9; nextSpawn -= dt;
    if (nextSpawn < 0 && remaining > 0.8) { nextSpawn = 0.52 / hurry; falling.push({ x: 0.08 + Math.random() * 0.84, y: -0.06, v: (0.3 + Math.random() * 0.16) * hurry, g: Math.random() * 6, red: Math.random() < 0.27, spin: Math.random() * 3 - 1.5 }); }
    x += (mx - x) * Math.min(1, dt * 16); y += (my - y) * Math.min(1, dt * 16); trail.push({ x, y, t: 0 }); if (trail.length > 40) trail.shift();
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    for (const e of trail) { e.t += dt; const a = Math.max(0, 1 - e.t * 2); if (a) { c.globalAlpha = a * 0.4; c.fillStyle = o.color; c.beginPath(); c.arc(e.x * w, e.y * h, 17 * a, 0, 7); c.fill(); } } c.globalAlpha = 1;
    for (let i = falling.length - 1; i >= 0; i--) {
      const s = falling[i]; s.y += s.v * dt; const px = s.x * w, py = s.y * h;
      if (remaining > 0 && Math.hypot(px - x * w, py - y * h) < 44) {
        falling.splice(i, 1); n = Math.max(0, n + (s.red ? -2 : 1)); sparks.push({ x: px, y: py, t: 0, red: s.red });
        if (s.red) { o.fx?.wrong(); o.vibrate([60, 40, 60]); } else { o.fx?.vote(n % 5, 0.7); o.vibrate(15); } continue;
      }
      if (s.y > 1.1) { falling.splice(i, 1); continue; }
      c.shadowColor = s.red ? '#ff3b4e' : '#ffbf3d'; c.shadowBlur = 16; c.fillStyle = s.red ? '#ff4d5e' : '#ffd766'; star(px, py, 23, s.g + t / 1000 * s.spin); c.fill(); c.shadowBlur = 0;
      if (s.red) { c.strokeStyle = '#4a0f1c'; c.lineWidth = 4; c.beginPath(); c.moveTo(px - 6, py - 6); c.lineTo(px + 6, py + 6); c.moveTo(px + 6, py - 6); c.lineTo(px - 6, py + 6); c.stroke(); }
    }
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt * 1.7; if (s.t >= 1) { sparks.splice(i, 1); continue; } c.globalAlpha = 1 - s.t; c.fillStyle = s.red ? '#ff8a94' : '#fff1b8'; c.font = '400 30px Caprasimo'; c.textAlign = 'center'; c.fillText(s.red ? '−2' : '+1', s.x, s.y - 24 - s.t * 46); } c.globalAlpha = 1;
    if (me.complete) c.drawImage(me, x * w - 48, y * h - 48, 96, 96);
    if (t - seen > 60) { seen = t; o.move(x * 2 - 1, y * 2 - 1); if (n !== sent) { sent = n; o.points(n); } }
    if (remaining <= 0) { o.points(n); atEnd(n); return; }
    frame = requestAnimationFrame(cycle);
  };
  addEventListener('resize', measure); frame = requestAnimationFrame(cycle);
  return () => { cancelAnimationFrame(frame); removeEventListener('resize', measure); };
}

/** Reflexes: five flashes. The faster the tap, the more points; jumping the gun scores nothing. */
export function reflexes(put: (state: 'still' | 'already' | 'good' | 'wrong', text: string, note: string) => void, button: HTMLElement, o: Environment, atEnd: (n: number) => void) {
  const ROUNDS = 5; let round = 0, total = 0, from = 0, clock = 0, state = '';
  const between = (f: () => void, ms: number) => { clearTimeout(clock); clock = window.setTimeout(f, ms); };
  const waitFor = () => { if (round >= ROUNDS) return atEnd(total); round++; state = 'still'; put('still', PHONE_TEXT.holdStill, PHONE_TEXT.flash(round, ROUNDS)); between(lightUp, 1300 + Math.random() * 1900); };
  const lightUp = () => { state = 'already'; from = performance.now(); put('already', PHONE_TEXT.tapNow, ''); o.vibrate(30); between(() => close(0, 'wrong', PHONE_TEXT.missed, PHONE_TEXT.noPoints), 1300); };
  const close = (n: number, e: 'good' | 'wrong', t: string, note: string) => { state = ''; total += n; o.points(total); put(e, t, note); between(waitFor, 1050); };
  const tap = (ev: Event) => {
    ev.preventDefault();
    if (state === 'still') { o.fx?.wrong(); o.vibrate([60, 40, 60]); close(0, 'wrong', PHONE_TEXT.tooSoon, PHONE_TEXT.noPoints); }
    else if (state === 'already') { const ms = Math.round(performance.now() - from), n = Math.max(5, Math.min(100, Math.round((900 - ms) / 6.5))); o.fx?.hop(o.tone); close(n, 'good', PHONE_TEXT.seconds((ms / 1000).toFixed(2)), PHONE_TEXT.pointsWon(n)); }
  };
  button.addEventListener('pointerdown', tap); button.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') tap(e); }); waitFor();
  return () => clearTimeout(clock);
}
