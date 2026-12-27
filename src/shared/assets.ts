/** Files downloaded before starting and kept in memory: after that, nothing depends on the internet. */

const voicesEs = new Map<string, string>();
const route = (src: string) => (/^(blob|data|https?):/.test(src) ? src : '/' + src.replace(/^\//, ''));
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The in-memory copy if it was downloaded; otherwise, the usual address. */
export const asset = (src: string) => voicesEs.get(route(src)) ?? route(src);

/** Keeps trying if the network fails. Returns null if the file does not exist, which retrying cannot fix. */
export async function download(src: string, attempts = 4): Promise<Blob | null> {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(route(src), { signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.blob();
      if (r.status === 404) { console.warn('Not found:', src); return null; }
      throw new Error(`${r.status} en ${src}`);
    } catch (e) {
      if (i >= attempts) throw e;
      await pause(400 * 2 ** i);
    }
  }
}

/** Downloads a photo and keeps it in memory. */
export async function storePhoto(src: string) {
  if (voicesEs.has(route(src))) return;
  const b = await download(src);
  if (b) voicesEs.set(route(src), URL.createObjectURL(b));
}

/** Runs the tasks a few at a time so the connection does not choke. Returns the ones that failed. */
export async function inBatches<T>(list: T[], action: (x: T) => Promise<unknown>, onProgress: () => void = () => {}, parallel = 8): Promise<T[]> {
  const tail = [...list], failures: T[] = [];
  await Promise.all(Array.from({ length: Math.min(parallel, tail.length) }, async () => {
    for (let x = tail.shift(); x !== undefined; x = tail.shift()) { try { await action(x); onProgress(); } catch { failures.push(x); } }
  }));
  return failures;
}

/** Textures assembled while the world is built. The preload waits for them to finish. */
export const pendingTextures: Promise<unknown>[] = [];
