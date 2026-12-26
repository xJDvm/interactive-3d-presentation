/** Archivos que se bajan antes de empezar y quedan en memoria: después nada depende de internet. */

const locales = new Map<string, string>();
const ruta = (src: string) => (/^(blob|data|https?):/.test(src) ? src : '/' + src.replace(/^\//, ''));
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** La copia en memoria si ya se bajó; si no, la dirección de siempre. */
export const recurso = (src: string) => locales.get(ruta(src)) ?? ruta(src);

/** Insiste si la red falla. Devuelve null si el archivo no existe, que no se arregla insistiendo. */
export async function bajar(src: string, intentos = 4): Promise<Blob | null> {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(ruta(src), { signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.blob();
      if (r.status === 404) { console.warn('No existe', src); return null; }
      throw new Error(`${r.status} en ${src}`);
    } catch (e) {
      if (i >= intentos) throw e;
      await pausa(400 * 2 ** i);
    }
  }
}

/** Baja una foto y la deja en memoria. */
export async function guardarFoto(src: string) {
  if (locales.has(ruta(src))) return;
  const b = await bajar(src);
  if (b) locales.set(ruta(src), URL.createObjectURL(b));
}

/** Hace las tareas de a pocas para no ahogar la conexión. Devuelve las que fallaron. */
export async function porTandas<T>(lista: T[], hacer: (x: T) => Promise<unknown>, alAvanzar: () => void = () => {}, juntas = 8): Promise<T[]> {
  const cola = [...lista], fallas: T[] = [];
  await Promise.all(Array.from({ length: Math.min(juntas, cola.length) }, async () => {
    for (let x = cola.shift(); x !== undefined; x = cola.shift()) { try { await hacer(x); alAvanzar(); } catch { fallas.push(x); } }
  }));
  return fallas;
}

/** Texturas que se arman mientras se construye el mundo. La precarga espera a que terminen. */
export const armando: Promise<unknown>[] = [];
