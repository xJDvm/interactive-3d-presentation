/** Formas del contenido. Los archivos ejemplo/contenido.ts y privado/contenido.ts las cumplen. */
import type { Vista } from '../compartido/protocolo';

export type IdEscena = 'portada' | 'mundos' | 'qr' | 'puente' | 'mensajes' | 'recuerdos' | 'viaje' | 'encuesta' | 'final';
export interface Momento { id: string; voz?: string; vista: Vista; plano?: number; juego?: number }
export interface Escena { id: IdEscena; acto?: string; titulo?: string; momentos: Momento[] }

export type Icono = 'corazon' | 'estrella' | 'casa' | 'arbol' | 'avion' | 'musica' | 'torta' | 'playa' | 'regalo';
export interface Foto { src: string; pie: string; voz: string; revelar: 'todos' | 'nada'; secretos: string[] }
export interface Mensaje { de: 'el' | 'ella'; texto: string }
export interface Hito { icono: Icono; fecha: string; titulo: string; voz: string }
export interface Encuesta {
  id: string; pregunta: string; opciones: string[]; figuras: ('el' | 'ella' | 'ambos')[];
  /** 0, 1 o 2 cuando se sabe la respuesta. Con null solo se muestra lo que opinó la sala. */
  correcta: number | null;
  /** Lo que dice el narrador al abrir y al cerrar la votación. */
  voz: string; cierre: string;
}
/** Frase del narrador por id de momento, por ejemplo 'portada-2'. */
export type Voz = Record<string, string>;
export interface Textos { actos: Partial<Record<IdEscena, [acto: string, titulo: string]>>; corazones: string; aviones: string; linternas: string }
