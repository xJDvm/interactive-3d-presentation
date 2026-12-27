import './setup.css';
import { PHONE_TEXT } from '../content/ui-text';
import { Effects } from '../shared/effects';

/**
 * What the phone needs and can only be enabled inside a tap: sound, a screen that
 * stays awake, and motion. On iPhone only motion opens a permission prompt; the rest does not.
 * Camera, microphone, location and notifications are never requested because nothing uses them.
 */

// ───────── Sound ─────────
let ctx: AudioContext | undefined;
export let fx: Effects | undefined;
/** The phone's AudioContext, once it has been enabled. */
export const context = () => ctx;

function activateSound(): Promise<boolean> {
  try {
    // Without this, iPhone mutes the web when in silent mode
    const session = (navigator as any).audioSession; if (session) session.type = 'playback';
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' }); fx = new Effects(ctx);
      // A call or the lock screen pauses the audio: the next tap wakes it up
      const revive = () => { if (ctx!.state !== 'running') void ctx!.resume().catch(() => {}); };
      for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, revive, { capture: true, passive: true });
    }
    return ctx.resume().then(() => ctx!.state === 'running', () => false);
  } catch { return Promise.resolve(false); }
}

// ───────── Keep the screen awake ─────────
let wantsAwake = false;
async function keepAwake(): Promise<boolean> {
  wantsAwake = true;
  try { await (navigator as any).wakeLock.request('screen'); return true; } catch { return false; }
}
// The system releases it when leaving the page: it is requested again on return
document.addEventListener('visibilitychange', () => { if (!document.hidden && wantsAwake) void keepAwake(); });

// ───────── Motion ─────────
const shakeListeners = new Set<() => void>();
/** Calls `fn` on every shake. Returns how to stop listening. */
export const onShake = (fn: () => void) => { shakeListeners.add(fn); return () => { shakeListeners.delete(fn); }; };

let listening = false, lastShake = 0;
const g = { x: 0, y: 0, z: 0, exists: false };
function motion(e: DeviceMotionEvent) {
  const a = e.accelerationIncludingGravity; if (a?.x == null || a.y == null || a.z == null) return;
  // Gravity is what changes slowly; the rest is the hand
  if (!g.exists) Object.assign(g, { x: a.x, y: a.y, z: a.z, exists: true });
  for (const k of ['x', 'y', 'z'] as const) g[k] += (a[k]! - g[k]) * 0.08;
  const dx = a.x - g.x, dy = a.y - g.y, dz = a.z - g.z, now = performance.now();
  if (Math.hypot(dx, dy, dz) > 13 && now - lastShake > 450) { lastShake = now; shakeListeners.forEach((f) => f()); }
}
function activateMotion(): Promise<boolean> {
  const D = (window as any).DeviceMotionEvent;
  if (!D || !isSecureContext) return Promise.resolve(false);
  const listen = () => { if (!listening) { listening = true; addEventListener('devicemotion', motion); } return true; };
  if (typeof D.requestPermission !== 'function') return Promise.resolve(listen());
  return D.requestPermission().then((r: string) => r === 'granted' && listen(), () => false);
}

// ───────── The screen ─────────
const ROWS = [
  { id: 'sound', d: 'M8 19v12h8l11 9V10L16 19ZM34 18q6 7 0 14M40 12q11 13 0 26' },
  { id: 'screen', d: 'M15 5h20q3 0 3 3v34q0 3-3 3H15q-3 0-3-3V8q0-3 3-3ZM22 38h6' },
  { id: 'motion', d: 'M18 10h14q3 0 3 3v24q0 3-3 3H18q-3 0-3-3V13q0-3 3-3ZM7 18q-4 7 0 14M43 18q4 7 0 14' },
] as const;

/** A single button that enables everything. Nobody is left out: whatever is denied gets replaced or ignored. */
export function permissionsView(color: number, approach: () => void): HTMLElement {
  const v = document.createElement('div'); v.className = 'view';
  v.innerHTML = `<h1>${PHONE_TEXT.preparePhone}</h1><div class="center"><ul class="permissions">${ROWS.map((f) => `<li data-p="${f.id}"><svg viewBox="0 0 50 50" aria-hidden="true"><path d="${f.d}"/></svg><div><b>${PHONE_TEXT[f.id].title}</b><span role="status">${PHONE_TEXT[f.id].note}</span></div><svg class="checkmark" viewBox="0 0 50 50" aria-hidden="true"><path d="M8 27l12 12 22-28"/></svg></li>`).join('')}</ul></div><button class="primary">${PHONE_TEXT.enableAll}</button>`;
  const b = v.querySelector('button')!;
  b.onclick = async () => {
    b.disabled = true;
    // All three are requested before any await: the browser only accepts them inside the tap
    const requests = { motion: activateMotion(), sound: activateSound(), screen: keepAwake() };
    // If a browser does not answer, it goes on anyway; motion is awaited because the person is reading the prompt
    const limit = <T,>(p: Promise<T>) => Promise.race([p, new Promise<false>((r) => setTimeout(() => r(false), 1500))]);
    const rows = [['sound', limit(requests.sound)], ['screen', limit(requests.screen)], ['motion', requests.motion]] as const;
    const oks = await Promise.all(rows.map(async ([id, p]) => {
      const ok = await p, li = v.querySelector(`[data-p=${id}]`)!;
      li.classList.toggle('on', ok); if (!ok) li.querySelector('span')!.textContent = PHONE_TEXT[id].denied;
      return ok;
    }));
    fx?.join(color);
    // If something failed, leave time to read what to do
    setTimeout(approach, oks.every(Boolean) ? 1100 : 2600);
  };
  return v;
}
