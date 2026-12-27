---
name: narrator-voice
description: Create the narrator's voice, record the script and split it by moments. Use it for anything related to audio.
---
# Narrator's voice

The audio files live in `private/public/voices/` (or `example/public/voices/`) with a `manifest.json`. The character's mouth moves with the volume, so any voice works. It needs `ffmpeg`.

## Rehearsing for free
`npm run voices` records what is missing or changed; `npm run voices -- --check` only reports it. The engine is chosen in `private/voice.json` (or `tools/voice.json`): `edge`, `kokoro`, `qwen` or `piper`. Details in `docs/voices.md`.

## Final voice with ElevenLabs
1. With the script approved, the person creates the voice in ElevenLabs with **Voice Design**. Suggest a description, for example: "Young woman, neutral Latin American Spanish, warm and close, like someone telling a bedtime story; unhurried, with a smile".
2. `npm run voice:text` prints the script with `[long pause]` between moments. Hand it over as is.
3. The person generates it with the Eleven v4 or v3 model, downloads the mp3 and passes it on.
4. `npm run voice:cut -- audio.mp3` cuts it, evens out the volume and marks each audio file as `"fixed": true`.
5. Listen to the ones the tool marks with ⚠ and test in `/present`.

To redo only some lines: `npm run voice:text -- --only final-1 final-3` and `npm run voice:cut -- audio.mp3 --only final-1 final-3`.

## Rules
- Do not ask for keys or passwords: the audio is generated on the website.
- Record only once. The free plan has a monthly quota and retakes spend it; check its terms of use before publishing.
- Use a voice you created or have permission to use, not an imitation of a real person without their consent.
- If a text changes and its audio does not, the browser's voice is heard. `npm run voices` warns about outdated fixed recordings.
