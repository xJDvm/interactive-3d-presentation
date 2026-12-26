/**
 * TODO LO QUE CUENTA LA HISTORIA VIVE AQUÍ. Este es el ejemplo, con contenido inventado.
 * Para tu versión: `npm run privado` lo copia a privado/, que git ignora. Edita allá.
 */
import type { Aspecto, Encuesta, Foto, Hito, Mensaje, Parada, Textos, Voz } from '../src/contenido/tipos';

/** Texto de relleno hasta tener los secretos reales. */
const PENDIENTE = ['Aquí va un secreto', 'Aquí va otro secreto', 'Y aquí uno más'];

export const TITULO = 'Nuestra historia';

/** Aspecto de los dos personajes. Lo que se puede cambiar está en `Aspecto` (src/contenido/tipos.ts). */
export const PAREJA: Record<'el' | 'ella', Aspecto> = {
  el: { piel: '#e2a77f', pelo: '#3a2620', ropa: '#3f7f8c', pantalon: '#33415f', zapatos: '#f3ead9', peinado: 'corto' },
  ella: { piel: '#edb891', pelo: '#54301f', ropa: '#f0705c', pantalon: '#f7dfb4', zapatos: '#8c3f4d', peinado: 'largo' },
};

/** Los dos vestidos para cada ocasión: 'salida', 'padel', 'gym', 'casual', 'vinotinto', 'halloween' o 'navidad'. Aquí van siempre igual. */
export const vestidos = (_ocasion: string): Record<'el' | 'ella', Aspecto> => PAREJA;
export const DISFRACES = vestidos('halloween');

/** La mención especial: quienes los presentaron y sus gatos. */
export const PADRINOS: Record<'el' | 'ella', Aspecto> = {
  el: { piel: '#c98d65', pelo: '#2a2530', ropa: '#5f7fc0', pantalon: '#33415f', zapatos: '#f3ead9', peinado: 'copete', lentes: '#2c2c34' },
  ella: { piel: '#f1c3a0', pelo: '#6b4a35', ropa: '#7a9c5c', pantalon: '#f7dfb4', zapatos: '#8c3f4d', peinado: 'ondas' },
};
export const GATOS = [
  { pelo: '#8d8a94', rayas: '#5c5a66', panza: '#fff6ea', ojos: '#a9b86a' },
  { pelo: '#eba862', rayas: '#cf8240', panza: '#fff6ea', ojos: '#c98f3a' },
];

/**
 * Las escenas que salen y su orden. También existen 'revancha', 'pool', 'familia', 'gimnasio' y 'gracias': para usarlas,
 * agrega aquí la escena y sus frases en GUION. `voto:` lleva el id de una pregunta y `juego:` una prueba del Heraldo.
 */
export const ORDEN: Parada[] = [
  'aviso', 'portada', 'mundos', 'qr', 'puente', 'mensajes', 'juego:estrellas', 'cancha', 'voto:mas-dramatico', 'juego:retrato',
  'recuerdos', 'viaje', 'voto:postre', 'juego:reflejos', 'juego:podio', 'final',
];

/** Palabras que se escriben de una forma y se leen de otra: { TV: 'tevé' }. */
export const SUENA: Record<string, string> = {};

/** Fotos que aparecen como instantáneas en un momento, por su id: { 'viaje-1': ['/fotos/playa.jpg'] }. */
export const FOTOS_ESCENA: Record<string, string[]> = {};

/** De esas, las que deben verse más grandes. */
export const DESTACADAS: string[] = [];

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
  { icono: 'playa', fecha: 'Fecha', titulo: 'Segundo momento', voz: 'Aquí va la segunda parada: algo que vivieron juntos y que no se les olvida. Dibujen en su teléfono cómo se lo imaginan.', vista: { tipo: 'dibujo', titulo: 'Dibuja algo para la playa', ambiente: 'tarde' } },
  { icono: 'corazon', fecha: 'Fecha', titulo: 'Tercer momento', voz: 'Y aquí la tercera, la que lo hizo oficial. ¡Más fuego, que se nos cae el globo!' },
];

/** Preguntas de la votación. Salen donde diga `ORDEN`; cada una dura unos 25 segundos. */
export const ENCUESTAS: Encuesta[] = [
  // Con `correcta: null` solo se muestra lo que opinó la sala
  { id: 'mas-dramatico', pregunta: '¿Quién es más dramático?', opciones: ['Él', 'Ella', 'Los dos'], figuras: ['el', 'ella', 'ambos'], correcta: null, voz: 'Una pregunta delicada: ¿quién de los dos es más dramático? Voten en su teléfono.', cierre: 'Yo no dije nada. Lo dijeron ustedes.' },
  // Con respuesta, escenografía propia y una reacción según lo que votó la sala
  {
    id: 'postre', pregunta: '¿Quién se come el último bocado?', opciones: ['Él', 'Ella'], figuras: ['el', 'ella'], correcta: 0, tema: 'helado',
    previa: 'En una de esas paradas había un carrito de helados. Pidieron dos, y sobró un bocado.',
    voz: 'Ahora piensen bien. ¿Quién se come siempre el último bocado?',
    cierre: 'Fue él. Dice que lo hace para que no se desperdicie.',
    reacciones: {
      acierto: '¡Muy bien! Se nota que han comido con ellos.',
      fallo: 'No, no. Acaban de culpar a quien se quedó con hambre.',
      empate: 'Quedaron empatados. Alguien aquí está protegiendo a alguien.',
    },
  },
];

/** Lo que dice el narrador en cada momento. Las fotos, las paradas y las preguntas llevan su frase arriba. */
export const GUION: Voz = {
  'adv-1': 'Antes de empezar, un aviso importante. Bueno, dos.',
  'adv-2': 'Esta historia es un ejemplo inventado. Los nervios, en cambio, son de verdad.',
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
  'padel-1': 'Un domingo los invitaron a un torneo. Ninguno de los dos había agarrado una raqueta en su vida.',
  'padel-2': '¡Ayúdenlos! Toquen la pantalla del teléfono para devolver la pelota, y no paren.',
  'padel-3': 'Miren esto en cámara lenta. La pelota sube, los dos corren, los dos gritan «¡mía!»…',
  'padel-4': 'Y ninguno le pegó. Pero se rieron tanto que nadie volvió a mirar el marcador.',
  'fin-1': 'Se despidieron, cada quien tomó su camino, y colorín colorado, este cuento se ha acabado.',
  'fin-2': '¡Mentira! Es que me encanta ver esas caras. Vamos, que falta la mejor parte.',
  // El Heraldo: la otra voz, la de las pruebas
  'juego-estrellas': '¡Alto ahí! Soy el Heraldo, y por este cielo no pasa nadie sin demostrar su valor. Atrapad las estrellas doradas y huid de las rojas. ¡Ya!',
  'juego-estrellas-fin': 'Nada mal, para ser luciérnagas. Podéis pasar.',
  'juego-retrato': '¡He vuelto! Y necesito un retrato para mi salón. Dibujadme en vuestro teléfono, y cuidado con mi bigote.',
  'juego-retrato-voto': 'Qué… variedad de narices. Votad por vuestro retrato favorito.',
  'juego-retrato-fin': 'Lo colgaré donde nadie lo vea. Seguid con vuestro cuento.',
  'juego-reflejos': 'La última prueba es de reflejos. Tocad solo cuando el teléfono se ilumine. Ni antes, ni mucho después.',
  'juego-reflejos-fin': 'Rápidos como un rayo. Un rayo con sueño, pero un rayo.',
  'juego-fallo': '¡No lo habéis logrado! Aquí termina el cuento… salvo que queráis intentarlo otra vez.',
  'juego-podio': 'He contado cada punto con mis cinco puntas. Y la corona se la lleva…',
  'juego-podio-fin': '¡Una reverencia, por favor! El Heraldo se retira, y con estilo.',
  'final-1': 'Antes de irnos, escríbanles un deseo. Cada uno va a subir al cielo en su propia linterna.',
  'final-2': 'Mírenlos ahí. Con todo lo vivido, y con todo lo que falta por vivir.',
  'final-3': 'Me queda una sola cosa que pedirles. Enciendan su luz en el teléfono, y levántenlo bien alto, con la pantalla hacia ellos dos. Cada luz que se encienda sube a su cielo.',
  'final-4': 'Esta historia no se acaba aquí. Apenas empieza. Buenas noches.',
  // Con estas dos frases salen los créditos y una escena después
  'final-5': 'Y estos son los nombres de todos los que la hicieron posible esta noche.',
  poscreditos: '¿Todavía están aquí? Entonces guarden un secreto: yo ya sé cómo sigue.',
};

/** Cartel de cada acto y rótulos cortos que salen en los teléfonos. */
export const TEXTOS: Textos = {
  actos: {
    mundos: ['Primer acto', 'Dos mundos'], puente: ['Segundo acto', 'El puente'], mensajes: ['Tercer acto', 'Los mensajes'],
    'juego:estrellas': ['Primera prueba', 'Lluvia de estrellas'], cancha: ['Cuarto acto', 'El torneo'], 'voto:mas-dramatico': ['Intermedio', 'Ustedes opinan'],
    'juego:retrato': ['Segunda prueba', 'El retrato'], recuerdos: ['Quinto acto', 'Los recuerdos'], viaje: ['Sexto acto', 'El viaje'],
    'juego:reflejos': ['Última prueba', 'Los reflejos'], 'juego:podio': ['El resultado', 'La corona'], final: ['Último acto', 'Lo que viene'],
  },
  corazones: '¡Mándales corazones!',
  aviones: 'Mira los aviones',
  linternas: 'Mira tu linterna subir',
  avisos: [{ titulo: 'Un aviso importante', sello: 'Leído' }, { titulo: 'Historia inventada', sello: 'De ejemplo' }],
  terminos: ['Aquí va la letra pequeña.', 'Nadie la lee, y por eso es el mejor sitio para un chiste.'],
  marcador: ['Ellos dos', 'Los otros'], tecleo: ['Hola', 'Hola!!', 'Hola :)'],
  // Solo para la escena 'gracias'
  pistas: ['Primera pista', 'Segunda pista', 'Tercera pista', 'Cuarta pista'], fotoGracias: '',
  creditos: [['Protagonistas', 'Él y Ella'], ['Narración', 'La Luna'], ['Interrupciones', 'El Heraldo']],
};
