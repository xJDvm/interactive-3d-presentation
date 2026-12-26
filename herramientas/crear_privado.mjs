/** Crea privado/ como copia del ejemplo. Git la ignora: ahí va tu historia. Uso: npm run privado */
import { cpSync, existsSync } from 'node:fs';

if (existsSync('privado')) {
  console.log('privado/ ya existe; no se toca.');
} else {
  cpSync('ejemplo', 'privado', { recursive: true });
  cpSync('herramientas/voz.json', 'privado/voz.json');
  console.log('Listo. Edita privado/contenido.ts, pon tus fotos en privado/public/fotos/ y corre `npm run voces`.');
}
