---
name: guion
description: Escribir o cambiar el guion del narrador, las fotos, mensajes, paradas y preguntas. Úsala antes de grabar la voz.
---
# Guion

Edita solo `privado/contenido.ts` (créalo con `npm run privado`). Las formas están en `src/contenido/tipos.ts`.

| Qué | Dónde | Límites |
|---|---|---|
| Frases de portada, mundos, QR, puente, mensajes y final | `GUION['escena-n']` | 1 o 2 frases por momento |
| Fotos | `FOTOS` | 1 a 12; `revelar: 'todos'` o `'nada'` |
| Primeros mensajes | `MENSAJES` | 2 a 10, máximo 40 letras |
| Paradas del viaje | `HITOS` | 1 a 7, unos 20 s cada una |
| Qué escenas salen y en qué orden | `ORDEN` | `voto:id` para una pregunta, `juego:…` para una prueba del Heraldo |
| Pruebas del Heraldo | `GUION['juego-…']` | otra voz; ver `docs/telefonos.md` |
| Aviso inicial y créditos | `GUION['adv-n']`, `TEXTOS.avisos`, `GUION['final-5']`, `TEXTOS.creditos` | opcionales |
| Votación | `ENCUESTAS` | unos 25 s por pregunta; `correcta: null` si no se revela |
| Carteles y rótulos | `TEXTOS`, `TITULO` | |
| Personajes | `PAREJA` | colores y peinado |

## Cómo escribir
- No inventes hechos. Si falta un dato, pregúntalo o deja el relleno y dilo.
- El narrador es un personaje (en el ejemplo, la Luna): habla a la sala, corto y cálido. Exclamaciones donde hay emoción, puntos suspensivos para las pausas.
- Cada momento en que la sala juega debe decir qué hacer con el teléfono.
- El orden de actos es `ORDEN`, en `contenido.ts`. Los momentos de cada escena y sus ids están en `src/contenido/historia.ts`: no agregues ids a `GUION` sin agregar allí el momento.

## Antes de entregar
`npm run tipos` y `npm run tiempos` (unas 12 letras por segundo). Si se pasa, quita primero una pregunta y luego una parada. Muestra el guion completo para aprobarlo antes de grabar: regrabar cuesta créditos.
