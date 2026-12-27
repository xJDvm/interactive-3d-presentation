/** The photo everyone reveals together: how it is split into tiles and how the fog is painted. */

import type { Mural } from './protocol';
import { asset } from './assets';
import { STAGE_TEXT } from '../content/ui-text';
export type { Mural };
export interface Rect { x: number; y: number; w: number; h: number }

export function splitRows(n: number): number[] {
  if (n < 1) return [];
  const f = Math.max(1, Math.round(Math.sqrt(n))), base = Math.floor(n / f), remainder = n % f;
  return Array.from({ length: f }, (_, i) => base + (i >= f - remainder ? 1 : 0));
}
export const totalTiles = (rows: number[]) => rows.reduce((a, b) => a + b, 0);
export function tile(rows: number[], i: number): Rect {
  for (let f = 0; f < rows.length; f++) {
    if (i < rows[f]) return { x: i / rows[f], y: f / rows.length, w: 1 / rows[f], h: 1 / rows.length };
    i -= rows[f];
  }
  return { x: 0, y: 0, w: 1, h: 1 };
}

/** Brush, relative to the shorter side of the tile. */
export const BRUSH = 0.17;

type Ctx = CanvasRenderingContext2D;
export function paintFog(c: Ctx, r: Rect, side: number, color: string, label?: string) {
  const x = r.x * side, y = r.y * side, w = r.w * side, h = r.h * side;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.globalCompositeOperation = 'source-over';
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#232a5c'); g.addColorStop(1, '#141a3f');
  c.fillStyle = g; c.fillRect(x, y, w, h);
  let s = Math.round(r.x * 977 + r.y * 3571) + 7;
  const az = () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 26; i++) { c.globalAlpha = 0.1; c.fillStyle = '#aab6f0'; c.beginPath(); c.ellipse(x + az() * w, y + az() * h, w * (0.1 + az() * 0.2), h * (0.04 + az() * 0.08), 0, 0, 7); c.fill(); }
  for (let i = 0; i < 22; i++) { c.globalAlpha = 0.35 + az() * 0.6; c.fillStyle = '#ffeec2'; c.beginPath(); c.arc(x + az() * w, y + az() * h, side * (0.0012 + az() * 0.0028), 0, 7); c.fill(); }
  c.globalAlpha = 1; c.strokeStyle = color; c.lineWidth = side * 0.007; c.strokeRect(x, y, w, h);
  if (label) {
    let t = Math.min(h * 0.22, side * 0.075);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    do { c.font = `${t}px Caprasimo`; t *= 0.92; } while (c.measureText(label).width > w * 0.86 && t > 8);
    c.fillStyle = color; c.fillText(label, x + w / 2, y + h / 2);
  }
  c.restore();
}
/** Wipes a stroke. `pts` are x, y from 0 to 99 inside the tile. */
export function wipeStroke(c: Ctx, r: Rect, side: number, pts: number[]) {
  const X = (v: number) => (r.x + (v / 99) * r.w) * side, Y = (v: number) => (r.y + (v / 99) * r.h) * side;
  c.save(); c.beginPath(); c.rect(r.x * side, r.y * side, r.w * side, r.h * side); c.clip();
  c.globalCompositeOperation = 'destination-out'; c.lineCap = c.lineJoin = 'round';
  const a = Math.min(r.w, r.h) * side * BRUSH * 2;
  for (const [k, alpha] of [[1.25, 0.35], [1, 1]]) {
    c.globalAlpha = alpha; c.lineWidth = a * k; c.beginPath(); c.moveTo(X(pts[0]), Y(pts[1]));
    if (pts.length === 2) c.lineTo(X(pts[0]) + 0.1, Y(pts[1]));
    for (let i = 2; i < pts.length; i += 2) c.lineTo(X(pts[i]), Y(pts[i + 1]));
    c.stroke();
  }
  c.restore();
}
export const clearTile = (c: Ctx, r: Rect, side: number) => c.clearRect(r.x * side - 2, r.y * side - 2, r.w * side + 4, r.h * side + 4);

/** While there is no real photo, an illustration that makes it clear one is missing. */
export function illustration(c: Ctx, i: number, w: number) {
  const P = [['#9fd3d1', '#ffe0a8', '#6fa56a'], ['#ffc08a', '#ffe3b0', '#c9785a'], ['#8fb3e0', '#ffd9c0', '#5b7fae'], ['#f5a49a', '#ffe8c0', '#a8607a']][i % 4], h = w;
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, P[0]); g.addColorStop(1, P[1]);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.fillStyle = '#fff6dc'; c.beginPath(); c.arc(w * 0.72, h * 0.24, w * 0.086, 0, 7); c.fill();
  c.fillStyle = P[2]; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(0, h * 0.72); c.bezierCurveTo(w * 0.25, h * 0.45, w * 0.45, h * 0.75, w, h * 0.5); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  c.globalAlpha = 1; c.beginPath(); c.moveTo(0, h * 0.84); c.bezierCurveTo(w * 0.35, h * 0.68, w * 0.6, h * 0.92, w, h * 0.76); c.lineTo(w, h); c.lineTo(0, h); c.fill();
  for (const [x, col] of [[0.42, '#3f7f8c'], [0.56, '#f0705c']] as const) {
    c.fillStyle = col; c.beginPath(); c.roundRect(w * (x - 0.05), h * 0.66, w * 0.1, h * 0.17, w * 0.04); c.fill();
    c.fillStyle = '#e8b08c'; c.beginPath(); c.arc(w * x, h * 0.61, w * 0.062, 0, 7); c.fill();
    c.fillStyle = '#3a2620'; c.beginPath(); c.arc(w * x, h * 0.595, w * 0.064, Math.PI, 0); c.fill();
  }
  c.fillStyle = '#4b2b38'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `${w * 0.075}px Caprasimo`; c.fillText(STAGE_TEXT.photoGoesHere(i + 1), w / 2, h * 0.44);
}

/** Square, centered photo, the same on the big screen and the phones: otherwise the tiles would not match. */
export async function squarePhoto(src: string, index: number, side: number): Promise<HTMLCanvasElement> {
  const cv = document.createElement('canvas'); cv.width = cv.height = side;
  const c = cv.getContext('2d')!;
  if (src) {
    const im = new Image(); im.src = asset(src);
    try {
      await im.decode();
      const l = Math.min(im.naturalWidth, im.naturalHeight);
      c.drawImage(im, (im.naturalWidth - l) / 2, (im.naturalHeight - l) / 2, l, l, 0, 0, side, side);
      return cv;
    } catch { console.warn('Photo not found:', src); }
  }
  illustration(c, index, side);
  return cv;
}
