import { COLORS, type Person } from '../shared/protocol';
import { tile, splitRows, totalTiles, type Mural } from '../shared/mural';
import type { Clothesline } from './world/worlds';
import type { Fireflies } from './world/people';

/** Directs the photo everyone wipes clean: hands out tiles, keeps count and decides when it is ready. */
export class Reveal {
  mural: Mural | null = null;
  private index = 0;
  private solo = 0;
  private people: Person[] = [];

  constructor(
    private clothesline: Clothesline, private fireflies: Fireflies,
    private notify: (m: Mural) => void, private onTile: (done: number, total: number) => void, private onComplete: () => void,
  ) {}

  /** There is still fog left. */
  get pending() { return !!this.mural && this.mural.done.length < totalTiles(this.mural.rows); }

  start(index: number, people: Person[]) {
    const online = people.filter((p) => p.connected);
    this.people = people; this.index = index; this.solo = 0;
    const rows = online.length ? splitRows(online.length) : [3, 3, 3];
    this.mural = { number: index + 1, rows, who: Object.fromEntries(online.map((p, i) => [p.id, i])), done: [] };
    this.clothesline.fogUp(index, Array.from({ length: totalTiles(rows) }, (_, i) => this.paint(i)));
    this.notify(this.mural);
  }
  finish() { this.mural = null; this.clothesline.clearFog(); this.fireflies.destination.clear(); }

  private paint(i: number) {
    const p = this.people.find((g) => this.mural!.who[g.id] === i);
    return { r: tile(this.mural!.rows, i), color: p ? COLORS[p.color] : '#aab6f0', name: p?.name };
  }

  /** Latecomers help on an existing tile; tiles of those who left go to someone who already finished. */
  peopleChanged(people: Person[]) {
    this.people = people;
    if (!this.mural || !this.pending) return;
    const m = this.mural, before = JSON.stringify(m.who), online = people.filter((p) => p.connected), ids = new Set(online.map((p) => p.id));
    const missing = Array.from({ length: totalTiles(m.rows) }, (_, i) => i).filter((i) => !m.done.includes(i));
    const hands = (i: number) => online.filter((p) => m.who[p.id] === i).length;
    for (const p of online) if (m.who[p.id] === undefined) m.who[p.id] = [...missing].sort((a, b) => hands(a) - hands(b))[0];
    for (const i of missing) if (!hands(i)) {
      const free = online.find((p) => m.done.includes(m.who[p.id]));
      if (free) m.who[free.id] = i;
    }
    for (const id of this.fireflies.destination.keys()) if (!ids.has(id)) this.fireflies.destination.delete(id);
    if (JSON.stringify(m.who) !== before) this.notify(m);
  }

  stroke(id: string, pts: number[]) {
    const m = this.mural, i = m?.who[id];
    if (!m || i === undefined || m.done.includes(i)) return;
    const r = tile(m.rows, i);
    this.clothesline.wipe(this.index, r, pts);
    this.fireflies.destination.set(id, this.clothesline.point(this.index, r.x + (pts[pts.length - 2] / 99) * r.w, r.y + (pts[pts.length - 1] / 99) * r.h));
  }

  ready(id: string, i: number) { if (this.mural?.who[id] === i) this.mark(i); }

  private mark(i: number) {
    const m = this.mural!;
    if (m.done.includes(i)) return;
    m.done.push(i); this.clothesline.clear(this.index, tile(m.rows, i));
    for (const [id, q] of Object.entries(m.who)) if (q === i) this.fireflies.destination.delete(id);
    this.onTile(m.done.length, totalTiles(m.rows));
    this.peopleChanged(this.people);
    this.notify(m);
    if (!this.pending) { this.fireflies.destination.clear(); this.clothesline.clearFog(); this.onComplete(); }
  }

  /** With → whatever is missing gets finished. */
  complete() { while (this.pending) this.mark(this.nextFree()); }
  private nextFree() { let i = 0; while (this.mural!.done.includes(i)) i++; return i; }

  /** With nobody connected, the photo clears itself. */
  update(dt: number, talking: boolean) {
    if (!this.pending || talking || this.people.some((p) => p.connected)) return;
    this.solo += dt;
    if (this.solo > 0.45) { this.solo = 0; this.mark(this.nextFree()); }
  }
}
