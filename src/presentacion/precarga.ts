/**
 * Todo lo que tiene que estar listo antes de empezar: archivos en memoria y escenas ya dibujadas una vez,
 * para que ni internet ni la tarjeta gráfica corten la función a la mitad.
 */
import type { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { FOTOS, HISTORIA, TEXTOS } from '../contenido/historia';
import { armando, guardarFoto, porTandas } from '../compartido/recursos';
import type { Sonido } from './sonido';
import { THREE } from './mundo/base';

const $ = (id: string) => document.getElementById(id)!;
let hecho = 0;
/** La barra nunca retrocede. Se espera un cuadro para que se alcance a ver. */
function avance(p: number, texto?: string) {
  hecho = Math.max(hecho, p); $('carga-avance').style.transform = `scaleX(${hecho.toFixed(3)})`;
  if (texto) $('carga-texto').textContent = texto;
  // Con la pestaña oculta no hay cuadros: el reloj evita que se quede esperando
  return new Promise<void>((r) => { const f = () => { clearTimeout(q); r(); }, q = setTimeout(f, 120); requestAnimationFrame(() => setTimeout(f)); });
}

const FOTOS_USADAS = [...new Set([
  ...HISTORIA.flatMap((e) => e.momentos).flatMap((m) => m.fotos ?? []), ...FOTOS.flatMap((f) => [f.src, ...(f.pantallas ?? [])]), TEXTOS.fotoGracias,
].filter(Boolean))];

/** Baja voces y fotos. Si algo falla tras varios intentos, quien presenta decide si reintenta o empieza así. */
export async function bajarTodo(sonido: Sonido) {
  await avance(0.03, 'Bajando voces y fotos');
  type Tarea = () => Promise<unknown>;
  let pendientes: Tarea[] = FOTOS_USADAS.map((s) => () => guardarFoto(s)), total = pendientes.length, listas = 0;
  const voces = async () => { const v = await sonido.voces(); pendientes.push(...v); total += v.length; };
  const contar = () => { listas++; void avance(0.05 + 0.65 * (listas / total)); };
  try { await voces(); } catch { pendientes.push(async () => { for (const v of await sonido.voces()) await v(); }); total++; }
  for (;;) {
    pendientes = await porTandas(pendientes, (f) => f(), contar);
    if (!pendientes.length || !(await preguntar(pendientes.length))) return;
  }
}
function preguntar(n: number) {
  $('carga-texto').textContent = `${n === 1 ? 'Falta 1 archivo' : `Faltan ${n} archivos`}. Revisa el internet.`;
  $('carga-falla').hidden = false; $('carga-otra').focus();
  return new Promise<boolean>((r) => {
    const fin = (otra: boolean) => { $('carga-falla').hidden = true; $('carga-texto').textContent = 'Bajando voces y fotos'; r(otra); };
    $('carga-otra').onclick = () => fin(true); $('carga-asi').onclick = () => fin(false);
  });
}

/**
 * Dibuja una vez cada mundo con todo a la vista, también lo que aparece más tarde. Así las texturas,
 * las formas y los programas ya están en la tarjeta gráfica cuando la escena entra.
 */
export async function calentar(render: THREE.WebGLRenderer, comp: EffectComposer, escena: THREE.Scene, camara: THREE.PerspectiveCamera, mundos: { raiz: THREE.Object3D; x: number }[], siempre: THREE.Object3D[]) {
  await avance(0.74, 'Preparando las escenas'); await Promise.allSettled(armando);
  const antes = new Map<THREE.Object3D, [boolean, boolean]>();
  const mostrar = (r: THREE.Object3D) => r.traverse((o) => { if (!antes.has(o)) antes.set(o, [o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
  try {
    for (const s of siempre) mostrar(s);
    for (const m of mundos) { mostrar(m.raiz); m.raiz.visible = false; }
    // Los programas se compilan en paralelo donde se puede; con un tope, porque dibujar los termina igual
    render.setRenderTarget(comp.readBuffer);
    const lista = render.compileAsync(escena, camara); render.setRenderTarget(null);
    await Promise.race([lista.catch(() => {}), new Promise((r) => setTimeout(r, 15000))]);
    for (const [i, m] of mundos.entries()) {
      await avance(0.78 + 0.2 * (i / mundos.length));
      m.raiz.visible = true; camara.position.set(m.x, 4, 18); camara.lookAt(m.x, 2, 0); camara.updateMatrixWorld();
      comp.render(); m.raiz.visible = false;
      // Leer un punto obliga a terminar de verdad antes de seguir
      const gl = render.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }
  } catch (e) { console.warn('No se pudo preparar todo', e); }
  for (const [o, [v, f]] of antes) { o.visible = v; o.frustumCulled = f; }
}

export async function abrirTelon() {
  await avance(1, 'Todo listo'); const c = $('carga');
  c.classList.add('fuera'); setTimeout(() => c.remove(), 900);
}
