# Voces

La Luna habla con archivos de `ejemplo/public/voces/`. Su boca se mueve con el volumen real del audio, así que **cualquier voz funciona**.

La voz definitiva se crea en ElevenLabs con Voice Design. Si existe `privado/`, los audios y `voz.json` se leen de ahí.

## Grabar el guion con la voz definitiva

Se graba todo en un solo audio y la herramienta lo reparte entre los momentos.

1. `npm run voz:texto` escribe el guion completo, con una pausa larga entre momentos.
2. En ElevenLabs, Text to Speech: tu voz, modelo Eleven v4 (o v3), pegar el texto, generar y descargar.
3. `npm run voz:cortar -- audio.mp3` corta el audio, iguala el volumen y lo deja en `ejemplo/public/voces/`. Avisa si algún corte parece corrido.

Si después cambian algunas frases, agrega `-- --solo final-1 final-3` al paso 1 y `--solo final-1 final-3` al paso 3 para rehacer solo esas. El plan gratis da 10.000 créditos al mes y las repeticiones también gastan.

Los audios quedan marcados con `"fijo": true` y la voz de ensayo nunca los pisa.

## Voz de ensayo

Para probar textos sin gastar créditos. La voz vive en `herramientas/voz.json`.

```bash
npm run voces                          # graba lo que falta o cambió
npm run voces -- --revisar             # dice qué falta, sin grabar
npm run voces -- --solo final-3        # repite un momento
```

Hacen falta `ffmpeg`, `node` (con `npm ci` hecho) y el paquete de Python del motor elegido.

## Motores

Todos son gratis y sin cuenta.

| `motor` | Paquete | Dónde corre | Qué poner en `voz` |
|---|---|---|---|
| `edge` | `pip install edge-tts` | En línea. Usa el servicio de lectura de Microsoft Edge con una herramienta no oficial: el texto viaja a Microsoft y podría dejar de funcionar. | `es-VE-PaolaNeural`, `es-CO-SalomeNeural`, `es-MX-DaliaNeural` |
| `kokoro` | `pip install kokoro-onnx soundfile` | En cualquier computadora. El modelo (unos 350 MB) se baja solo la primera vez, de [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). | `ef_dora`, o una mezcla: `{"ef_dora": 0.6, "af_heart": 0.4}` |
| `qwen` | `pip install mlx-audio soundfile` | Solo en Mac con Apple Silicon. Copia el audio de `muestra`; pide también `modelo` y `texto_muestra`. | no se usa |
| `piper` | `pip install piper-tts` | En cualquier computadora. | el archivo del modelo dentro de `modelos-voz/` |

**Dos personajes:** en `otras` va la voz de los momentos cuyo id empieza de cierta forma. El ejemplo usa `"juego-"` para el Heraldo; lo que no se ponga ahí se toma de la voz principal.

`velocidad` funciona en `edge`, `kokoro` y `piper` (1 es normal). `filtro` es el toque final de ffmpeg: un poco de aire, como de noche.

## Poner un audio a mano

Guárdalo como `ejemplo/public/voces/<id>.mp3` y, en `ejemplo/public/voces/manifiesto.json`, pon en ese momento el texto exacto y `"fijo": true`.

## Que suene viva

Una o dos frases por momento, signos de exclamación donde haya emoción, y puntos suspensivos para las pausas.

Si el texto cambió y su audio no se rehízo, la presentación usa la voz en español del navegador, para no decir algo distinto a lo escrito.
