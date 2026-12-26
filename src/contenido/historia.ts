import type { Reaccion, Vista } from '../compartido/protocolo';
import { DESTACADAS, ENCUESTAS, FOTOS, FOTOS_ESCENA, GUION, HITOS, ORDEN, SUENA, TEXTOS } from '@contenido';
import type { Encuesta, Escena, Momento, Parada, Veredicto } from './tipos';

export { DESTACADAS, DISFRACES, ENCUESTAS, FOTOS, GATOS, HITOS, MENSAJES, PADRINOS, PAREJA, TEXTOS, TITULO, vestidos } from '@contenido';
export type { Encuesta, Escena, Icono, IdEscena, Momento, Veredicto } from './tipos';

/**
 * Las escenas que existen. Cuáles salen y en qué orden lo dice `ORDEN`, en ejemplo/contenido.ts
 * o en privado/contenido.ts si existe; de ahí salen también los textos, las fotos y las preguntas.
 * - `voz` es lo que dice el narrador. Al cambiarlo, corre `npm run voces` para regenerar el audio.
 * - `vista` es lo que aparece en los teléfonos durante ese momento.
 * - `plano` es la animación que se ve. Si no se pone, es la posición del momento en su escena.
 * - `juego` son los segundos que se calculan para jugar después de la voz. Solo lo usa `npm run tiempos`.
 */
const acto = (id: keyof typeof TEXTOS.actos) => { const [a, titulo] = TEXTOS.actos[id] ?? []; return { acto: a, titulo }; };
/** Momento con la frase de su mismo id. */
const m = (id: string, vista: Vista, o: Partial<Momento> = {}): Momento => ({ id, voz: GUION[id], vista, ...o });
const mira = (titulo: string, ambiente: 'tarde' | 'ocaso' | 'noche' = 'noche', ...cosas: Reaccion[]): Vista => ({ tipo: 'mira', titulo, ambiente, ...(cosas.length ? { cosas } : {}) });
const dibuja = (titulo: string, ambiente: 'tarde' | 'ocaso' | 'noche' = 'noche'): Vista => ({ tipo: 'dibujo', titulo, ambiente });
const TABLA: Vista = { tipo: 'tabla' };
const fallo = (): Partial<Momento> => (GUION['juego-fallo'] ? { fallo: { id: 'juego-fallo', voz: GUION['juego-fallo'] } } : {});
const SALA: Vista = { tipo: 'sala' };

const vistaEncuesta = (e: Encuesta, cerrada: boolean, espera = false): Vista => ({
  tipo: 'encuesta', id: e.id, pregunta: e.pregunta, opciones: e.opciones,
  cerrada, correcta: cerrada && !espera ? e.correcta : undefined, espera: espera || undefined,
});

/** Tomas de la pregunta k: 4k la escenografía, 4k+1 votar, 4k+2 la reacción y 4k+3 la verdad. */
function votar(id: string): Escena {
  const k = ENCUESTAS.findIndex((e) => e.id === id), e = ENCUESTAS[k];
  if (!e) throw new Error(`ORDEN pide la pregunta «${id}», que no está en ENCUESTAS`);
  const frase = (r: Veredicto) => (e.reacciones ? { id: `${id}-${r}`, voz: e.reacciones[r] } : { id: `extra-${r}`, voz: GUION[`extra-${r}`] });
  const con = e.correcta !== null && (e.reacciones || GUION['extra-acierto']);
  return {
    id: 'encuesta', ...(TEXTOS.actos[`voto:${id}`] ? acto(`voto:${id}`) : k === 0 ? acto('encuesta') : {}),
    momentos: [
      ...(e.previa ? [{ id: `${id}-previa`, voz: e.previa, vista: e.tema === 'helado' ? mira('¡Reparte helados!', 'tarde', 'helado') : e.tema === 'gala' ? mira('¡Noche de gala!', 'noche', 'estrella', 'aplauso', 'corazon') : mira('¿Quién habrá sido?', 'noche', 'risa', 'estrella'), plano: k * 4, juego: 1 }] : []),
      { id: `${id}-pregunta`, voz: e.voz, vista: vistaEncuesta(e, false), plano: k * 4 + 1, juego: 11 },
      ...(con ? [{ id: `${id}-reaccion`, vista: vistaEncuesta(e, true, true), plano: k * 4 + 2, juego: 1, espera: 1.2, reaccion: { acierto: frase('acierto'), fallo: frase('fallo'), empate: frase('empate') } }] : []),
      { id: `${id}-verdad`, voz: e.cierre, vista: vistaEncuesta(e, true), plano: k * 4 + 3, juego: 4 },
    ],
  };
}

const ESCENAS: Record<Exclude<Parada, `voto:${string}`>, () => Escena> = {
  aviso: () => ({ id: 'aviso', momentos: [{ id: 'aviso-0', vista: SALA }, ...TEXTOS.avisos.map((_, i) => m(`adv-${i + 1}`, SALA, { plano: i + 1 }))] }),
  portada: () => ({ id: 'portada', momentos: [{ id: 'portada-1', vista: SALA }, m('portada-2', SALA), m('portada-3', SALA)] }),
  mundos: () => ({ id: 'mundos', ...acto('mundos'), momentos: [m('mundos-1', SALA), m('mundos-2', SALA), m('mundos-3', SALA)] }),
  qr: () => ({ id: 'qr', momentos: [m('qr-1', SALA)] }),
  puente: () => ({
    id: 'puente', ...acto('puente'),
    momentos: [m('puente-1', { tipo: 'puente' }), m('puente-2', { tipo: 'pasos' }), m('puente-3', mira(TEXTOS.corazones, 'tarde'))],
  }),
  cancha: () => ({
    id: 'cancha', ...acto('cancha'),
    momentos: [
      m('padel-1', mira('¡Calienta para el partido!', 'tarde', 'pelota', 'aplauso'), { juego: 1 }),
      m('padel-2', { tipo: 'toques', motivo: 'pelota', titulo: '¡Devuelve la pelota!', logro: '¡Qué equipo! Mira la pantalla' }, { juego: 20 }),
      m('padel-3', mira('Cámara lenta…', 'tarde', 'corazon', 'estrella'), { juego: 1 }), m('padel-4', mira('¡Ánimo, equipo!', 'tarde', 'aplauso', 'risa'), { juego: 3, espera: 1.4 }),
      m('fin-1', mira('Fin', 'noche', 'roto'), { juego: 4 }), m('fin-2', mira('¡Reclámale a la Luna!', 'noche', 'tomate', 'risa'), { juego: 1, espera: 2 }),
    ],
  }),
  revancha: () => ({ id: 'cancha', ...acto('revancha'), momentos: [m('revancha-2', mira('¡Tribuna, a animar!', 'tarde', 'pelota', 'aplauso'), { plano: 6, juego: 4 })] }),
  // El Heraldo Real interrumpe el cuento con una prueba. Si la sala no llega a la meta, «se acaba el cuento» y se repite, más fácil.
  // Es otra voz; mientras no tenga audio, habla con un globo de texto
  'juego:puente': () => ({ id: 'puente', ...acto('juego:puente'), momentos: [m('juego-puente', { tipo: 'puente', juego: 20 }, { plano: 0, juego: 21 }), m('juego-puente-fin', TABLA, { plano: 1, juego: 4, ...fallo() })] }),
  'juego:estrellas': () => ({ id: 'juego', ...acto('juego:estrellas'), momentos: [m('juego-estrellas', { tipo: 'estrellas', juego: 22 }, { plano: 0, juego: 23 }), m('juego-estrellas-fin', TABLA, { plano: 1, juego: 4, ...fallo() })] }),
  'juego:retrato': () => ({ id: 'juego', ...acto('juego:retrato'), momentos: [m('juego-retrato', { tipo: 'retrato', juego: 40 }, { plano: 6, juego: 41 }), m('juego-retrato-voto', { tipo: 'galeria', juego: 20 }, { plano: 7, juego: 21 }), m('juego-retrato-fin', TABLA, { plano: 1, juego: 4 })] }),
  'juego:reflejos': () => ({ id: 'juego', ...acto('juego:reflejos'), momentos: [m('juego-reflejos', { tipo: 'reflejos', juego: 24 }, { plano: 2, juego: 25 }), m('juego-reflejos-fin', TABLA, { plano: 3, juego: 4, ...fallo() })] }),
  'juego:podio': () => ({ id: 'juego', ...acto('juego:podio'), momentos: [m('juego-podio', { tipo: 'tabla', final: true }, { plano: 4, juego: 5 }), m('juego-podio-fin', { tipo: 'tabla', final: true }, { plano: 5, juego: 5 })] }),
  mensajes: () => ({
    id: 'mensajes', ...acto('mensajes'),
    momentos: [m('mensajes-1', { tipo: 'aviones' }, { juego: 6, plano: 0 }), m('mensajes-2', { tipo: 'aviones' }, { juego: 25, plano: 1 }), m('mensajes-3', mira(TEXTOS.aviones, 'noche', 'corazon', 'risa'), { juego: 6, plano: 2 })].filter((x) => x.voz),
  }),
  pool: () => ({ id: 'pool', ...acto('pool'), momentos: [m('pool-1', mira('¡Rompe el triángulo!', 'noche', 'bola', 'risa'), { juego: 4 })] }),
  familia: () => ({
    id: 'familia', ...acto('familia'),
    momentos: !GUION['familia-2'] ? [m('familia-1', mira(TEXTOS.corazones, 'tarde', 'corazon'), { plano: 2, juego: 8 })] : [m('familia-1', mira('Respira hondo…'), { juego: 1 }), m('familia-2', mira('¡Mándale apoyo moral!'), { juego: 14 }), m('familia-3', mira('¡Sobrevivió!', 'tarde'), { juego: 4 })],
  }),
  gimnasio: () => ({
    id: 'gimnasio', ...acto('gimnasio'),
    momentos: [m('gym-1', mira('Calienta', 'noche', 'pesa', 'risa'), { juego: 1 }), m('gym-2', { tipo: 'toques', motivo: 'pesa', titulo: '¡Sube la pesa!', logro: '¡Serie completa!' }, { juego: 18 }), m('gym-3', mira('¡Una más!', 'noche', 'pesa', 'aplauso', 'corazon'), { juego: 4 })],
  }),
  recuerdos: () => ({
    id: 'recuerdos', ...acto('recuerdos'),
    momentos: FOTOS.map((f, i) => ({ id: `recuerdos-${i + 1}`, voz: f.voz, vista: f.revelar === 'todos' ? { tipo: 'recuerdo', src: f.src, pie: f.pie, numero: i + 1, secretos: f.secretos } : mira(f.pie, 'ocaso', 'estrella', 'corazon', 'risa') })),
  }),
  viaje: () => ({
    id: 'viaje', ...acto('viaje'),
    momentos: HITOS.map((h, i) => ({ id: `viaje-${i + 1}`, voz: h.voz, vista: h.vista ?? { tipo: 'globo', numero: i + 1, titulo: h.titulo }, juego: 14 })),
  }),
  gracias: () => ({
    id: 'gracias', ...acto('gracias'),
    momentos: [
      m('gracias-1', mira('Mención especial', 'noche', 'estrella'), { juego: 1 }), m('gracias-2', mira('Mención especial', 'noche', 'estrella', 'gato'), { juego: 1 }), m('gracias-3', mira('¡Un aplauso!', 'noche', 'aplauso', 'gato'), { juego: 4 }), m('gracias-4', dibuja('Dibújales un regalo'), { juego: 18 }),
      m('gracias-5', { tipo: 'toques', motivo: 'anillos', titulo: 'Cada toque es un buen deseo', logro: '¡Deseos completos! Mira la pantalla' }, { juego: 20 }), m('gracias-6', mira('Mándales cariño', 'noche', 'corazon', 'gato'), { juego: 4 }),
    ],
  }),
  final: () => ({
    id: 'final', ...acto('final'),
    momentos: [
      m('final-1', { tipo: 'deseo' }), m('final-2', mira(TEXTOS.linternas, 'noche', 'estrella', 'corazon')), m('final-3', { tipo: 'luces' }), m('final-4', { tipo: 'fin' }),
      // Con estas dos frases, además hay créditos y una escena después
      ...(GUION['final-5'] ? [m('final-5', { tipo: 'fin' }, { plano: 4, juego: 24 })] : []),
      ...(GUION.poscreditos ? [m('poscreditos', { tipo: 'fin' }, { plano: 5, juego: 4, espera: 1 })] : []),
    ],
  }),
};

export const HISTORIA: Escena[] = ORDEN.map((p) => (p.startsWith('voto:') ? votar(p.slice(5)) : ESCENAS[p as keyof typeof ESCENAS]()))
  .map((e) => ({ ...e, momentos: e.momentos.map((x) => ({ ...x, fotos: FOTOS_ESCENA[x.id] })) }));

/** Todo lo que hay que grabar, sin repetir: cada frase y cada reacción posible. */
export const LINEAS: [id: string, voz: string][] = [...new Map(HISTORIA.flatMap((e) => e.momentos).flatMap((x): [string, string][] => [
  ...(x.voz ? [[x.id, x.voz] as [string, string]] : []), ...[...Object.values(x.reaccion ?? {}), ...(x.fallo ? [x.fallo] : [])].map((r): [string, string] => [r.id, r.voz]),
])).entries()];

/** El texto como hay que leerlo en voz alta: cambia los nombres que se pronuncian distinto. */
export const suena = (t: string) => Object.entries(SUENA).reduce((x, [a, b]) => x.replaceAll(a, b), t);

export function veredicto(e: Encuesta, conteo: number[] = []): Veredicto | null {
  const max = Math.max(0, ...conteo); if (!max || e.correcta === null) return null;
  const arriba = conteo.filter((n) => n === max).length;
  return arriba > 1 ? 'empate' : conteo[e.correcta] === max ? 'acierto' : 'fallo';
}
