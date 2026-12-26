/** Telas pintadas para el torso. `a` es el color principal, `b` el acento y `c` lo de abajo. */
import { lienzo } from './base';

export type Estampado = 'liso' | 'camisa' | 'polo' | 'franja' | 'nordico' | 'futbol' | 'encaje' | 'deportivo' | 'corse';

/** `cintura` (0..1): de ahí para abajo se pinta con `c`; `piel` deja una franja descubierta encima. */
export function tela(e: Estampado, a: string, b: string, c?: string, cintura = 0, piel?: string) {
  const t = lienzo(1024, 1024, (k, w, h) => {
    const y = (v: number) => h * (1 - v), banda = (v0: number, v1: number, col: string) => { k.fillStyle = col; k.fillRect(0, y(v1), w, y(v0) - y(v1)); };
    // El frente queda en el centro del lienzo
    k.fillStyle = a; k.fillRect(0, 0, w, h);
    if (e === 'camisa') {
      k.fillStyle = b; k.fillRect(w / 2 - 3, y(0.72), 6, y(0.2) - y(0.72));
      for (let i = 0; i < 4; i++) { k.beginPath(); k.ellipse(w / 2 + 13, y(0.3 + i * 0.1), 7, 9, 0, 0, 7); k.fill(); }
      k.globalAlpha = 0.5; k.lineWidth = 4; k.strokeStyle = b; k.strokeRect(w / 2 + 48, y(0.56), 62, 62); k.globalAlpha = 1;
    } else if (e === 'polo' || e === 'deportivo') {
      for (const x of [w * 0.25, w * 0.75]) { k.fillStyle = b; k.beginPath(); k.moveTo(x - 46, y(0)); k.lineTo(x - 26, y(0.75)); k.lineTo(x + 26, y(0.75)); k.lineTo(x + 46, y(0)); k.fill(); }
      if (e === 'polo') { k.fillStyle = b; k.fillRect(w / 2 - 4, y(0.75), 8, y(0.56) - y(0.75)); } else banda(0.585, 0.605, b);
    } else if (e === 'franja') { banda(0.44, 0.55, b); banda(0.41, 0.425, b); }
    else if (e === 'futbol') {
      banda(0.2, 0.235, b); k.fillStyle = b; k.font = '700 120px "Figtree Variable"'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('10', w / 2, y(0.42));
      k.beginPath(); k.moveTo(w / 2 + 60, y(0.6)); k.lineTo(w / 2 + 96, y(0.6)); k.lineTo(w / 2 + 92, y(0.565)); k.lineTo(w / 2 + 78, y(0.55)); k.lineTo(w / 2 + 64, y(0.565)); k.fill();
    } else if (e === 'nordico') {
      banda(0.2, 0.245, b); k.fillStyle = b;
      for (const v of [0.31, 0.6]) for (let i = 0; i < 32; i++) { k.beginPath(); k.moveTo(i * 32, y(v)); k.lineTo(i * 32 + 16, y(v + 0.022)); k.lineTo(i * 32 + 32, y(v)); k.lineTo(i * 32 + 16, y(v - 0.022)); k.fill(); }
      for (let i = 0; i < 16; i++) { const x = i * 64 + 32; k.save(); k.translate(x, y(0.455)); k.lineWidth = 6; k.strokeStyle = b; for (let j = 0; j < 3; j++) { k.rotate(Math.PI / 3); k.beginPath(); k.moveTo(-20, 0); k.lineTo(20, 0); k.stroke(); } k.restore(); }
    } else if (e === 'encaje') {
      k.fillStyle = b; for (const [v0, n] of [[0.13, 3], [0.6, 5]]) for (let f = 0; f < n; f++) for (let i = 0; i < 48; i++) { k.beginPath(); k.arc(i * 21.33 + (f % 2) * 10.6, y(v0 + f * 0.02), 5, 0, 7); k.fill(); }
    }
    else if (e === 'corse') {
      // Costuras verticales, escote de corazón y falda de encaje
      k.strokeStyle = b; k.lineWidth = 4; for (const d of [40, 105, 190, 300, 420]) for (const l of [-1, 1]) { k.beginPath(); k.moveTo(w / 2 + l * d, y(cintura)); k.quadraticCurveTo(w / 2 + l * d * 0.8, y(0.52), w / 2 + l * d * 1.15, y(0.66)); k.stroke(); }
      k.beginPath(); k.moveTo(0, 0); k.lineTo(w, 0); k.lineTo(w, y(0.6)); k.lineTo(w / 2 + 230, y(0.62)); k.quadraticCurveTo(w / 2 + 110, y(0.72), w / 2, y(0.615)); k.quadraticCurveTo(w / 2 - 110, y(0.72), w / 2 - 230, y(0.62)); k.lineTo(0, y(0.6)); k.closePath();
      k.fillStyle = piel ?? a; k.fill(); k.lineWidth = 9; k.stroke();
    }
    if (c && cintura) { if (piel && e !== 'corse') banda(cintura, cintura + 0.055, piel); banda(0, cintura, c); k.globalAlpha = 0.25; banda(cintura - 0.012, cintura, '#000'); k.globalAlpha = 1; }
    if (e === 'corse') { k.fillStyle = '#ffffff'; k.globalAlpha = 0.55; for (let f = 0; f < 14; f++) for (let i = 0; i < 40; i++) { k.beginPath(); k.arc(i * 25.6 + (f % 2) * 12.8, y(cintura - 0.02 - f * 0.027), f % 3 ? 4 : 8, 0, 7); k.fill(); } k.globalAlpha = 1; }
  });
  t.wrapS = 1000; // RepeatWrapping
  t.offset.x = 0.5;
  return t;
}
