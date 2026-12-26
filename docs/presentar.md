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
| Mayús + X | Borrar votos y deseos de los ensayos |
| H | Ayuda |

También funciona un control remoto de presentaciones. El puntito abajo a la derecha indica que la Luna terminó de hablar.

## Antes de empezar

1. Conecta la computadora a la corriente, y al televisor y a la corneta si los hay.
2. Abre `/presentar` en Chrome. Si ya ensayaste, abre `/presentar?nueva` para estrenar sala.
3. Pulsa **F** y prueba el volumen con la primera escena. El navegador no deja sonar nada hasta la primera tecla.
4. Escanea el QR con un teléfono y comprueba que tu luciérnaga aparece.
5. Vuelve al principio con **Inicio** (fn + ← en Mac).

## Si algo falla

- **Se cae internet:** la presentación sigue; solo se pausan los teléfonos, que se reconectan solos.
- **Nadie martilla el puente:** pulsa → y se termina solo.
- **Se recarga la página:** vuelve al mismo momento y a la misma sala.
- **Va lenta:** abre `/presentar?calidad=baja`.

## Sin Cloudflare, en el mismo Wi-Fi

`npm run dev`, y en la computadora abre `http://TU-IP:8787/presentar` (no `localhost`), para que el QR lleve una dirección que los teléfonos puedan abrir. La IP sale con `ipconfig getifaddr en0`.
