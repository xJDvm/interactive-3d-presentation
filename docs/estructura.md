# Estructura: unos 10 minutos

`npm run tiempos` calcula la duración con las voces y los juegos actuales. Los minutos de abajo son una guía: quien presenta avanza a mano, así que la noche decide.

| Acto | Qué se ve | Qué hace la sala | Aprox. | Dato real que necesita |
|---|---|---|---|---|
| Portada | La Luna despierta y abre el libro | Mirar | 0:25 | Título |
| 1. Dos mundos | Cada uno en su isla | Mirar | 0:30 | Cómo era la vida de cada uno antes |
| Código QR | Las islas y el código | Entrar como luciérnaga | 1:00 | — |
| 2. El puente | Se arma el puente y se encuentran | Martillar, caminar, mandar corazones | 1:00 | Cómo se conocieron |
| 3. Los mensajes | Avioncitos de azotea a azotea | Lanzar aviones y encender la guirnalda | 1:00 | Entre 2 y 10 mensajes cortos |
| 4. Los recuerdos | Fotos en el tendedero | Revelar fotos | 2:00 | Fotos, pies y secretos |
| 5. El viaje | La pareja en globo, de parada en parada | Avivar la llama | 1:05 | Entre 1 y 7 momentos con fecha |
| 6. Ustedes opinan | Torres que crecen con los votos | Votar tres preguntas | 1:20 | Preguntas y respuestas |
| Último acto | Linternas, corazón y despedida | Escribir un deseo y levantar la luz | 1:30 | Frase de cierre |

## Cambiar el guion sin rehacer animaciones

Los textos están en `ejemplo/contenido.ts` (o `privado/contenido.ts`) y el orden en `src/contenido/historia.ts`.

- **Texto más largo o más corto:** la animación se ajusta a la duración de la voz (`src/presentacion/mundo/ritmo.ts`).
- **Partir una frase en dos:** agrega otro momento con el mismo `plano`. La animación sigue sin reiniciarse.
- **Más o menos paradas, preguntas o mensajes:** edita `HITOS`, `ENCUESTAS` o `MENSAJES`. Cada parada suma unos 20 segundos y cada pregunta unos 25.
- **Figuras de las paradas:** corazon, estrella, casa, arbol, avion, musica, torta, playa y regalo.

Después corre `npm run voces` y `npm run tiempos`.

## Si se hace larga

Lo primero que se puede quitar sin romper la historia es una pregunta de la votación, y luego una parada del viaje.
