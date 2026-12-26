import './preparar.css';
import { Efectos } from '../compartido/efectos';

/**
 * Lo que el teléfono necesita y solo se puede activar dentro de un toque: sonido, pantalla
 * encendida y movimiento. En iPhone solo el movimiento abre una ventana de permiso; lo demás no.
 * No se piden cámara, micrófono, ubicación ni notificaciones porque nada los usa.
 */

// ───────── Sonido ─────────
let ctx: AudioContext | undefined;
export let fx: Efectos | undefined;
/** El AudioContext del teléfono, si ya se activó. */
export const contexto = () => ctx;

function activarSonido(): Promise<boolean> {
  try {
    // Sin esto, el iPhone calla la web cuando está en modo silencio
    const sesion = (navigator as any).audioSession; if (sesion) sesion.type = 'playback';
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' }); fx = new Efectos(ctx);
      // Una llamada o el bloqueo de pantalla pausan el audio: el siguiente toque lo despierta
      const revivir = () => { if (ctx!.state !== 'running') void ctx!.resume().catch(() => {}); };
      for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, revivir, { capture: true, passive: true });
    }
    return ctx.resume().then(() => ctx!.state === 'running', () => false);
  } catch { return Promise.resolve(false); }
}

// ───────── Pantalla encendida ─────────
let quiereDespierto = false;
async function mantenerDespierto(): Promise<boolean> {
  quiereDespierto = true;
  try { await (navigator as any).wakeLock.request('screen'); return true; } catch { return false; }
}
// El sistema lo suelta al salir de la página: se vuelve a pedir al regresar
document.addEventListener('visibilitychange', () => { if (!document.hidden && quiereDespierto) void mantenerDespierto(); });

// ───────── Movimiento ─────────
const alSacudirFns = new Set<() => void>();
/** Llama a `fn` con cada sacudida. Devuelve cómo dejar de escuchar. */
export const alSacudir = (fn: () => void) => { alSacudirFns.add(fn); return () => { alSacudirFns.delete(fn); }; };

let oyendo = false, ultimaSacudida = 0;
const g = { x: 0, y: 0, z: 0, hay: false };
function movimiento(e: DeviceMotionEvent) {
  const a = e.accelerationIncludingGravity; if (a?.x == null || a.y == null || a.z == null) return;
  // La gravedad es lo que cambia despacio; el resto es la mano
  if (!g.hay) Object.assign(g, { x: a.x, y: a.y, z: a.z, hay: true });
  for (const k of ['x', 'y', 'z'] as const) g[k] += (a[k]! - g[k]) * 0.08;
  const dx = a.x - g.x, dy = a.y - g.y, dz = a.z - g.z, ahora = performance.now();
  if (Math.hypot(dx, dy, dz) > 13 && ahora - ultimaSacudida > 450) { ultimaSacudida = ahora; alSacudirFns.forEach((f) => f()); }
}
function activarMovimiento(): Promise<boolean> {
  const D = (window as any).DeviceMotionEvent;
  if (!D || !isSecureContext) return Promise.resolve(false);
  const oir = () => { if (!oyendo) { oyendo = true; addEventListener('devicemotion', movimiento); } return true; };
  if (typeof D.requestPermission !== 'function') return Promise.resolve(oir());
  return D.requestPermission().then((r: string) => r === 'granted' && oir(), () => false);
}

// ───────── La pantalla ─────────
const FILAS = [
  { id: 'sonido', titulo: 'Sonido', nota: 'Sube el volumen', no: 'Sube el volumen y toca la pantalla', d: 'M8 19v12h8l11 9V10L16 19ZM34 18q6 7 0 14M40 12q11 13 0 26' },
  { id: 'pantalla', titulo: 'Pantalla encendida', nota: 'Para que no se apague a mitad de la historia', no: 'Tócala de vez en cuando para que no se apague', d: 'M15 5h20q3 0 3 3v34q0 3-3 3H15q-3 0-3-3V8q0-3 3-3ZM22 38h6' },
  { id: 'movimiento', titulo: 'Movimiento', nota: 'Sacúdelo y tu luciérnaga brinca', no: 'Sin problema: puedes tocarla con el dedo', d: 'M18 10h14q3 0 3 3v24q0 3-3 3H18q-3 0-3-3V13q0-3 3-3ZM7 18q-4 7 0 14M43 18q4 7 0 14' },
] as const;

/** Un solo botón que activa todo. Nadie se queda fuera: lo que se niegue se reemplaza o se ignora. */
export function vistaPermisos(color: number, seguir: () => void): HTMLElement {
  const v = document.createElement('div'); v.className = 'vista';
  v.innerHTML = `<h1>Prepara tu teléfono</h1><div class="centro"><ul class="permisos">${FILAS.map((f) => `<li data-p="${f.id}"><svg viewBox="0 0 50 50" aria-hidden="true"><path d="${f.d}"/></svg><div><b>${f.titulo}</b><span role="status">${f.nota}</span></div><svg class="marca" viewBox="0 0 50 50" aria-hidden="true"><path d="M8 27l12 12 22-28"/></svg></li>`).join('')}</ul></div><button class="principal">Activar todo</button>`;
  const b = v.querySelector('button')!;
  b.onclick = async () => {
    b.disabled = true;
    // Los tres se piden antes de cualquier espera: el navegador solo los acepta dentro del toque
    const pedidos = { movimiento: activarMovimiento(), sonido: activarSonido(), pantalla: mantenerDespierto() };
    // Si algún navegador no contesta, se sigue igual; al movimiento se le espera porque la persona está leyendo la ventana
    const tope = <T,>(p: Promise<T>) => Promise.race([p, new Promise<false>((r) => setTimeout(() => r(false), 1500))]);
    const filas = [['sonido', tope(pedidos.sonido)], ['pantalla', tope(pedidos.pantalla)], ['movimiento', pedidos.movimiento]] as const;
    const oks = await Promise.all(filas.map(async ([id, p]) => {
      const ok = await p, li = v.querySelector(`[data-p=${id}]`)!;
      li.classList.toggle('si', ok); if (!ok) li.querySelector('span')!.textContent = FILAS.find((f) => f.id === id)!.no;
      return ok;
    }));
    fx?.entrar(color);
    // Si algo falló, se deja tiempo para leer qué hacer
    setTimeout(seguir, oks.every(Boolean) ? 1100 : 2600);
  };
  return v;
}
