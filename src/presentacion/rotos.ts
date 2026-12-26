import { ICONO } from '../compartido/iconos';

/** Corazones rotos del falso final. Van en la página y no en el mundo 3D, porque los créditos lo tapan. */
export class Rotos {
  private caja = document.getElementById('rotos')!;
  /** `x`, `y`: de dónde sale en la pantalla, de -1 a 1. */
  lanzar(x: number, y: number, nombre: string, color: string) {
    if (this.caja.children.length >= 40) return;
    const e = document.createElement('div'), n = document.createElement('span'); e.innerHTML = ICONO.roto; n.textContent = nombre; e.append(n);
    e.style.left = `${8 + (x * 0.5 + 0.5) * 84}%`; e.style.top = `${Math.max(48, Math.min(88, (0.5 - y * 0.5) * 100))}%`;
    e.style.setProperty('--c', color); e.style.setProperty('--dx', `${((Math.random() - 0.5) * 60).toFixed(1)}vh`);
    this.caja.append(e); setTimeout(() => e.remove(), 2500);
  }
}
