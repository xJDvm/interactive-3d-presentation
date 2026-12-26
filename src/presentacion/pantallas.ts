import { DESTACADAS, TEXTOS } from '../contenido/historia';
import { recurso } from '../compartido/recursos';
import { ritmo } from './mundo/ritmo';
import { limitar, rebote, suave, tramo } from './mundo/base';

const $ = (id: string) => document.getElementById(id)!;
const el = (clase: string, texto = '', tag = 'div') => { const e = document.createElement(tag); e.className = clase; e.textContent = texto; return e; };

/** La foto ya está en memoria; se descomprime desde ahora para que no aparezca en blanco. */
const imagen = (s: string) => { const i = document.createElement('img'); i.src = recurso(s); i.alt = ''; void i.decode().catch(() => {}); return i; };

/** Lo que va por encima del mundo 3D: la advertencia, los créditos, las franjas de cine, los cortes a negro y las instantáneas. */
export class Pantallas {
  private aviso = $('advertencia');
  private creditos = $('creditos');
  private tira = $('creditos').querySelector<HTMLElement>('.tira')!;
  private album = $('album');
  private corte = -1;
  private alCortar?: () => void;
  private fotos: HTMLElement[] = [];
  private rayo = 0;

  constructor() {
    const letra = this.aviso.querySelector('.letra')!, dos = [...TEXTOS.terminos, ...TEXTOS.terminos];
    letra.append(...dos.map((t) => el('', t, 'p')));
  }

  /** Corte a negro: a mitad de camino cambia la cámara. */
  negro(hacer: () => void) { this.alCortar?.(); this.corte = 0; this.alCortar = hacer; }
  relampago() { this.rayo = 1; }

  /** Instantáneas del momento. Aparecen durante la frase, del lado contrario al narrador. */
  ponerFotos(src: string[] | undefined, derecha: boolean) {
    this.album.replaceChildren(); this.fotos = [];
    this.album.className = (derecha ? 'der' : '') + ` n${Math.min(4, src?.length ?? 0)}`;
    for (const s of src ?? []) { const f = el(!DESTACADAS.length ? 'foto' : DESTACADAS.includes(s) ? 'foto grande' : 'foto chica'), i = imagen(s); f.append(i); this.album.append(f); this.fotos.push(f); }
  }

  /** Los créditos: el del final falso es corto; el de verdad lleva fotos y a todos los invitados. */
  armarCreditos(titulo: string, invitados: string[], fotos: string[]) {
    this.tira.replaceChildren(el('fin', titulo));
    for (const [rol, nombre] of TEXTOS.creditos) this.tira.append(el('rol', rol), el('nombre', nombre));
    if (invitados.length) this.tira.append(el('rol', 'Luciérnagas'), ...invitados.map((n) => el('nombre', n)));
    const c = this.creditos.querySelector('.rollo')!; c.replaceChildren(...fotos.map(imagen));
  }

  actualizar(dt: number, t: number, escena: string, m: number, tm: number, cine: boolean) {
    // Corte a negro
    if (this.corte >= 0) { this.corte += dt; if (this.corte > 0.3 && this.alCortar) { const f = this.alCortar; this.alCortar = undefined; f(); } if (this.corte > 0.9) this.corte = -1; }
    const n = this.corte < 0 ? 0 : this.corte < 0.3 ? this.corte / 0.3 : 1 - limitar((this.corte - 0.4) / 0.5);
    $('negro').style.opacity = n.toFixed(3);
    this.rayo = Math.max(0, this.rayo - dt * 1.9); $('destello').style.opacity = (this.rayo * (0.55 + 0.45 * Math.sin(this.rayo * 26)) * 0.75).toFixed(3);
    document.body.classList.toggle('cine', cine);

    // Advertencia
    const av = escena === 'aviso'; this.aviso.hidden = !av;
    if (av) {
      const a = TEXTOS.avisos[m - 1], h = this.aviso.querySelector<HTMLElement>('h2')!, s = this.aviso.querySelector<HTMLElement>('.sello')!, txt = a?.titulo ?? 'La función está por comenzar';
      if (h.textContent !== txt) { h.textContent = txt; s.textContent = a?.sello ?? ''; }
      const e = suave(tramo(tm, 0, 0.6)), q = a ? tramo(tm, Math.max(1.6, ritmo.en(0.92)), 0.22) : 0;
      h.style.opacity = String(e); h.style.transform = `translateY(${(1 - e) * 3}vh)`;
      s.style.opacity = q ? '1' : '0'; s.style.transform = `rotate(-9deg) scale(${3 - 2 * q})`;
      this.aviso.style.transform = q === 1 && tm < Math.max(1.6, ritmo.en(0.92)) + 0.4 ? `translate(${Math.sin(t * 90) * 0.4}vh, ${Math.cos(t * 80) * 0.4}vh)` : '';
      const l = this.aviso.querySelector<HTMLElement>('.letra')!; l.style.transform = `translateY(${-((t * 1.6) % 50)}%)`; this.aviso.classList.toggle('sin', !a);
    }

    // Final falso (cancha 4 y 5) y créditos de verdad (final 4)
    let ver = 0, y = 0, atras = false;
    if (escena === 'cancha' && m === 4) { ver = suave(tramo(tm, ritmo.parte(0.5, 3, 5), 1.4)); y = Math.max(0, tm - ritmo.parte(0.5, 3, 5) - 2.6) * 9; }
    else if (escena === 'cancha' && m === 5) { const q = tramo(tm, 2.6, 1.7); y = 70 * (1 - q); ver = 1 - suave(tramo(tm, 4.2, 0.5)); atras = q > 0 && q < 1; }
    else if (escena === 'final' && m === 4 && ritmo.fin > 0) { ver = suave(tramo(ritmo.fin, 2, 1.5)); y = Math.max(0, ritmo.fin - 4.5) * 8.5; }
    this.creditos.hidden = ver <= 0; this.creditos.style.opacity = ver.toFixed(3); this.creditos.classList.toggle('atras', atras);
    this.creditos.classList.toggle('verdad', escena === 'final');
    const largo = (this.tira.scrollHeight / innerHeight) * 100; this.tira.style.transform = `translateY(${-Math.min(y, Math.max(0, largo - 60))}vh)`;
    if (escena === 'final') this.creditos.querySelector<HTMLElement>('.rollo')!.style.transform = `translateY(${-Math.min(y * 0.9, 900)}vh)`;

    this.fotos.forEach((f, i) => {
      const q = tramo(tm, Math.max(1.4, ritmo.en(0.18 + (i / Math.max(1, this.fotos.length)) * 0.5)), 0.55), g = [-4, 3, -2, 5][i % 4];
      f.style.opacity = String(limitar(q * 3)); f.style.transform = `translateY(${(1 - rebote(q)) * 26}vh) rotate(${g + (1 - q) * 14 + Math.sin(t * 0.8 + i) * 0.5}deg)`;
    });
  }
}
