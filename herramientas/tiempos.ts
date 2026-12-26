/** Cuánto dura la presentación, escena por escena. Uso: npm run tiempos */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { HISTORIA } from '../src/contenido/historia.ts';

const dir = `${existsSync('privado/contenido.ts') ? 'privado' : 'ejemplo'}/public/voces`;
const voces = JSON.parse(readFileSync(`${dir}/manifiesto.json`, 'utf8')) as Record<string, { archivo: string; texto: string }>;
/** Lo que dura el juego de cada momento si no trae `juego`. */
const JUEGO: Record<string, number> = { sala: 1.5, mira: 8, puente: 20, pasos: 14, recuerdo: 14, encuesta: 11, deseo: 40, fin: 10, luces: 20, aviones: 20, globo: 14, dibujo: 14, tabla: 4 };
const reloj = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
let estimadas = 0, habla = 0, juega = 0;

function voz(id: string, texto?: string) {
  if (!texto) return 0;
  const v = voces[id], ruta = v && `${dir}/${v.archivo}`;
  if (v?.texto === texto && existsSync(ruta)) try {
    return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ruta], { encoding: 'utf8' }));
  } catch { /* sin ffprobe se estima */ }
  estimadas++;
  return 0.9 + texto.length * 0.068;
}

console.log('Escena       Momentos   Voz    Juego   Total   Va por');
let total = 0;
for (const e of HISTORIA) {
  let v = 0, j = 0;
  e.momentos.forEach((m, i) => { const r = Object.values(m.reaccion ?? {}); v += (r.length ? Math.max(...r.map((x) => voz(x.id, x.voz))) : voz(m.id, m.voz)) + (m.espera ?? 0) + (i ? 0.7 : 2.3); j += m.juego ?? (e.id === 'qr' ? 45 : JUEGO[m.vista.tipo] ?? 8); });
  habla += v; juega += j; total += v + j;
  console.log(e.id.padEnd(12), String(e.momentos.length).padStart(6), reloj(v).padStart(8), reloj(j).padStart(8), reloj(v + j).padStart(7), reloj(total).padStart(8));
}
console.log(`\nTotal: ${reloj(total)} (la Luna habla ${reloj(habla)} y la sala juega ${reloj(juega)})`);
if (estimadas) console.log(`${estimadas} frases aún no tienen audio con el texto actual: su duración es estimada.`);
