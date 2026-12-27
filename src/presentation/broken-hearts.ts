import { ICONS } from '../shared/icons';

/** Broken hearts of the fake ending. They live on the page and not in the 3D world, because the credits cover it. */
export class BrokenHearts {
  private box = document.getElementById('broken-hearts')!;
  /** `x`, `y`: where on the screen it starts, from -1 to 1. */
  throwIt(x: number, y: number, name: string, color: string) {
    if (this.box.children.length >= 40) return;
    const e = document.createElement('div'), n = document.createElement('span'); e.innerHTML = ICONS.broken; n.textContent = name; e.append(n);
    e.style.left = `${8 + (x * 0.5 + 0.5) * 84}%`; e.style.top = `${Math.max(48, Math.min(88, (0.5 - y * 0.5) * 100))}%`;
    e.style.setProperty('--c', color); e.style.setProperty('--dx', `${((Math.random() - 0.5) * 60).toFixed(1)}vh`);
    this.box.append(e); setTimeout(() => e.remove(), 2500);
  }
}
