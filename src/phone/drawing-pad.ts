import { ERASER, SHEET, MAX_DRAWING, MAX_STROKES, type Stroke } from '../shared/protocol';
import { style, paintStroke } from '../shared/strokes';

const SIDE = 640;
/** A sheet to draw on with a finger, with colors, thicknesses and an eraser. Keeps the strokes ready to send. */
export class DrawingPad {
  strokes: Stroke[] = [];
  ink = 0; thickness = 1;
  /** Whenever the drawing changes: a growing stroke, an undo or a full wipe. */
  onChange?: () => void;
  /** When the finger lifts and while it draws, in 0..1: so the firefly sits on the tip. */
  onDraw?: (x: number, y: number, end: boolean) => void;
  private c: CanvasRenderingContext2D;
  /** What is already finished, so only the growing stroke gets repainted. */
  private done = document.createElement('canvas');
  private current?: Stroke;
  constructor(public cv: HTMLCanvasElement) {
    cv.width = cv.height = this.done.width = this.done.height = SIDE; this.c = cv.getContext('2d')!;
    const point = (e: PointerEvent) => { const r = cv.getBoundingClientRect(), q = (v: number) => Math.max(0, Math.min(SHEET, Math.round(v * SHEET))); return [q((e.clientX - r.left) / r.width), q((e.clientY - r.top) / r.height)]; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); if (this.current || this.full()) return; cv.setPointerCapture(e.pointerId);
      const [x, y] = point(e); this.current = [style(this.ink, this.thickness), x, y]; this.strokes.push(this.current); this.paint(); this.onChange?.(); this.onDraw?.(x / SHEET, y / SHEET, false);
    });
    cv.addEventListener('pointermove', (e) => {
      const p = this.current; if (!p || !cv.hasPointerCapture(e.pointerId) || this.full()) return; const [x, y] = point(e);
      if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 3.5) return; p.push(x, y); this.paint(); this.onChange?.(); this.onDraw?.(x / SHEET, y / SHEET, false);
    });
    for (const f of ['pointerup', 'pointercancel'] as const) cv.addEventListener(f, (e) => {
      const p = this.current; if (!p || !cv.hasPointerCapture(e.pointerId)) return;
      this.current = undefined; paintStroke(this.done.getContext('2d')!, SIDE, p); this.paint(); this.onDraw?.(p[p.length - 2] / SHEET, p[p.length - 1] / SHEET, true);
    });
  }
  /** Nothing else fits: something has to be undone to go on. */
  full() { return (!this.current && this.strokes.length >= MAX_STROKES) || this.strokes.reduce((a, t) => a + t.length, 0) >= MAX_DRAWING - 3; }
  get wiping() { return this.ink === ERASER; }
  undo() { this.strokes.pop(); this.redraw(); }
  empty() { this.strokes = []; this.redraw(); }
  private redraw() {
    this.current = undefined; const c = this.done.getContext('2d')!; c.clearRect(0, 0, SIDE, SIDE);
    for (const t of this.strokes) paintStroke(c, SIDE, t);
    this.paint(); this.onChange?.();
  }
  private paint() { this.c.clearRect(0, 0, SIDE, SIDE); this.c.drawImage(this.done, 0, 0); if (this.current) paintStroke(this.c, SIDE, this.current); }
}
