# La noche de la presentación

## Teclas

| Tecla | Qué hace |
|---|---|
| → o espacio | Siguiente momento |
| ← | Momento anterior |
| R | Repetir la voz |
| S | Subtítulos |
| M | Música |
| Q | Mostrar u ocultar el QR |
| F | Pantalla completa |
| Mayús + Z | Volver al inicio con los teléfonos, sin borrar puntos ni votos |
| Mayús + X | Borrar votos, deseos y puntos de los ensayos, y sortear otra vez la prueba que se pierde |
| H | Ayuda |

También funciona un control remoto de presentaciones. El puntito abajo a la derecha indica que la Luna terminó de hablar.

## Antes de empezar

1. Conecta la computadora a la corriente, y al televisor y a la corneta si los hay.
2. Abre `/presentar` en Chrome. Si ya ensayaste, abre `/presentar?nueva` para estrenar sala.
   Al abrir baja todas las voces y fotos y prepara cada escena. Cuando la barra termina y aparece la función, ya no hace falta bajar nada más. Hazlo unos minutos antes y **no recargues** durante la función.
3. Pulsa **F** y prueba el volumen con la primera escena. El navegador no deja sonar nada hasta la primera tecla.
4. Escanea el QR con un teléfono y comprueba que tu luciérnaga aparece.
5. Vuelve al principio con **Inicio** (fn + ← en Mac).

## Si algo falla

- **Se cae internet:** la presentación sigue; solo se pausan los teléfonos, que se reconectan solos.
- **Nadie martilla el puente:** pulsa → y se termina solo.
- **La sala pierde una prueba del Heraldo:** pulsa → y se repite más fácil. Al tercer intento siempre pasan.
- **La carga dice que faltan archivos:** revisa el internet y pulsa Reintentar. Con «Empezar así», las voces que falten las dice el navegador.
- **Se recarga la página:** vuelve al mismo momento y a la misma sala.
- **Va lenta:** abre `/presentar?calidad=baja`.

## Sin Cloudflare, en el mismo Wi-Fi

`npm run dev`, y en la computadora abre `http://TU-IP:8787/presentar` (no `localhost`), para que el QR lleve una dirección que los teléfonos puedan abrir. La IP sale con `ipconfig getifaddr en0`.
