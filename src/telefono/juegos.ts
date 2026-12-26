import type { Efectos } from '../compartido/efectos';
import { luciernaga } from './dibujos';

interface Entorno { color: string; tono: number; fx?: Efectos; vibrar(ms: number | number[]): void; puntos(n: number): void; mover(x: number, y: number): void }

/** Lluvia de estrellas: la luciérnaga sigue al dedo y atrapa las doradas. Las rojas quitan dos. */
export function estrellas(caja: HTMLElement, segundos: number, o: Entorno, alFinal: (n: number) => void) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d')!, d = Math.min(2, devicePixelRatio || 1); caja.append(cv);
  const yo = new Image(); yo.src = 'data:image/svg+xml,' + encodeURIComponent(luciernaga(o.color).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" '));
  let w = 0, h = 0, x = 0.5, y = 0.78, mx = x, my = y, n = 0, enviado = -1, resta = segundos, antes = performance.now(), nace = 0, cuadro = 0, visto = 0;
  const cae: { x: number; y: number; v: number; g: number; roja: boolean; giro: number }[] = [], chispas: { x: number; y: number; t: number; roja: boolean }[] = [], estela: { x: number; y: number; t: number }[] = [];
  const medir = () => { const r = caja.getBoundingClientRect(); w = r.width; h = r.height; cv.width = w * d; cv.height = h * d; };
  const dedo = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); mx = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width)); my = Math.max(0.1, Math.min(0.94, (e.clientY - r.top) / r.height - 0.05)); };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); dedo(e); }); cv.addEventListener('pointermove', dedo);
  const estrella = (px: number, py: number, r: number, giro: number) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = giro + (i / 10) * 6.283, q = i % 2 ? r * 0.5 : r; c.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); } c.closePath(); };
  const ciclo = (t: number) => {
    const dt = Math.min(0.05, (t - antes) / 1000); antes = t; resta -= dt; if (!w) medir();
    // Cada vez caen más y más rápido
    const prisa = 1 + (1 - Math.max(0, resta) / segundos) * 0.9; nace -= dt;
    if (nace < 0 && resta > 0.8) { nace = 0.52 / prisa; cae.push({ x: 0.08 + Math.random() * 0.84, y: -0.06, v: (0.3 + Math.random() * 0.16) * prisa, g: Math.random() * 6, roja: Math.random() < 0.27, giro: Math.random() * 3 - 1.5 }); }
    x += (mx - x) * Math.min(1, dt * 16); y += (my - y) * Math.min(1, dt * 16); estela.push({ x, y, t: 0 }); if (estela.length > 40) estela.shift();
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    for (const e of estela) { e.t += dt; const a = Math.max(0, 1 - e.t * 2); if (a) { c.globalAlpha = a * 0.4; c.fillStyle = o.color; c.beginPath(); c.arc(e.x * w, e.y * h, 17 * a, 0, 7); c.fill(); } } c.globalAlpha = 1;
    for (let i = cae.length - 1; i >= 0; i--) {
      const s = cae[i]; s.y += s.v * dt; const px = s.x * w, py = s.y * h;
      if (resta > 0 && Math.hypot(px - x * w, py - y * h) < 44) {
        cae.splice(i, 1); n = Math.max(0, n + (s.roja ? -2 : 1)); chispas.push({ x: px, y: py, t: 0, roja: s.roja });
        if (s.roja) { o.fx?.mal(); o.vibrar([60, 40, 60]); } else { o.fx?.votar(n % 5, 0.7); o.vibrar(15); } continue;
      }
      if (s.y > 1.1) { cae.splice(i, 1); continue; }
      c.shadowColor = s.roja ? '#ff3b4e' : '#ffbf3d'; c.shadowBlur = 16; c.fillStyle = s.roja ? '#ff4d5e' : '#ffd766'; estrella(px, py, 23, s.g + t / 1000 * s.giro); c.fill(); c.shadowBlur = 0;
      if (s.roja) { c.strokeStyle = '#4a0f1c'; c.lineWidth = 4; c.beginPath(); c.moveTo(px - 6, py - 6); c.lineTo(px + 6, py + 6); c.moveTo(px + 6, py - 6); c.lineTo(px - 6, py + 6); c.stroke(); }
    }
    for (let i = chispas.length - 1; i >= 0; i--) { const s = chispas[i]; s.t += dt * 1.7; if (s.t >= 1) { chispas.splice(i, 1); continue; } c.globalAlpha = 1 - s.t; c.fillStyle = s.roja ? '#ff8a94' : '#fff1b8'; c.font = '400 30px Caprasimo'; c.textAlign = 'center'; c.fillText(s.roja ? '−2' : '+1', s.x, s.y - 24 - s.t * 46); } c.globalAlpha = 1;
    if (yo.complete) c.drawImage(yo, x * w - 48, y * h - 48, 96, 96);
    if (t - visto > 60) { visto = t; o.mover(x * 2 - 1, y * 2 - 1); if (n !== enviado) { enviado = n; o.puntos(n); } }
    if (resta <= 0) { o.puntos(n); alFinal(n); return; }
    cuadro = requestAnimationFrame(ciclo);
  };
  addEventListener('resize', medir); cuadro = requestAnimationFrame(ciclo);
  return () => { cancelAnimationFrame(cuadro); removeEventListener('resize', medir); };
}

/** Reflejos: cinco destellos. Entre más rápido el toque, más puntos; adelantarse no suma nada. */
export function reflejos(poner: (estado: 'quieto' | 'ya' | 'bien' | 'mal', texto: string, nota: string) => void, boton: HTMLElement, o: Entorno, alFinal: (n: number) => void) {
  const RONDAS = 5; let ronda = 0, total = 0, desde = 0, reloj = 0, estado = '';
  const entre = (f: () => void, ms: number) => { clearTimeout(reloj); reloj = window.setTimeout(f, ms); };
  const esperar = () => { if (ronda >= RONDAS) return alFinal(total); ronda++; estado = 'quieto'; poner('quieto', 'Quieto…', `Destello ${ronda} de ${RONDAS}`); entre(encender, 1300 + Math.random() * 1900); };
  const encender = () => { estado = 'ya'; desde = performance.now(); poner('ya', '¡Toca!', ''); o.vibrar(30); entre(() => cerrar(0, 'mal', '¡Se te fue!', 'Sin puntos'), 1300); };
  const cerrar = (n: number, e: 'bien' | 'mal', t: string, nota: string) => { estado = ''; total += n; o.puntos(total); poner(e, t, nota); entre(esperar, 1050); };
  const tocar = (ev: Event) => {
    ev.preventDefault();
    if (estado === 'quieto') { o.fx?.mal(); o.vibrar([60, 40, 60]); cerrar(0, 'mal', '¡Te adelantaste!', 'Sin puntos'); }
    else if (estado === 'ya') { const ms = Math.round(performance.now() - desde), n = Math.max(5, Math.min(100, Math.round((900 - ms) / 6.5))); o.fx?.brincar(o.tono); cerrar(n, 'bien', `${(ms / 1000).toFixed(2)} segundos`, `+${n} puntos`); }
  };
  boton.addEventListener('pointerdown', tocar); boton.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') tocar(e); }); esperar();
  return () => clearTimeout(reloj);
}
