# Qué pasa en los teléfonos

La idea: el teléfono no repite la pantalla grande, es **un pedazo del mismo mundo en la mano**. El fondo cambia de hora junto con la historia, y lo que haces en él se ve arriba.

| Momento | En el teléfono | En la pantalla grande |
|---|---|---|
| QR | Eliges nombre y color y te vuelves luciérnaga. La llevas con el dedo; si la tocas, brinca | Tu luciérnaga llega volando con tu nombre y se mueve contigo |
| El puente | Martillas clavos; cada tabla terminada sale volando hacia arriba | Las tablas aparecen y el puente se arma entre todos |
| Pádel, gimnasio | Tocas a ritmo; si aflojas, avisa «¡Se congela!» | Si nadie toca, todo se congela en cámara lenta. Una barra por persona muestra quién ayuda |
| La caminata | Un pie y luego el otro: cada toque es un pasito | La pareja camina por el puente hasta encontrarse |
| Escenas para mirar | Llevas tu luciérnaga y lanzas la reacción de esa escena: tomates, balones, notas, helados… | Salen de tu luciérnaga |
| El falso final | Mandas corazones rotos | Suben con tu nombre sobre el «Fin», se quiebran y caen |
| Reclamarle a la Luna | Lanzas tomates | Vuelan con tu nombre, chocan con la Luna, se le pegan un momento y se borran |
| Los dibujos | Dibujas con la estela de tu luciérnaga, con 12 colores, tres grosores, borrador y deshacer, y lo envías | El dibujo flota en la escena igual que en tu teléfono, con tu nombre |
| Los mensajes | Deslizas un avioncito de papel hacia arriba | Cruza con tu nombre de una azotea a la otra y enciende una luz de la guirnalda |
| Los recuerdos | La foto llega cubierta de niebla y a cada quien le toca **un cuadrito**: lo limpia con el dedo, suena a vidrio frotado y ve abajo cómo van los demás. Al terminar entre todos, a cada quien le sale **un secreto** distinto | La niebla se borra en vivo, con el nombre de cada quien en su cuadrito y su luciérnaga siguiendo el dedo |
| El viaje | Mantienes el dedo en la llama | El globo sube hacia la estrella mientras haya dedos puestos; si los sueltan, baja |
| La votación | Llevas tu luciérnaga a uno de los lados; puedes cambiarte hasta que cierre | Las torres crecen en vivo |
| El deseo | Escribes en una linterna de papel y la deslizas hacia arriba: se va de tu teléfono | Aparece en el cielo con tu deseo |
| Las luces | Botón **Encender**: la pantalla se vuelve una luz y pide levantar el teléfono hacia la pareja | Cada luz sube al cielo y enciende su parte del corazón; un letrero cuenta cuántas van |
| El final | La luz sigue encendida: buenas noches | El corazón completo con el nombre de todos |

## Que no le roben protagonismo a la historia

- **Mientras la Luna habla, los teléfonos se quedan casi a oscuras** con «Mira la pantalla grande». Al terminar la frase se encienden con la interacción de ese momento.
- Las luciérnagas se llevan con el dedo en la espera y mientras el teléfono está a oscuras. Tienen un alcance corto alrededor de su sitio y, si las sueltas, regresan solas.
- **El esfuerzo se mide por persona conectada.** Con cinco hacen falta casi todos; probando solo, basta uno.
- Ninguna interacción traba la historia: con → se completa todo, y la caminata avanza sola si nadie toca.

Quien entra tarde o pierde la señal cae directo en el momento actual y conserva su nombre, su voto y su deseo.

En iPhone las páginas web no pueden hacer vibrar el teléfono; en Android sí.

## Las pruebas del Heraldo

Una estrella fugaz con corona interrumpe la historia y pone a todos a competir. Se activan poniendo `juego:puente`, `juego:estrellas`, `juego:retrato`, `juego:reflejos` y `juego:podio` en `ORDEN`, con sus frases en `GUION`.

| Prueba | En el teléfono | Cómo se gana |
|---|---|---|
| Puente | Clavas tablas contra el reloj | Más tablas |
| Estrellas | Llevas tu luciérnaga a las doradas; las rojas restan | Más estrellas |
| Retrato | Dibujas al Heraldo y luego llevas tu luciérnaga hasta el retrato que más te gusta; están en el mismo sitio que en la pantalla grande, donde se la ve volar y posarse. Nadie vota por el suyo, salvo que esté a solas en la sala | Más votos: se cuentan en vivo sobre cada retrato y el ganador lleva corona |
| Reflejos | Tocas solo cuando se ilumina | El más rápido |

- Cada prueba del Heraldo reparte hasta 100 puntos. Con la Luna, acertar una pregunta vale 20 y participar en una dinámica hasta 5: un punto por toque o lanzamiento, o los 5 por un dibujo. Lo que pasa después del podio ya no suma. El podio corona a quien más sume. Al final sale el total de todo; si hay empate, la corona se comparte.
- En el retrato, dibujar vale 1 y cada voto 2; quien más junta se lleva los 100 y los demás, su proporción.
- Quien jugó y tiene el teléfono dormido al final sigue contando para la corona.
- **Entrada del Heraldo** (`IRRUPCION` en `src/presentacion/mundo/heraldo.ts`): se corta la música, se oye su voz a oscuras, cae en el centro y luego se va a su esquina. Solo ocurre cuando no estaba ya en pantalla.
- **Subtítulos** (`src/presentacion/subtitulos.ts`): salen palabra por palabra. Usan `palabras` del manifiesto de voces (el segundo en que empieza cada una); si falta, se reparten según las letras.
- Puente, estrellas y reflejos piden una parte pequeña a cada quien. Quien va sobrado cubre un poco a los demás, pero si alguien no ayuda nada, la sala pierde. La pantalla dice quién falta.
- Si pierden, «se acaba el cuento» y → repite la prueba. El segundo intento pide la mitad y el tercero pasa siempre, así la historia no se traba.
- Una de esas tres pruebas, al azar, se pierde siempre la primera vez, para que se vea la escena de la derrota; la repetición es normal. Si la sala ya perdió otra por su cuenta, no hace falta y no pasa.
- Las reglas están en `src/presentacion/juegos.ts`.

## La foto entre todos

- Se activa por foto con `revelar: 'todos'` en el archivo de contenido; con `'nada'` la foto sale a la vista.
- Los cuadritos se reparten según cuántos estén conectados al entrar en la foto. Quien llega tarde ayuda en uno que falte; si alguien se va, otro que ya terminó recibe el suyo.
- Si falta alguien, → termina de limpiar la foto y el siguiente → avanza. Sin invitados se limpia sola.
- La computadora decide el reparto y qué está listo (`src/presentacion/revelado.ts`); el servidor solo reenvía los trazos.
