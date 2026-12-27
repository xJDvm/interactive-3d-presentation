/** The Herald's subtitles: the line comes out in chunks and word by word, following the voice. */
const DELAY = 0.2;

interface Chunk { from: number; words: { text: string; at: number }[] }

/** Cuts at every end of sentence and joins the stretches between commas while they fit in a short line. */
export function split(text: string, timings: number[]): Chunk[] {
  const r: Chunk[] = [], words = text.split(/\s+/).filter(Boolean); let segment: Chunk['words'] = [], closed = true;
  words.forEach((p, i) => {
    segment.push({ text: p, at: timings[i] });
    const sentence = /[.!?…:]$/.test(p); if (!sentence && !/[,;]$/.test(p) && i < words.length - 1) return;
    const previous = r[r.length - 1], length = (l: Chunk['words']) => l.reduce((s, x) => s + x.text.length + 1, 0);
    if (!closed && previous && length(previous.words) + length(segment) <= 36) previous.words.push(...segment);
    else r.push({ from: segment[0].at, words: segment });
    segment = []; closed = sentence;
  });
  return r;
}

/** Without timings measured on the recording, they are distributed by letters. */
export function estimate(text: string, duration: number) {
  const words = text.split(/\s+/).filter(Boolean), weight = (p: string) => p.length + 1 + (/[.!?…:]$/.test(p) ? 6 : /[,;]$/.test(p) ? 3 : 0);
  const total = words.reduce((s, p) => s + weight(p), 0) || 1; let going = 0;
  return words.map((p) => { const t = (going / total) * duration; going += weight(p); return t; });
}

export class Subtitles {
  private chunks: Chunk[] = [];
  private seen = -1;
  private minimum = 0;
  constructor(private box: HTMLElement) {}

  /** `minimum`: seconds of voice alone before the first text. */
  put(text: string, timings: number[], minimum = 0) { this.chunks = split(text, timings); this.seen = -1; this.minimum = minimum; this.box.classList.remove('display'); }

  /** `s`: which second the voice is at; -1 if nothing should be shown. */
  update(s: number) {
    let n = -1; if (s >= this.minimum) this.chunks.forEach((p, i) => { if (s >= p.from + DELAY) n = i; });
    this.box.classList.toggle('display', n >= 0); if (n < 0) { this.seen = -1; return; }
    const { words } = this.chunks[n];
    // All of them take their place from the start: this way the line does not move while it fills
    if (n !== this.seen) { this.seen = n; this.box.replaceChildren(...words.flatMap((p) => { const e = document.createElement('span'); e.textContent = p.text; return [e, ' ']; })); }
    words.forEach((p, i) => this.box.children[i].classList.toggle('spoken', s >= p.at + DELAY));
  }
}
