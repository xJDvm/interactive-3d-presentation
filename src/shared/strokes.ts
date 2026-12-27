import { ERASER, SHEET, INKS, type Stroke } from './protocol';

type Ctx = CanvasRenderingContext2D;
/** Width of each thickness, as a fraction of the side of the sheet. */
const PENCIL_SIZES = [0.016, 0.038, 0.09], ERASER_SIZES = [0.05, 0.1, 0.18];
export const PAPER = '#18214f';

export const style = (ink: number, thickness: number) => ink * 3 + thickness;

/** A stroke of light on a square of `side` pixels: halo, color and a lighter core. The eraser removes whatever is underneath. */
export function paintStroke(c: Ctx, side: number, stroke: Stroke) {
  const ink = Math.floor(stroke[0] / 3), g = stroke[0] % 3, k = side / SHEET, n = stroke.length;
  if (n < 3) return;
  c.save(); c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.moveTo(stroke[1] * k, stroke[2] * k);
  // Curves through the midpoints: fingers move fast and straight lines would show the corners
  for (let i = 3; i < n - 2; i += 2) c.quadraticCurveTo(stroke[i] * k, stroke[i + 1] * k, ((stroke[i] + stroke[i + 2]) / 2) * k, ((stroke[i + 1] + stroke[i + 3]) / 2) * k);
  c.lineTo(stroke[n - 2] * k + (n === 3 ? 0.1 : 0), stroke[n - 1] * k);
  const pass = (width: number, color: string, alpha: number) => { c.lineWidth = width * side; c.strokeStyle = color; c.globalAlpha = alpha; c.stroke(); };
  if (ink === ERASER) { c.globalCompositeOperation = 'destination-out'; pass(ERASER_SIZES[g], '#000', 1); } else {
    const color = INKS[ink], w = PENCIL_SIZES[g];
    pass(w * 1.3 + 0.022, color, 0.2); pass(w, color, 1);
    // Dark ink does not glow: it is meant for eyes and mustaches
    if (ink < ERASER - 1) pass(w * 0.36, '#fffbe8', [0.9, 0.7, 0.28][g]);
  }
  c.restore();
}
