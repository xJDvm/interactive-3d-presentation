import type { Scoreboard, View } from '../shared/protocol';

/** What is expected of each person: it is not much, but everyone has to help. */
const QUOTA: Record<string, number> = { bridge: 40, stars: 5, reflexes: 110 };

/** What the Moon's activities are worth: getting a poll right and, at most, taking part in a moment. One of the Herald's challenges is worth up to 100. */
const CORRECT_ANSWER = 20, PARTICIPATION = 5;

/** Points of the whole show. In each minigame the winner earns 100 and the rest a proportional share, so every game is worth the same. */
export class Games {
  /** What each person has done in the current game: hits, stars or reflex points. */
  round = new Map<string, number>();
  remaining = 0;
  phase: Scoreboard['phase'] = 'closed';
  which = '';
  /** Who is connected right now: if someone leaves, their share is no longer needed. */
  people: string[] = [];
  /** Each person's share. The second attempt asks for half and the third always passes: the tale never gets stuck. */
  quota = 0;
  /** This round is lost no matter what, so the room gets to see the defeat scene. */
  rigged = false;
  success = true;
  private attempts: Record<string, number> = {};
  /** game, poll or moment → person → points. Repeating it replaces the result instead of adding it twice. */
  private done: Record<string, Record<string, number>>;
  /** The game that is lost the first time, at random; it is emptied as soon as the room loses one, rigged or for real. */
  private riggedGame: string;
  constructor(private key: string, private list: string[]) {
    try { this.done = JSON.parse(localStorage.getItem(key) ?? '{}'); } catch { this.done = {}; }
    this.riggedGame = localStorage.getItem(key + '-rigged') ?? this.drawLots();
  }
  private drawLots() { const l = this.list.filter((c) => QUOTA[c]); return this.saveRigged(l[Math.floor(Math.random() * l.length)] ?? ''); }
  private saveRigged(which: string) { localStorage.setItem(this.key + '-rigged', which); return which; }


  start(which: string, seconds: number, people: string[]) {
    // The gallery continues the portrait round: whoever drew already has one point
    if (which !== 'gallery') { this.round.clear(); this.chosen.clear(); }
    this.which = which; this.remaining = seconds; this.phase = 'playing'; this.success = true;
    this.people = people; this.rigged = this.riggedGame === which;
    const n = this.attempts[which] ?? 0; this.quota = n > 1 ? 0 : (QUOTA[which] ?? 0) * (n ? 0.5 : 1);
  }
  /** Who has not put in even a third of their share. */
  missing() { return this.quota ? this.people.filter((id) => (this.round.get(id) ?? 0) < this.quota / 3) : []; }
  /** From 0 to 1. Someone well ahead covers up to one more person's share, but it cannot be reached without everyone's help. */
  progress() {
    if (!this.people.length || (!this.quota && !this.rigged)) return 1;
    const a = Math.min(1, this.people.reduce((s, id) => s + Math.min(2, (this.round.get(id) ?? 0) / this.quota), 0) / this.people.length);
    return this.rigged ? 0.92 * (1 - Math.exp(-1.8 * a)) : this.missing().length ? Math.min(0.9, a) : a;
  }
  private chosen = new Map<string, string>();
  choose(id: string, who: string) { if (this.phase === 'playing' && this.which === 'gallery' && (id !== who || this.people.length === 1) && this.round.has(who)) this.chosen.set(id, who);
    else if (this.phase === 'playing' && !who) this.chosen.delete(id); }
  /** The portrait they chose, if their vote counts. */
  choiceOf(id: string) { const q = this.chosen.get(id); return q !== id || this.people.length === 1 ? q : undefined; }
  /** How many have someone to vote for: the author of the only portrait does not, unless they are alone. */
  voters() { return this.people.filter((id) => [...this.round.keys()].some((q) => q !== id || this.people.length === 1)).length; }
  /** How many of those still connected have voted. */
  votedCount() { return this.people.filter((id) => this.chosen.has(id) && (this.people.length === 1 || this.chosen.get(id) !== id)).length; }
  votes(id: string) { let n = 0; for (const [from, q] of this.chosen) if (q === id && (from !== id || this.people.length === 1)) n++; return n; }
  standings() { this.phase = 'closed'; }
  add(id: string, n: number) { if (this.phase === 'playing') this.round.set(id, (this.round.get(id) ?? 0) + n); }
  put(id: string, n: number) { if (this.phase === 'playing') this.round.set(id, n); }
  /** What is shown while playing: five hits make one plank. */
  visible(id: string) { const n = this.round.get(id) ?? 0; return this.which === 'bridge' ? Math.floor(n / 5) : n; }
  best() { return Math.max(1, ...this.round.values()); }
  total(id: string) { return Object.values(this.done).reduce((a, r) => a + (r[id] ?? 0), 0); }

  /** Returns true at the instant the time runs out. */
  update(dt: number) {
    if (this.phase !== 'playing') return false;
    this.remaining -= dt; if (this.remaining > 0) return false;
    // With nobody connected there is nobody to defeat
    this.success = !this.people.length || this.progress() >= 1;
    // A rigged defeat does not count as an attempt: the repeat is a normal round
    this.attempts[this.which] = this.success || this.rigged ? 0 : (this.attempts[this.which] ?? 0) + 1;
    if (!this.success) this.riggedGame = this.saveRigged('');
    this.close(); return true;
  }
  close() {
    if (this.phase !== 'playing') return;
    this.phase = 'closed'; this.remaining = 0;
    if (this.which === 'portrait' || !this.success) return;
    if (this.which === 'gallery') for (const id of this.round.keys()) this.round.set(id, 1 + this.votes(id) * 2);
    // Going through a challenge again without playing it does not erase what was earned
    if (![...this.round.values()].some((n) => n > 0)) return;
    const max = this.best();
    this.done[this.which] = Object.fromEntries([...this.round].map(([id, n]) => [id, Math.round((n / max) * 100)]));
    this.save();
  }
  private save() { localStorage.setItem(this.key, JSON.stringify(this.done)); }
  /** Everyone's answers to one of the Moon's polls. They arrive complete every time: whoever changes their mind changes their points. */
  respond(question: string, voterChoices: Record<string, number>, answer: number) {
    this.done['question:' + question] = Object.fromEntries(Object.entries(voterChoices).filter(([, o]) => o === answer).map(([id]) => [id, CORRECT_ANSWER])); this.save();
  }
  /** A tap or a throw is one point and a drawing earns them all. The cap keeps non-stop tapping from deciding who wins. */
  participate(moment: string, id: string, whole = false) {
    const h = (this.done['moment:' + moment] ??= {}), before = h[id] ?? 0; if (before >= PARTICIPATION) return;
    h[id] = whole ? PARTICIPATION : before + 1; this.save();
  }
  wipe() { this.done = {}; this.attempts = {}; this.riggedGame = this.drawLots(); this.round.clear(); this.phase = 'closed'; localStorage.removeItem(this.key); }

  rows(ids: string[]) {
    return ids.map((id) => ({ id, round: this.phase === 'playing' ? this.visible(id) : this.done[this.which]?.[id] ?? 0, points: this.total(id) }))
      .sort((a, b) => (this.phase === 'playing' ? b.round - a.round : b.points - a.points));
  }
  /** Who wins. A tie has several crowns; with no points, none. */
  winners(ids: string[]) { const max = Math.max(0, ...ids.map((id) => this.total(id))); return max ? ids.filter((id) => this.total(id) === max) : []; }
}
export const secondsOf = (v: View) => (v.kind === 'bridge' || v.kind === 'stars' || v.kind === 'reflexes' || v.kind === 'portrait' || v.kind === 'gallery' ? v.game : undefined);
