/**
 * TODO LO QUE CUENTA LA HISTORIA VIVE AQUÍ. Este es el ejemplo, con contenido inventado.
 * Para tu versión: `npm run privado` lo copia a privado/, que git ignora. Edita allá.
 */
import type { Encuesta, Foto, Hito, Mensaje, Textos, Voz } from '../src/contenido/tipos';

/** Texto de relleno hasta tener los secretos reales. */
const PENDIENTE = ['Aquí va un secreto', 'Aquí va otro secreto', 'Y aquí uno más'];

export const TITULO = 'Nuestra historia';

/** Aspecto de los dos personajes. Se ajusta cuando lleguen las fotos. */
export const PAREJA = {
  el: { piel: '#e2a77f', pelo: '#3a2620', ropa: '#3f7f8c', pantalon: '#33415f', zapatos: '#f3ead9', peinado: 'corto' },
  ella: { piel: '#edb891', pelo: '#54301f', ropa: '#f0705c', pantalon: '#f7dfb4', zapatos: '#8c3f4d', peinado: 'largo' },
} as const;

/**
 * Para poner fotos reales: guárdalas en la carpeta public/fotos/ que está junto a este archivo y cambia `src`. Puede haber entre 1 y 12.
 * `revelar: 'todos'` cubre la foto de niebla y cada invitado limpia un cuadrito; con 'nada' sale a la vista.
 * `secretos` llegan a los teléfonos cuando la foto queda limpia; se reparten para que se los cuenten.
 */
export const FOTOS: Foto[] = [
  { src: '', pie: 'La primera foto', voz: 'Y como toda buena historia, esta también tiene pruebas. Pero esta foto se me llenó de niebla. A cada quien le toca un cuadrito: límpienlo con el dedo, a ver qué aparece.', revelar: 'todos', secretos: PENDIENTE },
  { src: '', pie: 'Un día cualquiera', voz: 'Hay días que parecen cualquiera, hasta que uno los mira de vuelta.', revelar: 'nada', secretos: PENDIENTE },
  { src: '', pie: 'La favorita', voz: 'Esta también está empañada, y es de las buenas. ¡A limpiar todos!', revelar: 'todos', secretos: PENDIENTE },
  { src: '', pie: 'Y la de hoy', voz: 'Y mira por dónde van ya.', revelar: 'nada', secretos: PENDIENTE },
];

/**
 * Los primeros mensajes: salen de la azotea de cada uno, en este orden. Cortos, de máximo 40 letras.
 * Puede haber entre 2 y 10.
 */
export const MENSAJES: Mensaje[] = [
  { de: 'el', texto: 'Aquí va el primer mensaje' },
  { de: 'ella', texto: 'Aquí va la respuesta' },
  { de: 'el', texto: 'Aquí va otro mensaje' },
  { de: 'ella', texto: 'Y aquí el que lo cambió todo' },
];

/** Paradas del viaje en globo. Puede haber entre 1 y 7; cada una agrega unos 20 segundos. */
export const HITOS: Hito[] = [
  { icono: 'estrella', fecha: 'Fecha', titulo: 'Primer momento', voz: 'Y entonces empezó el viaje. Mantengan el dedo en la llama de su teléfono, que este globo no sube solo.' },
  { icono: 'playa', fecha: 'Fecha', titulo: 'Segundo momento', voz: 'Aquí va la segunda parada: algo que vivieron juntos y que no se les olvida.' },
  { icono: 'corazon', fecha: 'Fecha', titulo: 'Tercer momento', voz: 'Y aquí la tercera, la que lo hizo oficial. ¡Más fuego, que se nos cae el globo!' },
];

const TRES = { opciones: ['Él', 'Ella', 'Los dos a la vez'], figuras: ['el', 'ella', 'ambos'] as Encuesta['figuras'] };
/** Preguntas de la votación, en orden. Se pueden agregar o quitar; cada una dura unos 25 segundos. */
export const ENCUESTAS: Encuesta[] = [
  { id: 'primer-paso', pregunta: '¿Quién dio el primer paso?', ...TRES, correcta: null, voz: 'Ahora les toca a ustedes. A ver, ¿quién creen que dio el primer paso? Voten en su teléfono.', cierre: '¡Se cerró la votación! Esto fue lo que dijo la sala. La verdad, que la cuenten ellos.' },
  { id: 'mas-dramatico', pregunta: '¿Quién es más dramático?', opciones: ['Él', 'Ella', 'Los dos'], figuras: TRES.figuras, correcta: null, voz: 'Otra, y esta es delicada: ¿quién de los dos es más dramático?', cierre: 'Yo no dije nada. Lo dijeron ustedes.' },
  { id: 'dice-perdon', pregunta: '¿Quién pide perdón primero?', opciones: ['Él', 'Ella', 'Los dos'], figuras: TRES.figuras, correcta: null, voz: 'La última: cuando pelean, ¿quién pide perdón primero?', cierre: 'Anotado queda. Para la próxima pelea, ya saben a quién le toca.' },
];

/** Lo que dice el narrador en cada momento. Las fotos, las paradas y las preguntas llevan su frase arriba. */
export const GUION: Voz = {
  'portada-2': '¡Ay! ¿Ya llegó todo el mundo? Perdón, me quedé dormida. Yo soy la Luna, y esta noche me toca contarles una historia.',
  'portada-3': 'Es una historia de amor. De las de verdad: con nervios, con risas, y con dos personas que todavía no sabían lo que les venía.',
  'mundos-1': 'Había una vez un muchacho que vivía muy tranquilo en su propio mundo.',
  'mundos-2': 'Y no tan lejos, una muchacha que vivía muy feliz en el suyo.',
  'mundos-3': 'Dos mundos distintos, debajo del mismo cielo. Yo los veía a los dos desde arriba, y pensaba: aquí lo que falta es un puente.',
  'qr-1': 'Pero ese puente no lo puedo hacer yo sola. Saquen el teléfono, escaneen este código, y pongan su nombre. Cada quien va a ser una luciérnaga.',
  'puente-1': '¿Listos? Toquen la pantalla del teléfono lo más rápido que puedan. ¡Cada toque ayuda a poner una tabla!',
  'puente-2': 'Y así, tabla por tabla, cada uno se animó a dar el primer paso. ¡Ayúdenlos a caminar!',
  'puente-3': 'Y se encontraron. ¡Mándenles corazones, que se lo ganaron!',
  'mensajes-1': 'Después vinieron las noches largas. Cada quien en su casa, y los mensajes cruzando el cielo de un lado a otro.',
  'mensajes-2': 'Ahora ustedes: lancen avioncitos de papel desde su teléfono. ¡Cada uno enciende una luz entre los dos!',
  'mensajes-3': 'Y de tanto ir y venir, una noche los mensajes ya no alcanzaban.',
  'final-1': 'Antes de irnos, escríbanles un deseo. Cada uno va a subir al cielo en su propia linterna.',
  'final-2': 'Mírenlos ahí. Con todo lo vivido, y con todo lo que falta por vivir.',
  'final-3': 'Me queda una sola cosa que pedirles. Enciendan su luz en el teléfono, y levántenlo bien alto, con la pantalla hacia ellos dos. Cada luz que se encienda sube a su cielo.',
  'final-4': 'Esta historia no se acaba aquí. Apenas empieza. Buenas noches.',
};

/** Cartel de cada acto y rótulos cortos que salen en los teléfonos. */
export const TEXTOS: Textos = {
  actos: {
    mundos: ['Primer acto', 'Dos mundos'], puente: ['Segundo acto', 'El puente'], mensajes: ['Tercer acto', 'Los mensajes'],
    recuerdos: ['Cuarto acto', 'Los recuerdos'], viaje: ['Quinto acto', 'El viaje'], encuesta: ['Sexto acto', 'Ustedes opinan'],
    final: ['Último acto', 'Lo que viene'],
  },
  corazones: '¡Mándales corazones!',
  aviones: 'Mira los aviones',
  linternas: 'Mira tu linterna subir',
};
