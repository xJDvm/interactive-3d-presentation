/** Mensajes entre la computadora (anfitrión), el servidor y los teléfonos (invitados). */

export type Vista =
  | { tipo: 'sala' }
  | { tipo: 'mira'; titulo: string; ambiente: 'tarde' | 'ocaso' | 'noche' }
  | { tipo: 'puente' }
  | { tipo: 'pasos' }
  /** La foto se limpia entre todos, un cuadrito cada quien. Al terminar, cada teléfono recibe uno de los `secretos`. */
  | { tipo: 'recuerdo'; src: string; pie: string; numero: number; secretos: string[] }
  /** Se lanzan avioncitos de papel; `puente` lleva cuántas luces van encendidas. */
  | { tipo: 'aviones' }
  /** Mantener el dedo en la llama para que suba el globo. */
  | { tipo: 'globo'; numero: number; titulo: string }
  | { tipo: 'encuesta'; id: string; pregunta: string; opciones: string[]; cerrada?: boolean; correcta?: number | null }
  | { tipo: 'deseo' }
  /** Cada quien enciende su luz y levanta el teléfono. */
  | { tipo: 'luces' }
  | { tipo: 'fin' };

export type Reaccion = 'corazon' | 'estrella' | 'risa';
export const REACCIONES: Reaccion[] = ['corazon', 'estrella', 'risa'];

export interface Persona { id: string; nombre: string; color: number; listo: boolean; conectada: boolean }
export interface Deseo { id: string; nombre: string; texto: string }

export type DeAnfitrion =
  | { t: 'hola'; rol: 'anfitrion'; llave: string }
  | { t: 'vista'; vista: Vista }
  | { t: 'puente'; progreso: number }
  /** Mientras la Luna habla, los teléfonos se quedan casi a oscuras. */
  | { t: 'calma'; si: boolean }
  | { t: 'mural'; mural: Mural }
  | { t: 'reiniciar' };

export type DeInvitado =
  | { t: 'hola'; rol: 'invitado'; id: string; nombre: string; color: number }
  | { t: 'listo'; listo: boolean }
  | { t: 'reaccion'; r: Reaccion }
  | { t: 'toque'; n: number }
  /** Posición de la luciérnaga, de -1 a 1. No se guarda, solo se reenvía. */
  | { t: 'mover'; x: number; y: number }
  /** Trazo sobre su cuadrito: x, y, x, y… de 0 a 99. */
  | { t: 'borrar'; pts: number[] }
  | { t: 'cuadrito'; i: number }
  | { t: 'luz' }
  | { t: 'voto'; encuesta: string; opcion: number }
  | { t: 'deseo'; texto: string };

export type DeServidor =
  | { t: 'gente'; gente: Persona[] }
  | { t: 'vista'; vista: Vista }
  | { t: 'reaccion'; id: string; r: Reaccion }
  | { t: 'toque'; id: string; n: number }
  | { t: 'mover'; id: string; x: number; y: number }
  | { t: 'calma'; si: boolean }
  | { t: 'mural'; mural: Mural }
  | { t: 'borrar'; id: string; pts: number[] }
  | { t: 'cuadrito'; id: string; i: number }
  | { t: 'luz'; id: string }
  | { t: 'puente'; progreso: number }
  | { t: 'votos'; encuesta: string; conteo: number[]; tuyo?: number }
  | { t: 'deseos'; deseos: Deseo[] }
  | { t: 'mi-deseo'; texto: string }
  | { t: 'reiniciada' }
  | { t: 'rechazado'; motivo: string };

export const COLORES = ['#ff8a5c', '#ffd166', '#7bd389', '#5cc8d7', '#8fa8ff', '#e58fd0', '#ff6b7d', '#c8e06b'];
export const MAX_NOMBRE = 16;
export const MAX_DESEO = 90;
export const RE_SALA = /^[A-HJ-NP-Z2-9]{5}$/;

export interface Mural {
  numero: number;
  /** Cuadritos por fila, de arriba abajo. Con 7 personas: [3, 4]. Así nunca sobra ninguno. */
  filas: number[];
  /** Qué cuadrito limpia cada invitado. Dos personas pueden compartir uno. */
  quien: Record<string, number>;
  hechos: number[];
}
