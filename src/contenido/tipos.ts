/** Formas del contenido. Los archivos ejemplo/contenido.ts y privado/contenido.ts las cumplen. */
import type { Vista } from '../compartido/protocolo';

export type IdEscena = 'aviso' | 'portada' | 'mundos' | 'qr' | 'puente' | 'cancha' | 'mensajes' | 'pool' | 'familia' | 'gimnasio' | 'recuerdos' | 'viaje' | 'encuesta' | 'gracias' | 'juego' | 'final';
export type Juego = 'puente' | 'estrellas' | 'retrato' | 'reflejos' | 'podio';
/** Lo que se puede poner en `ORDEN`: una escena, o `voto:` y el id de una pregunta. */
export type Parada = Exclude<IdEscena, 'encuesta' | 'juego'> | 'revancha' | `voto:${string}` | `juego:${Juego}`;
/** Cómo salió una votación. */
export type Veredicto = 'acierto' | 'fallo' | 'empate';
export interface Momento {
  id: string; voz?: string; vista: Vista; plano?: number; juego?: number;
  /** El narrador dice una u otra frase según lo que votó la sala. Sin votos, este momento se salta. */
  reaccion?: Record<Veredicto, { id: string; voz: string }>;
  /** Si la sala no supera la prueba, se dice esto y al avanzar se repite. */
  fallo?: { id: string; voz: string };
  /** Segundos de silencio de más antes de que hable. */
  espera?: number; fotos?: string[];
}
export interface Escena { id: IdEscena; acto?: string; titulo?: string; momentos: Momento[] }

/** Cómo se ve un muñeco. Los colores son hexadecimales; lo opcional se deja fuera si no lo lleva. */
export interface Aspecto {
  piel: string; pelo: string; ropa: string; pantalon: string; zapatos: string;
  peinado: 'corto' | 'flequillo' | 'copete' | 'largo' | 'liso' | 'ondas' | 'despeinado' | 'cortina' | 'ondulado' | 'lacio' | 'capas' | 'olas' | 'coleta';
  /** Rasgos femeninos. Los peinados nuevos no lo suponen: hay que ponerlo. */
  ella?: boolean;
  cara?: 'dulce' | 'viva' | 'sencilla';
  /** Sin esto, los peinados largos llevan vestido y los cortos pantalón. */
  vestido?: boolean;
  estampado?: 'liso' | 'camisa' | 'polo' | 'franja' | 'nordico' | 'futbol' | 'encaje' | 'deportivo' | 'corse';
  /** Color de los detalles de la tela y del lazo de la coleta. */
  acento?: string;
  /** Con estampado: de esta altura (0..1) hacia abajo se ve el color del pantalón o la falda. */
  cintura?: number; ombligo?: boolean;
  mangas?: 'corta' | 'larga' | 'sin'; pantalonCorto?: boolean;
  cinta?: string; visera?: string; munequera?: string;
  aritos?: string; cadena?: string; lentes?: string; labios?: string;
  /** Color hacia el que se aclaran las solapas de una camisa abierta. */
  solapas?: string;
  /** Disfraz: color de cada accesorio. */
  corbatin?: string; sombrero?: string; vincha?: string; boina?: string; tirantes?: string; guantes?: string; perlas?: string; boa?: string;
  /** Sonrisa abierta. */
  risa?: boolean;
}

export type Icono = 'corazon' | 'estrella' | 'casa' | 'arbol' | 'avion' | 'musica' | 'torta' | 'playa' | 'regalo';
export interface Foto { src: string; pie: string; voz: string; revelar: 'todos' | 'nada'; secretos: string[]; pantallas?: string[] }
export interface Mensaje { de: 'el' | 'ella'; texto: string }
export interface Hito { icono: Icono; fecha: string; titulo: string; voz: string; /** Lo que se hace en el teléfono; si falta, avivar la llama del globo. */ vista?: Vista }
export interface Encuesta {
  id: string; pregunta: string; opciones: string[]; figuras: ('el' | 'ella' | 'ambos')[];
  /** 0, 1 o 2 cuando se sabe la respuesta. Con null solo se muestra lo que opinó la sala. */
  correcta: number | null;
  /** Lo que dice el narrador al abrir y al cerrar la votación. */
  voz: string; cierre: string;
  /** Lo que reacciona según el resultado, antes de `cierre`. Sin esto usa las frases generales `GUION['extra-…']`. */
  reacciones?: Record<Veredicto, string>;
  /** Frase para antes de la pregunta, con la escenografía de `tema` a la vista. */
  previa?: string;
  tema?: 'helado' | 'mensaje' | 'gala';
  /** Con `gala` y `previa`: las dos líneas del letrero, por ejemplo ['Fiesta de', 'Disfraces']. */
  letrero?: [string, string];
}
/** Frase del narrador por id de momento, por ejemplo 'portada-2'. */
export type Voz = Record<string, string>;
export interface Textos {
  actos: Partial<Record<IdEscena | 'revancha' | `voto:${string}` | `juego:${Juego}`, [acto: string, titulo: string]>>; corazones: string; aviones: string; linternas: string;
  /** Advertencia del comienzo: un titular y su sello por frase, y la letra pequeña que pasa debajo. */
  avisos: { titulo: string; sello: string }[]; terminos: string[];
  /** Los dos equipos del marcador de la cancha. */
  marcador: [string, string];
  /** Lo que se escribe y se borra en el teléfono gigante antes de enviar. */
  tecleo: string[];
  /** Cuatro recuerdos en la pizarra de la mención especial y la foto del centro. */
  pistas: string[]; fotoGracias: string;
  /** Créditos: rol y nombre. Los invitados se agregan solos. */
  creditos: [string, string][];
}
