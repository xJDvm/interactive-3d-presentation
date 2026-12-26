---
name: voz-narrador
description: Crear la voz del narrador, grabar el guion y repartirlo por momentos. Úsala para todo lo que sea audio.
---
# Voz del narrador

Los audios viven en `privado/public/voces/` (o `ejemplo/public/voces/`) con un `manifiesto.json`. La boca del personaje se mueve con el volumen, así que sirve cualquier voz. Hace falta `ffmpeg`.

## Ensayar gratis
`npm run voces` graba lo que falta o cambió; `npm run voces -- --revisar` solo lo dice. El motor se elige en `privado/voz.json` (o `herramientas/voz.json`): `edge`, `kokoro`, `qwen` o `piper`. Detalles en `docs/voces.md`.

## Voz definitiva con ElevenLabs
1. Con el guion aprobado, la persona crea la voz en ElevenLabs con **Voice Design**. Propón una descripción, por ejemplo: «Mujer joven, español latino neutro, cálida y cercana, como quien cuenta un cuento de noche; pausada, con sonrisa».
2. `npm run voz:texto` imprime el guion con `[long pause]` entre momentos. Entrégaselo tal cual.
3. Ella o él genera con el modelo Eleven v4 o v3, descarga el mp3 y lo pasa.
4. `npm run voz:cortar -- audio.mp3` lo corta, iguala el volumen y marca cada audio como `"fijo": true`.
5. Escucha los que la herramienta marque con ⚠ y prueba en `/presentar`.

Para rehacer solo algunas frases: `npm run voz:texto -- --solo final-1 final-3` y `npm run voz:cortar -- audio.mp3 --solo final-1 final-3`.

## Reglas
- No pidas claves ni contraseñas: el audio se genera en la web.
- Graba una sola vez. El plan gratis tiene cupo mensual y las repeticiones gastan; revisa sus condiciones de uso antes de publicar.
- Usa una voz creada o con permiso, no la imitación de una persona real sin su consentimiento.
- Si cambia un texto y no su audio, se oye la voz del navegador. `npm run voces` avisa de las grabaciones fijas desactualizadas.
