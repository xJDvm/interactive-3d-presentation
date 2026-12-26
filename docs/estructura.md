# Estructura: unos 15 minutos

`npm run tiempos` calcula la duración con las voces y los juegos actuales. Los minutos de abajo son una guía: quien presenta avanza a mano, así que la noche decide.

| Acto | Qué se ve | Qué hace la sala | Aprox. | Dato real que necesita |
|---|---|---|---|---|
| Portada | La Luna despierta y abre el libro | Mirar | 0:25 | Título |
| 1. Dos mundos | Cada uno en su isla | Mirar | 0:30 | Cómo era la vida de cada uno antes |
| Código QR | Las islas y el código | Entrar como luciérnaga | 1:00 | — |
| 2. El puente | Se arma el puente y se encuentran | Martillar, caminar, mandar corazones | 1:00 | Cómo se conocieron |
| 3. Los mensajes | Avioncitos de azotea a azotea | Lanzar aviones y encender la guirnalda | 1:00 | Entre 2 y 10 mensajes cortos |
| Primera prueba | Interrumpe el Heraldo | Atrapar estrellas | 0:45 | — |
| 4. El torneo | Un partido, un falso final y la Luna que se ríe | Devolver la pelota, lanzar tomates | 1:30 | Una anécdota con giro |
| Intermedio | Torres que crecen con los votos | Votar | 0:30 | Una pregunta |
| Segunda prueba | Los retratos colgados | Dibujar al Heraldo y votar | 1:20 | — |
| 5. Los recuerdos | Fotos en el tendedero | Revelar fotos | 2:00 | Fotos, pies y secretos |
| 6. El viaje | La pareja en globo, de parada en parada | Avivar la llama y dibujar | 1:05 | Entre 1 y 7 momentos con fecha |
| El postre | El carrito de helados y la votación | Votar una pregunta con respuesta | 0:40 | Pregunta y respuesta |
| Última prueba y corona | Los reflejos y el podio | Tocar cuando se ilumine | 1:10 | — |
| Último acto | Linternas, corazón y despedida | Escribir un deseo y levantar la luz | 2:00 | Frase de cierre |

## Cambiar el guion sin rehacer animaciones

Los textos están en `ejemplo/contenido.ts` (o `privado/contenido.ts`) y el orden en `ORDEN`, en ese mismo archivo. Lo que pasa dentro de cada escena está en `src/contenido/historia.ts`.

- **Texto más largo o más corto:** la animación se ajusta a la duración de la voz (`src/presentacion/mundo/ritmo.ts`).
- **Partir una frase en dos:** agrega otro momento con el mismo `plano`. La animación sigue sin reiniciarse.
- **Más o menos paradas, preguntas o mensajes:** edita `HITOS`, `ENCUESTAS` o `MENSAJES`. Cada parada suma unos 20 segundos y cada pregunta unos 25.
- **Figuras de las paradas:** corazon, estrella, casa, arbol, avion, musica, torta, playa y regalo.

Después corre `npm run voces` y `npm run tiempos`.

## Si se hace larga

Lo primero que se puede quitar sin romper la historia es una prueba del Heraldo (bórrala de `ORDEN`), luego una pregunta y luego una parada del viaje.
