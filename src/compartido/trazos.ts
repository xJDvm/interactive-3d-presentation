import { BORRADOR, HOJA, PINTURAS, type Trazo } from './protocolo';

type Ctx = CanvasRenderingContext2D;
/** Anchos de cada grosor, como parte del lado de la hoja. */
const LAPIZ = [0.016, 0.038, 0.09], GOMA = [0.05, 0.1, 0.18];
export const PAPEL = '#18214f';

export const estilo = (tinta: number, grosor: number) => tinta * 3 + grosor;

/** Un trazo de luz sobre un cuadrado de `lado` píxeles: halo, color y un centro más claro. El borrador quita lo que haya debajo. */
export function pintarTrazo(c: Ctx, lado: number, trazo: Trazo) {
  const tinta = Math.floor(trazo[0] / 3), g = trazo[0] % 3, k = lado / HOJA, n = trazo.length;
  if (n < 3) return;
  c.save(); c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.moveTo(trazo[1] * k, trazo[2] * k);
  // Curvas por los puntos medios: el dedo va rápido y con rectas se verían las esquinas
  for (let i = 3; i < n - 2; i += 2) c.quadraticCurveTo(trazo[i] * k, trazo[i + 1] * k, ((trazo[i] + trazo[i + 2]) / 2) * k, ((trazo[i + 1] + trazo[i + 3]) / 2) * k);
  c.lineTo(trazo[n - 2] * k + (n === 3 ? 0.1 : 0), trazo[n - 1] * k);
  const pasada = (ancho: number, color: string, alfa: number) => { c.lineWidth = ancho * lado; c.strokeStyle = color; c.globalAlpha = alfa; c.stroke(); };
  if (tinta === BORRADOR) { c.globalCompositeOperation = 'destination-out'; pasada(GOMA[g], '#000', 1); } else {
    const color = PINTURAS[tinta], w = LAPIZ[g];
    pasada(w * 1.3 + 0.022, color, 0.2); pasada(w, color, 1);
    // La tinta oscura no brilla: sirve para ojos y bigotes
    if (tinta < BORRADOR - 1) pasada(w * 0.36, '#fffbe8', [0.9, 0.7, 0.28][g]);
  }
  c.restore();
}
