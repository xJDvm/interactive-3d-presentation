/**
 * Every fixed text the audience and the presenter read: phones, big screen and controls.
 * It is in Spanish because that is the language of the show; to translate the interface, change only this file.
 * The story itself (script, polls, titles) lives in example/content.ts or private/content.ts.
 */
import type { Reaction } from '../shared/protocol';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const and = (names: string[]) => names.join(' y ');

/** What each scene asks for on the phones. */
export const SCENE_TEXT = {
  iceCream: '¡Reparte helados!', gala: '¡Noche de gala!', whoWasIt: '¿Quién habrá sido?',
  padelWarmUp: '¡Calienta para el partido!', padelRally: '¡Devuelve la pelota!', padelDone: '¡Qué equipo! Mira la pantalla',
  slowMotion: 'Cámara lenta…', cheerUp: '¡Ánimo, equipo!', theEnd: 'Fin', complain: '¡Reclámale a la Luna!',
  crowd: '¡Tribuna, a animar!', poolBreak: '¡Rompe el triángulo!',
  familyBreathe: 'Respira hondo…', familySupport: '¡Mándale apoyo moral!', familySurvived: '¡Sobrevivió!',
  gymWarmUp: 'Calienta', gymLift: '¡Sube la pesa!', gymDone: '¡Serie completa!', gymOneMore: '¡Una más!',
  specialMention: 'Mención especial', applause: '¡Un aplauso!', drawGift: 'Dibújales un regalo',
  goodWishes: 'Cada toque es un buen deseo', wishesDone: '¡Deseos completos! Mira la pantalla', sendLove: 'Mándales cariño',
};

export const PHONE_TEXT = {
  reactions: {
    heart: 'Mandar un corazón', star: 'Mandar una estrella', laugh: 'Mandar una risa', applause: 'Aplaudir', ball: 'Lanzar una pelota',
    soccerBall: 'Patear el balón', poolBall: 'Lanzar una bola de pool', dumbbell: 'Lanzar una pesa', note: 'Mandar música',
    cat: 'Mandar un gato', tomato: 'Lanzar un tomate', iceCream: 'Mandar un helado', broken: 'Mandar un corazón roto',
  } satisfies Record<Reaction, string>,
  reconnecting: 'Reconectando…', roomFull: 'La sala está llena.', scanCode: 'Escanea el código QR de la pantalla grande para entrar',
  lookUp: 'Mira la pantalla', lookAtBigScreen: 'Mira la pantalla grande',

  // Joining
  becomeFirefly: 'Conviértete en luciérnaga', yourName: 'Tu nombre', yourLight: 'Tu luz', color: (n: number) => `Color ${n}`, turnOnMyLight: 'Encender mi luz',
  preparePhone: 'Prepara tu teléfono', enableAll: 'Activar todo',
  sound: { title: 'Sonido', note: 'Sube el volumen', denied: 'Sube el volumen y toca la pantalla' },
  screen: { title: 'Pantalla encendida', note: 'Para que no se apague a mitad de la historia', denied: 'Tócala de vez en cuando para que no se apague' },
  motion: { title: 'Movimiento', note: 'Sacúdelo y tu luciérnaga brinca', denied: 'Sin problema: puedes tocarla con el dedo' },

  // Waiting room
  hello: (name: string) => `¡Hola, ${name}!`, yourFirefly: 'Tu luciérnaga', dragOrTap: 'Tu luciérnaga: arrástrala o tócala',
  findYourself: 'Búscate en la pantalla grande. Llévala con el dedo y allá también se mueve.',
  allReady: '¡Todo listo! Mira la pantalla', imHere: 'Ya estoy aquí', readyPeople: (ready: number, total: number) => `${ready} de ${total} ya están`,

  // Bridge
  helpThemWalk: '¡Ayúdalos a caminar!', leftFoot: 'Pie izquierdo', rightFoot: 'Pie derecho', theyArrived: '¡Llegaron! Mira la pantalla',
  walkProgress: (percent: number) => `Caminata al ${percent} por ciento`, bridgeProgress: (percent: number) => `Puente al ${percent} por ciento`,
  nailPlanks: '¡Clava tablas!', hammer: 'Martillar', weDidIt: '¡Lo logramos! Mira la pantalla',
  planksLeft: (planks: number, seconds: number) => `${count(planks, 'tabla', 'tablas')}. Quedan ${seconds} segundos`,
  planksDone: (planks: number) => `¡Tiempo! Clavaste ${count(planks, 'tabla', 'tablas')}`,

  // Team games
  tap: 'Tocar', freezingFaster: '¡Se congela! ¡Más rápido!', freezingThrow: '¡Se congela! ¡Lancen más!',
  lightsProgress: (percent: number) => `Luces al ${percent} por ciento`, wishesProgress: (percent: number) => `Deseos al ${percent} por ciento`,
  throwPlane: 'Lanza tu avioncito', throwPlaneLabel: 'Lanzar un avioncito de papel', swipeItUp: 'Deslízalo hacia arriba', allLit: '¡Todas encendidas!',
  feedFlame: 'Avivar la llama del globo', balloonProgress: (percent: number) => `Altura del globo al ${percent} por ciento`,
  reachedStar: '¡Llegaron a la estrella!', goingUp: '¡Sube! No lo sueltes', holdHere: 'Deja el dedo aquí para subir el globo',
  allFingers: 'Con todos los dedos puestos llega a la estrella. Si sueltan, baja.',

  // Drawing
  inks: ['Naranja', 'Amarillo', 'Verde', 'Celeste', 'Azul', 'Rosado', 'Rojo', 'Lima', 'Blanco', 'Morado', 'Marrón', 'Negro'],
  pencils: ['Lápiz fino', 'Lápiz mediano', 'Lápiz grueso'],
  sheet: 'Hoja para dibujar con el dedo', eraser: 'Borrador', undo: 'Deshacer el último trazo', eraseAll: 'Borrar todo', send: 'Enviar',
  outOfInk: 'Se acabó la tinta. Deshaz un trazo para seguir', drawWithFirefly: 'Dibuja con tu luciérnaga', drawingSent: '¡Míralo en la pantalla grande! Puedes hacer otro',

  // The Herald's challenges
  catchGolden: 'Atrapa las doradas', starsHelp: 'Lleva tu luciérnaga con el dedo. Las rojas restan 2', starsDone: (n: number) => `¡Tiempo! Atrapaste ${n}`,
  points: (n: number) => `${n} puntos`, holdStill: 'Quieto…', flash: (n: number, total: number) => `Destello ${n} de ${total}`, tapNow: '¡Toca!',
  missed: '¡Se te fue!', tooSoon: '¡Te adelantaste!', noPoints: 'Sin puntos', seconds: (n: string) => `${n} segundos`, pointsWon: (n: number) => `+${n} puntos`,
  drawHerald: 'Dibuja al Heraldo', portraitHung: '¡Tiempo! Ya está colgado en palacio',
  portraitHelp: (seconds: number) => `Una estrella con corona y bigote. Quedan ${seconds} segundos`,
  bestPortrait: '¿Cuál es el mejor retrato?', onlyYours: 'El tuyo es el único retrato', nobodyDrew: 'Nadie dibujó al Heraldo',
  takeToPortrait: 'Tu luciérnaga: llévala a un retrato', yourPortrait: 'tu retrato', portraitOf: (name: string) => `el retrato de ${name}`,
  votedFor: (who: string) => `¡Listo! Votaste por ${who}`, voteTimeUp: 'Se acabó el tiempo para votar', flyToPortrait: 'Lleva tu luciérnaga hasta un retrato',
  over: (portrait: string) => `Estás sobre ${portrait}`, thatIsYours: 'Ese es el tuyo: elige otro', yours: 'El tuyo', yourPortraitLabel: 'Tu retrato',
  goToPortrait: (name: string) => `Ir al retrato de ${name}`,

  // Standings
  taleOver: 'Se acabó el cuento', crownGoesTo: 'La corona es para…', crownIsYours: '¡La corona es tuya!', applause: '¡Un aplauso!',
  yourPlace: (place: number) => `Quedaste de ${['', '1.er', '2.º', '3.er'][place] ?? place + '.º'} lugar`,
  yourPoints: (n: number) => `Llevas ${n} puntos`, standings: 'Así van', anotherChance: 'Prepárate: hay otra oportunidad',

  // The foggy photo
  cleanTile: 'Limpia tu cuadrito', othersProgress: 'Así van los demás', tilesLeft: (n: number) => (n === 1 ? 'Falta 1 cuadrito' : `Faltan ${n} cuadritos`),
  everyoneCleaning: 'La están limpiando entre todos', tileDone: '¡Tu cuadrito quedó listo!', secret: 'Solo lo sabes tú. Cuéntalo:', fogging: 'Se está empañando la foto…',

  // Polls
  takeToSide: 'Tu luciérnaga: llévala a un lado', goToSide: (option: string) => `Ir al lado de ${option}`, juryThinking: 'El jurado delibera…', voteClosed: 'Votación cerrada',
  flyToAnswer: 'Lleva tu luciérnaga al lado de tu respuesta', onSide: (option: string) => `Estás del lado de ${option}`,

  // Wishes and lights
  lanternInSky: 'Tu linterna ya está en el cielo', changeWish: 'Cambiar mi deseo', writeWish: 'Escríbeles un deseo', yourWish: 'Tu deseo', wishPlaceholder: 'Que siempre…',
  releaseLantern: 'Soltar la linterna', swipeLantern: 'Deslízala hacia arriba', signedBy: (name: string) => `Firmado: ${name}`, noConnection: 'Sin conexión, prueba otra vez',
  lightUp: 'Enciende tu luz', lightGoesUp: 'Va a subir al cielo de ellos dos.', light: 'Encender', raiseIt: '¡Levántalo! La pantalla hacia ellos dos',
  goodNight: 'Buenas noches. Tu luz se quedó en su cielo',
};

export const STAGE_TEXT = {
  pageTitle: (title: string) => `${title} · Presentación`,
  downloading: 'Bajando voces y fotos', preparing: 'Preparando las escenas', allReady: 'Todo listo',
  filesMissing: (n: number) => `${n === 1 ? 'Falta 1 archivo' : `Faltan ${n} archivos`}. Revisa el internet.`,
  aboutToStart: 'La función está por comenzar', theEnd: 'Fin', guestsRole: 'Luciérnagas',
  sampleName: 'Luz',

  // QR code and connection
  scanToJoin: 'Escanea para entrar', firstReady: '¡Ya está lista la primera persona!', everyoneReady: (n: number) => `¡Las ${n} personas están listas!`,
  joined: (connected: number, ready: number) => `${count(connected, 'conectada', 'conectadas')}, ${count(ready, 'lista', 'listas')}`,
  localCopy: 'Esta copia es local: los teléfonos no pueden abrirla. Mira docs/presenting.md',
  roomTaken: 'Esta sala ya la controla otra computadora. Abre esta página con ?new al final para crear otra sala.',
  noConnection: 'Sin conexión con los teléfonos. Reintentando… La presentación sigue funcionando.',
  wasReset: 'Listo: se borraron los votos, los deseos y los puntos.',

  // Team games
  raisePhones: 'Levanten su teléfono', lightsOn: (n: number, total: number) => `${n} de ${total} luces encendidas`, allLightsOn: '¡Todas las luces encendidas!',
  teamDone: '¡Lo lograron entre todos!', freezingHelp: '¡Se congela! Falta ayuda', freezingFaster: '¡Se congela! Más rápido', faster: '¡Más rápido!', keepGoing: '¡Así, no paren!',

  // Challenges and scoreboard
  votes: (n: number, total: number) => `${count(n, 'voto', 'votos')} de ${total}`, taleSaved: '¡El cuento se salva!', needEveryone: 'Hace falta la ayuda de todos', almostThere: '¡Falta poquito!',
  missing: (names: string[]) => `${names.length > 1 ? 'Faltan' : 'Falta'} ${names.length > 2 ? `${names[0]}, ${names[1]} y más` : and(names)}`,
  passed: '¡Prueba superada!', failed: '¡No llegaron!', totalPoints: 'Total de puntos', standings: 'Van así',
  nobodyWon: 'Nadie reclamó la corona', winners: (names: string[]) => (names.length > 1 ? `¡Comparten la corona: ${and(names)}!` : `¡La corona es de ${names[0]}!`),
  winnerPoints: (points: number, winners: number) => `${points} puntos${winners > 1 ? ' cada quien' : ' en total'}`,

  // Written inside the 3D world
  photoGoesHere: (n: number) => `Aquí va la foto ${n}`, newMessage: 'Mensaje nuevo', toBeContinued: 'Continuará',
  days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], noExcuses: 'Sin excusas', letsTrain: '¡A entrenar!', todayToo: 'Y hoy también',
  repetitions: (n: number) => count(n, 'repetición', 'repeticiones'),

  controls: 'Controles',
  /** Key and what it does, in the order the help shows them. */
  help: [
    ['→ o espacio', 'Siguiente momento'], ['←', 'Momento anterior'], ['R', 'Repetir la voz'],
    ['S', 'Subtítulos'], ['M', 'Música'], ['Q', 'Mostrar u ocultar el QR'], ['F', 'Pantalla completa'],
    ['Mayús + Z', 'Volver al principio, sin borrar nada'], ['Mayús + X', 'Borrar votos, deseos y puntos de los ensayos'], ['H', 'Esta ayuda'],
  ] as [key: string, action: string][],
};
