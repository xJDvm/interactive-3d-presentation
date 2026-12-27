import { FEATURED, TEXTS } from '../content/story';
import { asset } from '../shared/assets';
import { timing } from './world/timing';
import { clamp, bounce, smooth, segment } from './world/base';
import { STAGE_TEXT } from '../content/ui-text';

const $ = (id: string) => document.getElementById(id)!;
const he = (className: string, text = '', tag = 'div') => { const e = document.createElement(tag); e.className = className; e.textContent = text; return e; };

/** The photo is already in memory; it is decoded from now on so it does not show up blank. */
const image = (s: string) => { const i = document.createElement('img'); i.src = asset(s); i.alt = ''; void i.decode().catch(() => {}); return i; };

/** What goes on top of the 3D world: the warning, the credits, the cinema bars, the cuts to black and the snapshots. */
export class Screens {
  private notice = $('warning');
  private credits = $('credits');
  private strip = $('credits').querySelector<HTMLElement>('.strip')!;
  private album = $('album');
  private cut = -1;
  private onCut?: () => void;
  private photos: HTMLElement[] = [];
  private flash = 0;

  constructor() {
    const letter = this.notice.querySelector('.letters')!, doubled = [...TEXTS.terms, ...TEXTS.terms];
    letter.append(...doubled.map((t) => he('', t, 'p')));
  }

  /** Cut to black: the camera changes halfway through. */
  black(action: () => void) { this.onCut?.(); this.cut = 0; this.onCut = action; }
  lightning() { this.flash = 1; }

  /** Snapshots of the moment. They appear during the line, on the side opposite the narrator. */
  putPhotos(src: string[] | undefined, right: boolean) {
    this.album.replaceChildren(); this.photos = [];
    this.album.className = (right ? 'right' : '') + ` n${Math.min(4, src?.length ?? 0)}`;
    for (const s of src ?? []) { const f = he(!FEATURED.length ? 'photo' : FEATURED.includes(s) ? 'photo big' : 'photo small'), i = image(s); f.append(i); this.album.append(f); this.photos.push(f); }
  }

  /** The credits: those of the fake ending are short; the real ones include photos and every guest. */
  buildCredits(title: string, guests: string[], photos: string[]) {
    this.strip.replaceChildren(he('end', title));
    for (const [role, name] of TEXTS.credits) this.strip.append(he('role', role), he('name', name));
    if (guests.length) this.strip.append(he('role', STAGE_TEXT.guestsRole), ...guests.map((n) => he('name', n)));
    const c = this.credits.querySelector('.reel')!; c.replaceChildren(...photos.map(image));
  }

  update(dt: number, t: number, scene: string, m: number, tm: number, cinema: boolean) {
    // Cut to black
    if (this.cut >= 0) { this.cut += dt; if (this.cut > 0.3 && this.onCut) { const f = this.onCut; this.onCut = undefined; f(); } if (this.cut > 0.9) this.cut = -1; }
    const n = this.cut < 0 ? 0 : this.cut < 0.3 ? this.cut / 0.3 : 1 - clamp((this.cut - 0.4) / 0.5);
    $('black').style.opacity = n.toFixed(3);
    this.flash = Math.max(0, this.flash - dt * 1.9); $('flash').style.opacity = (this.flash * (0.55 + 0.45 * Math.sin(this.flash * 26)) * 0.75).toFixed(3);
    document.body.classList.toggle('cinema', cinema);

    // Warning
    const isNotice = scene === 'notice'; this.notice.hidden = !isNotice;
    if (isNotice) {
      const a = TEXTS.notices[m - 1], h = this.notice.querySelector<HTMLElement>('h2')!, s = this.notice.querySelector<HTMLElement>('.stamp')!, txt = a?.title ?? STAGE_TEXT.aboutToStart;
      if (h.textContent !== txt) { h.textContent = txt; s.textContent = a?.stamp ?? ''; }
      const e = smooth(segment(tm, 0, 0.6)), q = a ? segment(tm, Math.max(1.6, timing.at(0.92)), 0.22) : 0;
      h.style.opacity = String(e); h.style.transform = `translateY(${(1 - e) * 3}vh)`;
      s.style.opacity = q ? '1' : '0'; s.style.transform = `rotate(-9deg) scale(${3 - 2 * q})`;
      this.notice.style.transform = q === 1 && tm < Math.max(1.6, timing.at(0.92)) + 0.4 ? `translate(${Math.sin(t * 90) * 0.4}vh, ${Math.cos(t * 80) * 0.4}vh)` : '';
      const l = this.notice.querySelector<HTMLElement>('.letters')!; l.style.transform = `translateY(${-((t * 1.6) % 50)}%)`; this.notice.classList.toggle('none', !a);
    }

    // Fake ending (court 4 and 5) and real credits (final 4)
    let display = 0, y = 0, back = false;
    if (scene === 'court' && m === 4) { display = smooth(segment(tm, timing.part(0.5, 3, 5), 1.4)); y = Math.max(0, tm - timing.part(0.5, 3, 5) - 2.6) * 9; }
    else if (scene === 'court' && m === 5) { const q = segment(tm, 2.6, 1.7); y = 70 * (1 - q); display = 1 - smooth(segment(tm, 4.2, 0.5)); back = q > 0 && q < 1; }
    else if (scene === 'final' && m === 4 && timing.end > 0) { display = smooth(segment(timing.end, 2, 1.5)); y = Math.max(0, timing.end - 4.5) * 8.5; }
    this.credits.hidden = display <= 0; this.credits.style.opacity = display.toFixed(3); this.credits.classList.toggle('rewind', back);
    this.credits.classList.toggle('truth', scene === 'final');
    const length = (this.strip.scrollHeight / innerHeight) * 100; this.strip.style.transform = `translateY(${-Math.min(y, Math.max(0, length - 60))}vh)`;
    if (scene === 'final') this.credits.querySelector<HTMLElement>('.reel')!.style.transform = `translateY(${-Math.min(y * 0.9, 900)}vh)`;

    this.photos.forEach((f, i) => {
      const q = segment(tm, Math.max(1.4, timing.at(0.18 + (i / Math.max(1, this.photos.length)) * 0.5)), 0.55), g = [-4, 3, -2, 5][i % 4];
      f.style.opacity = String(clamp(q * 3)); f.style.transform = `translateY(${(1 - bounce(q)) * 26}vh) rotate(${g + (1 - q) * 14 + Math.sin(t * 0.8 + i) * 0.5}deg)`;
    });
  }
}
