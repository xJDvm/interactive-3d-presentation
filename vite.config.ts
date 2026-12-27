import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

/** If private/content.ts exists your version is published; otherwise, the example. */
const folder = existsSync('private/content.ts') ? 'private' : 'example';
console.log(`Content: ${folder}/`);

export default defineConfig({
  publicDir: `${folder}/public`,
  resolve: { alias: { '@content': resolve(folder, 'content.ts') } },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { phone: 'index.html', present: 'present.html' } },
  },
});
