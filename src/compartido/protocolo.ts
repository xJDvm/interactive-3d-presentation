/** Mensajes entre la computadora (anfitrión), el servidor y los teléfonos (invitados). */

export type Vista =
  | { tipo: 'sala' }
  /** La luciérnaga vuela con el dedo y lanza `cosas` (si no se dicen, corazones, estrellas y risas). */
  | { tipo: 'mira'; titulo: string; ambiente: Ambiente; cosas?: Reaccion[] }
  /** Un dibujo con el dedo que sale volando hacia la pantalla grande. */
  | { tipo: 'dibujo'; titulo: string; ambiente: Ambiente }
  /** Con `juego` es una competencia: cada quien suma sus propias tablas. */
  | { tipo: 'puente'; juego?: number }
  /** Minijuegos: atrapar estrellas durante `juego` segundos y tocar cuando el teléfono se ilumine. */
  | { tipo: 'estrellas'; juego: number }
  | { tipo: 'reflejos'; juego: number }
  /** Cada quien dibuja al Heraldo; luego se vota el mejor retrato entre los `autores`. */
  | { tipo: 'retrato'; juego: number }
  | { tipo: 'galeria'; juego: number; autores?: { id: string; nombre: string; color: number }[] }
  /** Los puntos de cada quien. Con `final`, espera a que se anuncie quién ganó. */
  | { tipo: 'tabla'; final?: boolean }
  | { tipo: 'pasos' }
  /** La foto se limpia entre todos, un cuadrito cada quien. Al terminar, cada teléfono recibe uno de los `secretos`. */
  | { tipo: 'recuerdo'; src: string; pie: string; numero: number; secretos: string[] }
  /** Se lanzan avioncitos de papel; `puente` lleva cuántas luces van encendidas. */
  | { tipo: 'aviones' }
  /** Mantener el dedo en la llama para que el globo suba hasta la estrella; `puente` lleva la altura. */
  | { tipo: 'globo'; numero: number; titulo: string }
  /** Muchos toques entre todos; `puente` lleva el avance. */
  | { tipo: 'toques'; motivo: 'pelota' | 'pesa' | 'anillos'; titulo: string; logro: string }
  | { tipo: 'encuesta'; id: string; pregunta: string; opciones: string[]; cerrada?: boolean; correcta?: number | null; espera?: boolean }
  | { tipo: 'deseo' }
  /** Cada quien enciende su luz y levanta el teléfono. */
  | { tipo: 'luces' }
  | { tipo: 'fin' };

export type Ambiente = 'tarde' | 'ocaso' | 'noche';
export const REACCIONES = ['corazon', 'estrella', 'risa', 'aplauso', 'pelota', 'balon', 'bola', 'pesa', 'nota', 'gato', 'tomate', 'helado', 'roto'] as const;
export type Reaccion = (typeof REACCIONES)[number];

export interface Marcador {
  /** `ronda` es lo que lleva en el juego de ahora; `puntos`, la suma de todos. */
  filas: { id: string; ronda: number; puntos: number }[];
  /** 'perdido': la sala no llegó a la meta y toca repetir. */
  fase: 'jugando' | 'cerrado' | 'perdido' | 'podio';
}
/**
 * Un trazo: primero su lápiz (tinta × 3 + grosor) y luego x, y, x, y… de 0 a HOJA.
 * La tinta es un color de PINTURAS o BORRADOR. Se pinta igual en el teléfono y en la pantalla: src/compartido/trazos.ts.
 */
export type Trazo = number[];
export const HOJA = 199;
/** Topes de un dibujo entero: cuántos números suman sus trazos y cuántos trazos lleva. */
export const MAX_DIBUJO = 2400, MAX_TRAZOS = 150;

export interface Persona { id: string; nombre: string; color: number; listo: boolean; conectada: boolean }
export interface Deseo { id: string; nombre: string; texto: string }

/** Viaja con cada vista: fotos que el teléfono debe tener guardadas antes de que toquen. */
export interface Precarga { precarga?: string[] }

export type DeAnfitrion =
  | { t: 'hola'; rol: 'anfitrion'; llave: string }
  | { t: 'vista'; vista: Vista & Precarga }
  /** `fuerza`: 0 si casi nadie ayuda y todo se congela, 1 si va bien. */
  | { t: 'puente'; progreso: number; fuerza?: number }
  | { t: 'marcador'; marcador: Marcador }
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
  /** La opción es el lado donde está su luciérnaga; -1 si volvió al medio. */
  | { t: 'voto'; encuesta: string; opcion: number }
  | { t: 'dibujo'; trazos: Trazo[] }
  /** Voto por el retrato donde está su luciérnaga; vacío si lo dejó. Por el propio, solo si no hay nadie más en la sala. */
  | { t: 'elige'; quien: string }
  /** Lo que lleva en el minijuego de ahora. */
  | { t: 'puntos'; n: number }
  | { t: 'deseo'; texto: string };

export type DeServidor =
  | { t: 'gente'; gente: Persona[] }
  | { t: 'vista'; vista: Vista & Precarga }
  | { t: 'reaccion'; id: string; r: Reaccion }
  | { t: 'toque'; id: string; n: number }
  | { t: 'mover'; id: string; x: number; y: number }
  | { t: 'calma'; si: boolean }
  | { t: 'mural'; mural: Mural }
  | { t: 'borrar'; id: string; pts: number[] }
  | { t: 'cuadrito'; id: string; i: number }
  | { t: 'luz'; id: string }
  | { t: 'puente'; progreso: number; fuerza?: number }
  | { t: 'marcador'; marcador: Marcador }
  | { t: 'dibujo'; id: string; trazos: Trazo[] }
  | { t: 'puntos'; id: string; n: number }
  | { t: 'elige'; id: string; quien: string }
  /** `quienes` (persona → opción) va solo a la computadora, para los puntos. */
  | { t: 'votos'; encuesta: string; conteo: number[]; tuyo?: number; quienes?: Record<string, number> }
  | { t: 'deseos'; deseos: Deseo[] }
  | { t: 'mi-deseo'; texto: string }
  | { t: 'reiniciada' }
  | { t: 'rechazado'; motivo: string };

export const COLORES = ['#ff8a5c', '#ffd166', '#7bd389', '#5cc8d7', '#8fa8ff', '#e58fd0', '#ff6b7d', '#c8e06b'];
/** Cómo se cuelgan `n` retratos: columnas y filas. Es igual en el teléfono, para que cada uno quede en el mismo sitio que en la pantalla. */
export const colgados = (n: number) => (n > 4 ? { col: Math.ceil(n / 2), filas: 2 } : { col: Math.max(1, n), filas: 1 });
/** Los colores para dibujar: los de las luciérnagas y cuatro más. */
export const PINTURAS = [...COLORES, '#fff6e4', '#b18bff', '#a5693f', '#0b0f26'], BORRADOR = PINTURAS.length;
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
