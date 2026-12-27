/**
 * Everything that has to be ready before starting: files in memory and scenes already drawn once,
 * so neither the internet nor the graphics card interrupts the show halfway.
 */
import type { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { PHOTOS, STORY, TEXTS } from '../content/story';
import { pendingTextures, storePhoto, inBatches } from '../shared/assets';
import type { Sound } from './sound';
import { THREE } from './world/base';
import { STAGE_TEXT } from '../content/ui-text';

const $ = (id: string) => document.getElementById(id)!;
let done = 0;
/** The bar never goes back. Waits one frame so it gets to be seen. */
function progress(p: number, text?: string) {
  done = Math.max(done, p); $('loading-progress').style.transform = `scaleX(${done.toFixed(3)})`;
  if (text) $('loading-text').textContent = text;
  // With the tab hidden there are no frames: the timer keeps it from waiting forever
  return new Promise<void>((r) => { const f = () => { clearTimeout(q); r(); }, q = setTimeout(f, 120); requestAnimationFrame(() => setTimeout(f)); });
}

const USED_PHOTOS = [...new Set([
  ...STORY.flatMap((e) => e.moments).flatMap((m) => m.photos ?? []), ...PHOTOS.flatMap((f) => [f.src, ...(f.screens ?? [])]), TEXTS.thanksPhoto,
].filter(Boolean))];

/** Downloads voices and photos. If something fails after several attempts, the presenter decides whether to retry or start anyway. */
export async function downloadAll(sound: Sound) {
  await progress(0.03, STAGE_TEXT.downloading);
  type Task = () => Promise<unknown>;
  let pending: Task[] = USED_PHOTOS.map((s) => () => storePhoto(s)), total = pending.length, readyCount = 0;
  const voices = async () => { const v = await sound.voices(); pending.push(...v); total += v.length; };
  const count = () => { readyCount++; void progress(0.05 + 0.65 * (readyCount / total)); };
  try { await voices(); } catch { pending.push(async () => { for (const v of await sound.voices()) await v(); }); total++; }
  for (;;) {
    pending = await inBatches(pending, (f) => f(), count);
    if (!pending.length || !(await ask(pending.length))) return;
  }
}
function ask(n: number) {
  $('loading-text').textContent = STAGE_TEXT.filesMissing(n);
  $('loading-failure').hidden = false; $('loading-retry').focus();
  return new Promise<boolean>((r) => {
    const end = (another: boolean) => { $('loading-failure').hidden = true; $('loading-text').textContent = STAGE_TEXT.downloading; r(another); };
    $('loading-retry').onclick = () => end(true); $('loading-skip').onclick = () => end(false);
  });
}

/**
 * Draws every world once with everything in view, including what appears later. This way the textures,
 * geometries and programs are already on the graphics card when the scene enters.
 */
export async function warmUp(render: THREE.WebGLRenderer, comp: EffectComposer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, worlds: { root: THREE.Object3D; x: number }[], always: THREE.Object3D[]) {
  await progress(0.74, STAGE_TEXT.preparing); await Promise.allSettled(pendingTextures);
  const before = new Map<THREE.Object3D, [boolean, boolean]>();
  const show = (r: THREE.Object3D) => r.traverse((o) => { if (!before.has(o)) before.set(o, [o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  try {
    for (const s of always) show(s);
    for (const m of worlds) { show(m.root); m.root.visible = false; }
    // Programs compile in parallel where possible; with a limit, because drawing finishes them anyway
    render.setRenderTarget(comp.readBuffer);
    const list = render.compileAsync(scene, camera); render.setRenderTarget(null);
    await Promise.race([list.catch(() => {}), new Promise((r) => setTimeout(r, 15000))]);
    for (const [i, m] of worlds.entries()) {
      await progress(0.78 + 0.2 * (i / worlds.length));
      m.root.visible = true; camera.position.set(m.x, 4, 18); camera.lookAt(m.x, 2, 0); camera.updateMatrixWorld();
      comp.render(); m.root.visible = false;
      // Reading a pixel forces it to really finish before moving on
      const gl = render.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }
  } catch (e) { console.warn('Could not warm everything up:', e); }
  for (const [o, [v, f]] of before) { o.visible = v; o.frustumCulled = f; }
}

export async function openCurtain() {
  await progress(1, STAGE_TEXT.allReady); const c = $('loading');
  c.classList.add('gone'); setTimeout(() => c.remove(), 900);
}
