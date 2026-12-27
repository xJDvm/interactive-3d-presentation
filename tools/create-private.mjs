/** Creates private/ as a copy of the example. Git ignores it: your story goes there. Usage: npm run private */
import { cpSync, existsSync } from 'node:fs';

if (existsSync('private')) {
  console.log('private/ already exists; it was left untouched.');
} else {
  cpSync('example', 'private', { recursive: true });
  cpSync('tools/voice.json', 'private/voice.json');
  console.log('Done. Edit private/content.ts, put your photos in private/public/photos/ and run `npm run voices`.');
}
