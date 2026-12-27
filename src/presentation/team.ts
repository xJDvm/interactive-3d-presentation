import { clamp, lerp, approach, segment } from './world/base';

/**
 * The room's effort. Each person fills their own bar by tapping and it drains by itself; the game
 * advances by the average, so nobody can do it for everyone. With a single person it asks for less.
 */
export class Team {
  /** 0 = frozen, 1 = everyone helping. */
  strength = 1;
  amount = 0;
  private contribution = new Map<string, number>();
  /** Seconds since each person's last tap. */
  private still = new Map<string, number>();
  private grace = 0;

  start() { this.contribution.clear(); this.still.clear(); this.amount = 0; this.strength = 1; this.grace = 2.5; }
  tap(id: string, weight: number) { this.still.set(id, 0); this.contribution.set(id, Math.min(1, (this.contribution.get(id) ?? 0) + weight)); }
  from(id: string) { return this.contribution.get(id) ?? 0; }

  /**
   * `drop`: how much is lost per second if nobody helps.
   * `hurry`: how much faster the bar drains for whoever stopped tapping.
   */
  update(dt: number, ids: string[], drop = 0, hurry = 0) {
    const n = ids.length; if (!n) { this.strength = 1; return; }
    const crowd = Math.min(1, (n - 1) / 4), drain = lerp(0.32, 0.48, crowd), seconds = lerp(11, 16, crowd);
    let sum = 0; for (const id of ids) {
      const q = (this.still.get(id) ?? 9) + dt; this.still.set(id, q);
      sum += this.from(id); this.contribution.set(id, Math.max(0, this.from(id) - (drain + (q > 0.4 ? hurry : 0)) * dt));
    }
    this.grace -= dt;
    // At the start there is a moment to react before the cold shows
    const f = this.amount >= 1 ? 1 : segment(sum / n, 0.18, 0.62);
    this.strength = approach(this.strength, this.grace > 0 ? Math.max(f, 0.55) : f, 3, dt);
    if (this.amount < 1) this.amount = clamp(this.amount + dt * (f > 0.03 ? f / seconds : -drop));
  }
}
