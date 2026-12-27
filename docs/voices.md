# Voices

The Moon speaks with files from `example/public/voices/`. Her mouth moves with the real volume of the audio, so **any voice works**.

The final voice is created in ElevenLabs with Voice Design. If `private/` exists, the audio files and `voice.json` are read from there.

## Recording the script with the final voice

Everything is recorded in a single audio file and the tool splits it among the moments.

1. `npm run voice:text` prints the whole script, with a long pause between moments.
2. In ElevenLabs, Text to Speech: your voice, model Eleven v4 (or v3), paste the text, generate and download.
3. `npm run voice:cut -- audio.mp3` cuts the audio, evens out the volume and leaves it in `example/public/voices/`. It warns if a cut seems shifted.

If some lines change later, add `-- --only final-1 final-3` to step 1 and `--only final-1 final-3` to step 3 to redo just those. The free plan gives 10,000 credits a month and retakes spend them too.

The audio files are marked with `"fixed": true` and the rehearsal voice never overwrites them.

## Rehearsal voice

For trying texts without spending credits. The voice lives in `tools/voice.json`.

```bash
npm run voices                         # records what is missing or changed
npm run voices -- --check              # says what is missing, without recording
npm run voices -- --only final-3       # repeats one moment
```

It needs `ffmpeg`, `node` (with `npm ci` done) and the Python package of the chosen engine.

## Engines

All of them are free and need no account.

| `engine` | Package | Where it runs | What to put in `voice` |
|---|---|---|---|
| `edge` | `pip install edge-tts` | Online. It uses Microsoft Edge's read-aloud service with an unofficial tool: the text travels to Microsoft and it could stop working. | `es-VE-PaolaNeural`, `es-CO-SalomeNeural`, `es-MX-DaliaNeural` |
| `kokoro` | `pip install kokoro-onnx soundfile` | On any computer. The model (about 350 MB) downloads itself the first time, from [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0). | `ef_dora`, or a blend: `{"ef_dora": 0.6, "af_heart": 0.4}` |
| `qwen` | `pip install mlx-audio soundfile` | Only on a Mac with Apple Silicon. It copies the audio in `sample`; it also requires `model` and `sample_text`. | not used |
| `piper` | `pip install piper-tts` | On any computer. | the model file inside `voice-models/` |

**Two characters:** `others` holds the voice of the moments whose id starts a certain way. The example uses `"game-"` for the Herald; whatever is not set there is taken from the main voice.

`speed` works in `edge`, `kokoro` and `piper` (1 is normal). `filter` is the final ffmpeg touch: a bit of air, as if at night.

## Adding an audio file by hand

Save it as `example/public/voices/<id>.mp3` and, in `example/public/voices/manifest.json`, give that moment the exact text and `"fixed": true`.

## Making it sound alive

One or two sentences per moment, exclamation marks where there is emotion, and ellipses for the pauses.

If the text changed and its audio was not redone, the presentation uses the browser's Spanish voice, so it never says something different from what is written.
