# Qué pasa en los teléfonos

La idea: el teléfono no repite la pantalla grande, es **un pedazo del mismo mundo en la mano**. El fondo cambia de hora junto con la historia, y lo que haces en él se ve arriba.

| Momento | En el teléfono | En la pantalla grande |
|---|---|---|
| QR | Eliges nombre y color y te vuelves luciérnaga. La llevas con el dedo; si la tocas, brinca | Tu luciérnaga llega volando con tu nombre y se mueve contigo |
| El puente | Martillas clavos; cada tabla terminada sale volando hacia arriba | Las tablas aparecen y el puente se arma entre todos |
| La caminata | Un pie y luego el otro: cada toque es un pasito | La pareja camina por el puente hasta encontrarse |
| El encuentro | Un corazón que late; al tocarlo, lanza corazones, estrellas o risas | Suben flotando por la escena |
| Los mensajes | Deslizas un avioncito de papel hacia arriba | Cruza de una azotea a la otra y enciende una luz de la guirnalda |
| Los recuerdos | La foto llega cubierta de niebla y a cada quien le toca **un cuadrito**: lo limpia con el dedo, suena a vidrio frotado y ve abajo cómo van los demás. Al terminar entre todos, a cada quien le sale **un secreto** distinto | La niebla se borra en vivo, con el nombre de cada quien en su cuadrito y su luciérnaga siguiendo el dedo |
| El viaje | Mantienes el dedo en la llama | El globo de la pareja sube |
| La votación | Eliges un bando | Las torres crecen en vivo |
| El deseo | Escribes en una linterna de papel y la deslizas hacia arriba: se va de tu teléfono | Aparece en el cielo con tu deseo |
| Las luces | Botón **Encender**: la pantalla se vuelve una luz y pide levantar el teléfono hacia la pareja | Cada luz sube al cielo y enciende su parte del corazón; un letrero cuenta cuántas van |
| El final | La luz sigue encendida: buenas noches | El corazón completo con el nombre de todos |

## Que no le roben protagonismo a la historia

- **Mientras la Luna habla, los teléfonos se quedan casi a oscuras** con «Mira la pantalla grande». Al terminar la frase se encienden con la interacción de ese momento.
- Las luciérnagas se llevan con el dedo en la espera y mientras el teléfono está a oscuras. Tienen un alcance corto alrededor de su sitio y, si las sueltas, regresan solas.
- Ninguna interacción traba la historia: con → se completa todo, y la caminata avanza sola si nadie toca.

Quien entra tarde o pierde la señal cae directo en el momento actual y conserva su nombre, su voto y su deseo.

En iPhone las páginas web no pueden hacer vibrar el teléfono; en Android sí.

## Idea pendiente

«¿Qué crees que pasó después?»: una predicción rápida antes de revelar algo. Necesita la historia real.

## La foto entre todos

- Se activa por foto con `revelar: 'todos'` en el archivo de contenido; con `'nada'` la foto sale a la vista.
- Los cuadritos se reparten según cuántos estén conectados al entrar en la foto. Quien llega tarde ayuda en uno que falte; si alguien se va, otro que ya terminó recibe el suyo.
- Si falta alguien, → termina de limpiar la foto y el siguiente → avanza. Sin invitados se limpia sola.
- La computadora decide el reparto y qué está listo (`src/presentacion/revelado.ts`); el servidor solo reenvía los trazos.
