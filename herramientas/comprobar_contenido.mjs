/** Antes de desplegar: evita publicar el ejemplo creyendo que es tu historia. */
import { existsSync } from 'node:fs';

if (!existsSync('privado/contenido.ts') && !process.env.PUBLICAR_EJEMPLO) {
  console.error('No existe privado/contenido.ts, así que se publicaría el ejemplo.\n- Para publicar tu historia: npm run privado, edítala y repite.\n- Para publicar el ejemplo a propósito: PUBLICAR_EJEMPLO=1 npm run desplegar');
  process.exit(1);
}
