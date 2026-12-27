/** How long the presentation lasts, scene by scene. Usage: npm run timings */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { STORY } from '../src/content/story.ts';

const dir = `${existsSync('private/content.ts') ? 'private' : 'example'}/public/voices`;
const voices = JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8')) as Record<string, { file: string; text: string }>;
/** How long the game of each moment lasts when it has no `game`. */
const PLAY_TIME: Record<string, number> = { room: 1.5, look: 8, bridge: 20, steps: 14, memory: 14, poll: 11, wish: 40, end: 10, lights: 20, planes: 20, balloon: 14, drawing: 14, standings: 4 };
const clock = (s: number) => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
let estimated = 0, talk = 0, playing = 0;

function voice(id: string, text?: string) {
  if (!text) return 0;
  const v = voices[id], route = v && `${dir}/${v.file}`;
  if (v?.text === text && existsSync(route)) try {
    return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', route], { encoding: 'utf8' }));
  } catch { /* without ffprobe it is estimated */ }
  estimated++;
  return 0.9 + text.length * 0.068;
}

console.log('Scene        Moments   Voice    Play   Total   Elapsed');
let total = 0;
for (const e of STORY) {
  let v = 0, j = 0;
  e.moments.forEach((m, i) => { const r = Object.values(m.reaction ?? {}); v += (r.length ? Math.max(...r.map((x) => voice(x.id, x.voice))) : voice(m.id, m.voice)) + (m.wait ?? 0) + (i ? 0.7 : 2.3); j += m.game ?? (e.id === 'qr' ? 45 : PLAY_TIME[m.view.kind] ?? 8); });
  talk += v; playing += j; total += v + j;
  console.log(e.id.padEnd(12), String(e.moments.length).padStart(6), clock(v).padStart(8), clock(j).padStart(8), clock(v + j).padStart(7), clock(total).padStart(8));
}
console.log(`\nTotal: ${clock(total)} (the Moon speaks for ${clock(talk)} and the room plays for ${clock(playing)})`);
if (estimated) console.log(`${estimated} lines have no audio with the current text yet: their duration is an estimate.`);
