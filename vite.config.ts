import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/** Si existe privado/contenido.ts se publica tu versión; si no, el ejemplo. */
const carpeta = existsSync('privado/contenido.ts') ? 'privado' : 'ejemplo';
console.log(`Contenido: ${carpeta}/`);

export default defineConfig({
  publicDir: `${carpeta}/public`,
  resolve: { alias: { '@contenido': resolve(carpeta, 'contenido.ts') } },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { telefono: 'index.html', presentar: 'presentar.html' } },
  },
});
