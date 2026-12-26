/** Subtítulos del Heraldo: la frase sale por pedazos y palabra por palabra, siguiendo la voz. */
const RETRASO = 0.2;

interface Pedazo { desde: number; palabras: { texto: string; en: number }[] }

/** Corta en cada final de oración y junta los tramos entre comas mientras quepan en una línea corta. */
export function partir(texto: string, tiempos: number[]): Pedazo[] {
  const r: Pedazo[] = [], palabras = texto.split(/\s+/).filter(Boolean); let tramo: Pedazo['palabras'] = [], cerrado = true;
  palabras.forEach((p, i) => {
    tramo.push({ texto: p, en: tiempos[i] });
    const oracion = /[.!?…:]$/.test(p); if (!oracion && !/[,;]$/.test(p) && i < palabras.length - 1) return;
    const previo = r[r.length - 1], largo = (l: Pedazo['palabras']) => l.reduce((s, x) => s + x.texto.length + 1, 0);
    if (!cerrado && previo && largo(previo.palabras) + largo(tramo) <= 36) previo.palabras.push(...tramo);
    else r.push({ desde: tramo[0].en, palabras: tramo });
    tramo = []; cerrado = oracion;
  });
  return r;
}

/** Sin los tiempos medidos de la grabación se reparten según las letras. */
export function estimar(texto: string, dura: number) {
  const palabras = texto.split(/\s+/).filter(Boolean), peso = (p: string) => p.length + 1 + (/[.!?…:]$/.test(p) ? 6 : /[,;]$/.test(p) ? 3 : 0);
  const total = palabras.reduce((s, p) => s + peso(p), 0) || 1; let van = 0;
  return palabras.map((p) => { const t = (van / total) * dura; van += peso(p); return t; });
}

export class Subtitulos {
  private pedazos: Pedazo[] = [];
  private visto = -1;
  private minimo = 0;
  constructor(private caja: HTMLElement) {}

  /** `minimo`: segundos de voz sola antes del primer texto. */
  poner(texto: string, tiempos: number[], minimo = 0) { this.pedazos = partir(texto, tiempos); this.visto = -1; this.minimo = minimo; this.caja.classList.remove('ver'); }

  /** `s`: por qué segundo va la voz; -1 si no toca mostrar nada. */
  actualizar(s: number) {
    let n = -1; if (s >= this.minimo) this.pedazos.forEach((p, i) => { if (s >= p.desde + RETRASO) n = i; });
    this.caja.classList.toggle('ver', n >= 0); if (n < 0) { this.visto = -1; return; }
    const { palabras } = this.pedazos[n];
    // Todas ocupan su sitio desde el principio: así la línea no se mueve mientras se llena
    if (n !== this.visto) { this.visto = n; this.caja.replaceChildren(...palabras.flatMap((p) => { const e = document.createElement('span'); e.textContent = p.texto; return [e, ' ']; })); }
    palabras.forEach((p, i) => this.caja.children[i].classList.toggle('dicha', s >= p.en + RETRASO));
  }
}
