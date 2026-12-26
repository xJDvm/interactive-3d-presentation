import type { Vista } from '../compartido/protocolo';
import { ENCUESTAS, FOTOS, GUION, HITOS, TEXTOS } from '@contenido';
import type { Encuesta, IdEscena, Momento, Escena } from './tipos';

export { ENCUESTAS, FOTOS, HITOS, MENSAJES, PAREJA, TITULO } from '@contenido';
export type { Encuesta, Escena, Icono, IdEscena, Momento } from './tipos';

/**
 * El orden de la historia. Aquí solo está la estructura: los textos, fotos y preguntas
 * salen de ejemplo/contenido.ts, o de privado/contenido.ts si existe.
 * - `voz` es lo que dice el narrador. Al cambiarlo, corre `npm run voces` para regenerar el audio.
 * - `vista` es lo que aparece en los teléfonos durante ese momento.
 * - `plano` es la animación que se ve. Si no se pone, es la posición del momento en su escena.
 * - `juego` son los segundos que se calculan para jugar después de la voz. Solo lo usa `npm run tiempos`.
 */
const acto = (id: IdEscena) => { const [a, titulo] = TEXTOS.actos[id] ?? []; return { acto: a, titulo }; };

const vistaEncuesta = (e: Encuesta, cerrada: boolean): Vista => ({
  tipo: 'encuesta', id: e.id, pregunta: e.pregunta, opciones: e.opciones,
  cerrada, correcta: cerrada ? e.correcta : undefined,
});

export const HISTORIA: Escena[] = [
  {
    id: 'portada',
    momentos: [
      { id: 'portada-1', vista: { tipo: 'sala' } },
      { id: 'portada-2', voz: GUION['portada-2'], vista: { tipo: 'sala' } },
      { id: 'portada-3', voz: GUION['portada-3'], vista: { tipo: 'sala' } },
    ],
  },
  {
    id: 'mundos', ...acto('mundos'),
    momentos: [
      { id: 'mundos-1', voz: GUION['mundos-1'], vista: { tipo: 'sala' } },
      { id: 'mundos-2', voz: GUION['mundos-2'], vista: { tipo: 'sala' } },
      { id: 'mundos-3', voz: GUION['mundos-3'], vista: { tipo: 'sala' } },
    ],
  },
  {
    id: 'qr',
    momentos: [
      { id: 'qr-1', voz: GUION['qr-1'], vista: { tipo: 'sala' } },
    ],
  },
  {
    id: 'puente', ...acto('puente'),
    momentos: [
      { id: 'puente-1', voz: GUION['puente-1'], vista: { tipo: 'puente' } },
      { id: 'puente-2', voz: GUION['puente-2'], vista: { tipo: 'pasos' } },
      { id: 'puente-3', voz: GUION['puente-3'], vista: { tipo: 'mira', titulo: TEXTOS.corazones, ambiente: 'tarde' } },
    ],
  },
  {
    id: 'mensajes', ...acto('mensajes'),
    momentos: [
      { id: 'mensajes-1', voz: GUION['mensajes-1'], vista: { tipo: 'aviones' }, juego: 6 },
      { id: 'mensajes-2', voz: GUION['mensajes-2'], vista: { tipo: 'aviones' }, juego: 25 },
      { id: 'mensajes-3', voz: GUION['mensajes-3'], vista: { tipo: 'mira', titulo: TEXTOS.aviones, ambiente: 'noche' }, juego: 6 },
    ],
  },
  {
    id: 'recuerdos', ...acto('recuerdos'),
    momentos: FOTOS.map((f, i) => ({ id: `recuerdos-${i + 1}`, voz: f.voz, vista: f.revelar === 'todos' ? { tipo: 'recuerdo', src: f.src, pie: f.pie, numero: i + 1, secretos: f.secretos } : { tipo: 'mira', titulo: f.pie, ambiente: 'ocaso' } })),
  },
  {
    id: 'viaje', ...acto('viaje'),
    momentos: HITOS.map((h, i) => ({ id: `viaje-${i + 1}`, voz: h.voz, vista: { tipo: 'globo', numero: i + 1, titulo: h.titulo }, juego: 14 })),
  },
  {
    id: 'encuesta', ...acto('encuesta'),
    // Dos momentos por pregunta: votar y ver el resultado
    momentos: ENCUESTAS.flatMap((e, i) => [
      { id: `encuesta-${i * 2 + 1}`, voz: e.voz, vista: vistaEncuesta(e, false), juego: 11 },
      { id: `encuesta-${i * 2 + 2}`, voz: e.cierre, vista: vistaEncuesta(e, true), juego: 4 },
    ]),
  },
  {
    id: 'final', ...acto('final'),
    momentos: [
      { id: 'final-1', voz: GUION['final-1'], vista: { tipo: 'deseo' } },
      { id: 'final-2', voz: GUION['final-2'], vista: { tipo: 'mira', titulo: TEXTOS.linternas, ambiente: 'noche' } },
      { id: 'final-3', voz: GUION['final-3'], vista: { tipo: 'luces' } },
      { id: 'final-4', voz: GUION['final-4'], vista: { tipo: 'fin' } },
    ],
  },
];
