/**
 * EVERYTHING THE STORY TELLS LIVES HERE. This is the example, with made-up content (in Spanish, the language the audience hears).
 * For your own version, `npm run private` copies it to private/, which git ignores. Edit it there.
 */
import type { Look, Poll, Photo, Milestone, Message, Stop, Texts, Voice } from '../src/content/types';

/** Placeholder text until the real secrets are written. */
const PLACEHOLDER = ['Aquí va un secreto', 'Aquí va otro secreto', 'Y aquí uno más'];

export const TITLE = 'Nuestra historia';

/** How the two characters look. Everything that can change is in `Look` (src/content/types.ts). */
export const COUPLE: Record<'he' | 'she', Look> = {
  he: { skin: '#e2a77f', hair: '#3a2620', clothes: '#3f7f8c', trousers: '#33415f', shoes: '#f3ead9', hairstyle: 'short' },
  she: { skin: '#edb891', hair: '#54301f', clothes: '#f0705c', trousers: '#f7dfb4', shoes: '#8c3f4d', hairstyle: 'long' },
};

/** What the two wear on each occasion: 'outing', 'padel', 'gym', 'casual', 'burgundy', 'halloween' or 'christmas'. Here they always wear the same. */
export const outfits = (_occasion: string): Record<'he' | 'she', Look> => COUPLE;
export const COSTUMES = outfits('halloween');

/** The special mention: the people who introduced them, and their cats. */
export const MATCHMAKERS: Record<'he' | 'she', Look> = {
  he: { skin: '#c98d65', hair: '#2a2530', clothes: '#5f7fc0', trousers: '#33415f', shoes: '#f3ead9', hairstyle: 'quiff', glasses: '#2c2c34' },
  she: { skin: '#f1c3a0', hair: '#6b4a35', clothes: '#7a9c5c', trousers: '#f7dfb4', shoes: '#8c3f4d', hairstyle: 'wavy' },
};
export const CATS = [
  { hair: '#8d8a94', stripes: '#5c5a66', belly: '#fff6ea', eyes: '#a9b86a' },
  { hair: '#eba862', stripes: '#cf8240', belly: '#fff6ea', eyes: '#c98f3a' },
];

/**
 * The scenes that play, in order. 'rematch', 'pool', 'family', 'gym' and 'thanks' also exist: to use them,
 * add the scene here and its lines in SCRIPT. `vote:` takes the id of a poll and `game:` one of the Herald's challenges.
 */
export const ORDER: Stop[] = [
  'notice', 'cover', 'worlds', 'qr', 'bridge', 'messages', 'game:stars', 'court', 'vote:most-dramatic', 'game:portrait',
  'memories', 'journey', 'vote:dessert', 'game:reflexes', 'game:podium', 'final',
];

/** Words that are written one way and read another: { TV: 'tevé' }. */
export const PRONOUNCED: Record<string, string> = {};

/** Photos that pop up as snapshots during a moment, by its id: { 'journey-1': ['/photos/beach.jpg'] }. */
export const SCENE_PHOTOS: Record<string, string[]> = {};

/** Of those, the ones that should be bigger. */
export const FEATURED: string[] = [];

/**
 * To use real photos, save them in the public/photos/ folder next to this file and change `src`. There can be 1 to 12.
 * `reveal: 'all'` covers the photo in fog and each guest wipes one tile clean; with 'none' it is shown right away.
 * `secrets` reach the phones when the photo is clear; they are handed out so people tell each other.
 */
export const PHOTOS: Photo[] = [
  { src: '', caption: 'La primera foto', voice: 'Y como toda buena historia, esta también tiene pruebas. Pero esta foto se me llenó de niebla. A cada quien le toca un cuadrito: límpienlo con el dedo, a ver qué aparece.', reveal: 'all', secrets: PLACEHOLDER },
  { src: '', caption: 'Un día cualquiera', voice: 'Hay días que parecen cualquiera, hasta que uno los mira de vuelta.', reveal: 'none', secrets: PLACEHOLDER },
  { src: '', caption: 'La favorita', voice: 'Esta también está empañada, y es de las buenas. ¡A limpiar todos!', reveal: 'all', secrets: PLACEHOLDER },
  { src: '', caption: 'Y la de hoy', voice: 'Y mira por dónde van ya.', reveal: 'none', secrets: PLACEHOLDER },
];

/**
 * The first messages: they fly from each one's rooftop, in this order. Short, 40 letters at most.
 * There can be 2 to 10.
 */
export const MESSAGES: Message[] = [
  { from: 'he', text: 'Aquí va el primer mensaje' },
  { from: 'she', text: 'Aquí va la respuesta' },
  { from: 'he', text: 'Aquí va otro mensaje' },
  { from: 'she', text: 'Y aquí el que lo cambió todo' },
];

/** Stops of the balloon journey. There can be 1 to 7; each one adds about 20 seconds. */
export const MILESTONES: Milestone[] = [
  { icon: 'star', date: 'Fecha', title: 'Primer momento', voice: 'Y entonces empezó el viaje. Mantengan el dedo en la llama de su teléfono, que este globo no sube solo.' },
  { icon: 'beach', date: 'Fecha', title: 'Segundo momento', voice: 'Aquí va la segunda parada: algo que vivieron juntos y que no se les olvida. Dibujen en su teléfono cómo se lo imaginan.', view: { kind: 'drawing', title: 'Dibuja algo para la playa', ambience: 'afternoon' } },
  { icon: 'heart', date: 'Fecha', title: 'Tercer momento', voice: 'Y aquí la tercera, la que lo hizo oficial. ¡Más fuego, que se nos cae el globo!' },
];

/** Poll questions. They play where `ORDER` says; each one lasts about 25 seconds. */
export const POLLS: Poll[] = [
  // With `answer: null` it only shows what the room thought
  { id: 'most-dramatic', question: '¿Quién es más dramático?', options: ['Él', 'Ella', 'Los dos'], figures: ['he', 'she', 'both'], answer: null, voice: 'Una pregunta delicada: ¿quién de los dos es más dramático? Voten en su teléfono.', closing: 'Yo no dije nada. Lo dijeron ustedes.' },
  // With an answer, its own stage set and a reaction that depends on how the room voted
  {
    id: 'dessert', question: '¿Quién se come el último bocado?', options: ['Él', 'Ella'], figures: ['he', 'she'], answer: 0, theme: 'iceCream',
    leadIn: 'En una de esas paradas había un carrito de helados. Pidieron dos, y sobró un bocado.',
    voice: 'Ahora piensen bien. ¿Quién se come siempre el último bocado?',
    closing: 'Fue él. Dice que lo hace para que no se desperdicie.',
    reactions: {
      correct: '¡Muy bien! Se nota que han comido con ellos.',
      miss: 'No, no. Acaban de culpar a quien se quedó con hambre.',
      tie: 'Quedaron empatados. Alguien aquí está protegiendo a alguien.',
    },
  },
];

/** What the narrator says in each moment. Photos, stops and polls carry their own line above. */
export const SCRIPT: Voice = {
  'notice-1': 'Antes de empezar, un aviso importante. Bueno, dos.',
  'notice-2': 'Esta historia es un ejemplo inventado. Los nervios, en cambio, son de verdad.',
  'cover-2': '¡Ay! ¿Ya llegó todo el mundo? Perdón, me quedé dormida. Yo soy la Luna, y esta noche me toca contarles una historia.',
  'cover-3': 'Es una historia de amor. De las de verdad: con nervios, con risas, y con dos personas que todavía no sabían lo que les venía.',
  'worlds-1': 'Había una vez un muchacho que vivía muy tranquilo en su propio mundo.',
  'worlds-2': 'Y no tan lejos, una muchacha que vivía muy feliz en el suyo.',
  'worlds-3': 'Dos mundos distintos, debajo del mismo cielo. Yo los veía a los dos desde arriba, y pensaba: aquí lo que falta es un puente.',
  'qr-1': 'Pero ese puente no lo puedo hacer yo sola. Saquen el teléfono, escaneen este código, y pongan su nombre. Cada quien va a ser una luciérnaga.',
  'bridge-1': '¿Listos? Toquen la pantalla del teléfono lo más rápido que puedan. ¡Cada toque ayuda a poner una tabla!',
  'bridge-2': 'Y así, tabla por tabla, cada uno se animó a dar el primer paso. ¡Ayúdenlos a caminar!',
  'bridge-3': 'Y se encontraron. ¡Mándenles corazones, que se lo ganaron!',
  'messages-1': 'Después vinieron las noches largas. Cada quien en su casa, y los mensajes cruzando el cielo de un lado a otro.',
  'messages-2': 'Ahora ustedes: lancen avioncitos de papel desde su teléfono. ¡Cada uno enciende una luz entre los dos!',
  'messages-3': 'Y de tanto ir y venir, una noche los mensajes ya no alcanzaban.',
  'padel-1': 'Un domingo los invitaron a un torneo. Ninguno de los dos había agarrado una raqueta en su vida.',
  'padel-2': '¡Ayúdenlos! Toquen la pantalla del teléfono para devolver la pelota, y no paren.',
  'padel-3': 'Miren esto en cámara lenta. La pelota sube, los dos corren, los dos gritan «¡mía!»…',
  'padel-4': 'Y ninguno le pegó. Pero se rieron tanto que nadie volvió a mirar el marcador.',
  'end-1': 'Se despidieron, cada quien tomó su camino, y colorín colorado, este cuento se ha acabado.',
  'end-2': '¡Mentira! Es que me encanta ver esas caras. Vamos, que falta la mejor parte.',
  // The Herald: the other voice, the one with the challenges
  'game-stars': '¡Alto ahí! Soy el Heraldo, y por este cielo no pasa nadie sin demostrar su valor. Atrapad las estrellas doradas y huid de las rojas. ¡Ya!',
  'game-stars-end': 'Nada mal, para ser luciérnagas. Podéis pasar.',
  'game-portrait': '¡He vuelto! Y necesito un retrato para mi salón. Dibujadme en vuestro teléfono, y cuidado con mi bigote.',
  'game-portrait-vote': 'Qué… variedad de narices. Votad por vuestro retrato favorito.',
  'game-portrait-end': 'Lo colgaré donde nadie lo vea. Seguid con vuestro cuento.',
  'game-reflexes': 'La última prueba es de reflejos. Tocad solo cuando el teléfono se ilumine. Ni antes, ni mucho después.',
  'game-reflexes-end': 'Rápidos como un rayo. Un rayo con sueño, pero un rayo.',
  'game-miss': '¡No lo habéis logrado! Aquí termina el cuento… salvo que queráis intentarlo otra vez.',
  'game-podium': 'He contado cada punto con mis cinco puntas. Y la corona se la lleva…',
  'game-podium-end': '¡Una reverencia, por favor! El Heraldo se retira, y con estilo.',
  'final-1': 'Antes de irnos, escríbanles un deseo. Cada uno va a subir al cielo en su propia linterna.',
  'final-2': 'Mírenlos ahí. Con todo lo vivido, y con todo lo que falta por vivir.',
  'final-3': 'Me queda una sola cosa que pedirles. Enciendan su luz en el teléfono, y levántenlo bien alto, con la pantalla hacia ellos dos. Cada luz que se encienda sube a su cielo.',
  'final-4': 'Esta historia no se acaba aquí. Apenas empieza. Buenas noches.',
  // With these two lines, the credits and a post-credits scene play
  'final-5': 'Y estos son los nombres de todos los que la hicieron posible esta noche.',
  postcredits: '¿Todavía están aquí? Entonces guarden un secreto: yo ya sé cómo sigue.',
};

/** The title card of each act and the short labels shown on the phones. */
export const TEXTS: Texts = {
  acts: {
    worlds: ['Primer acto', 'Dos mundos'], bridge: ['Segundo acto', 'El puente'], messages: ['Tercer acto', 'Los mensajes'],
    'game:stars': ['Primera prueba', 'Lluvia de estrellas'], court: ['Cuarto acto', 'El torneo'], 'vote:most-dramatic': ['Intermedio', 'Ustedes opinan'],
    'game:portrait': ['Segunda prueba', 'El retrato'], memories: ['Quinto acto', 'Los recuerdos'], journey: ['Sexto acto', 'El viaje'],
    'game:reflexes': ['Última prueba', 'Los reflejos'], 'game:podium': ['El resultado', 'La corona'], final: ['Último acto', 'Lo que viene'],
  },
  hearts: '¡Mándales corazones!',
  planes: 'Mira los aviones',
  lanterns: 'Mira tu linterna subir',
  notices: [{ title: 'Un aviso importante', stamp: 'Leído' }, { title: 'Historia inventada', stamp: 'De ejemplo' }],
  terms: ['Aquí va la letra pequeña.', 'Nadie la lee, y por eso es el mejor sitio para un chiste.'],
  scoreboard: ['Ellos dos', 'Los otros'], typing: ['Hola', 'Hola!!', 'Hola :)'],
  // Only for the 'thanks' scene
  clues: ['Primera pista', 'Segunda pista', 'Tercera pista', 'Cuarta pista'], thanksPhoto: '',
  credits: [['Protagonistas', 'Él y Ella'], ['Narración', 'La Luna'], ['Interrupciones', 'El Heraldo']],
};
