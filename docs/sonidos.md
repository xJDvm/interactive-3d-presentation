# Sonidos y permisos

## Sonidos

Todos los efectos están en `src/compartido/efectos.ts`. Se generan al momento, sin archivos ni música con derechos, y usan la misma escala que la cajita de música para que muchos teléfonos juntos no desafinen.

| Acción | Cómo suena |
|---|---|
| Mover la luciérnaga | Un zumbido que sube con la altura y crece con la velocidad. Cada color tiene su nota |
| Tocarla o sacudir el teléfono | Un brinquito con la nota de su color |
| Martillar | Madera y metal, más agudo cuanto más se hunde el clavo; al terminar, la tabla sale volando |
| Pasitos | Pie izquierdo y derecho distintos; a veces cruje la madera |
| Corazón, estrella, risa | Un latido, un brillo que sube y un «ja, ja, ja» |
| Votar | Una nota por opción; al cerrar, suena distinto si acertaste o no |
| Soltar la linterna | Aire caliente y campanas que se alejan |

En la computadora suena lo mismo, más bajo y con un límite de repeticiones. Mientras la Luna habla, todos los efectos bajan de volumen.

## Música y suspenso

La computadora compone la banda sonora mientras suena (`src/presentacion/banda.ts`): 14 temas, sin archivos ni canciones con derechos. Una misma melodía vuelve distinta en casi todas las escenas.

- `temaDe` dice qué suena en cada momento y `golpeDe` qué efecto lo abre: redoble antes de la respuesta, disco rayado, impacto, trombón cuando la sala falla.
- Cuando habla la Luna, la música baja a menos de un tercio y vuelve al terminar la frase.
- La tecla **M** quita la música y deja los efectos.

## Permisos

Después del nombre, un solo botón prepara el teléfono (`src/telefono/preparar.ts`):

- **Sonido.** No abre ninguna ventana, pero el navegador exige un toque.
- **Pantalla encendida.** Tampoco pregunta. Puede fallar con el ahorro de batería activado.
- **Movimiento.** En iPhone abre una ventana de permiso. Sirve para sacudir el teléfono.

No se piden cámara, micrófono, ubicación ni notificaciones porque nada los usa. Si alguien niega algo, igual puede participar en todo.

El movimiento solo funciona con `https`, así que en la prueba local por Wi-Fi no aparece activo.
