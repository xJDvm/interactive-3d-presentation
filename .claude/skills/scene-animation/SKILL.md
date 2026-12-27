---
name: scene-animation
description: Change the 3D animation, cameras or colors, or add moments. Use it when what changes is what is seen.
---
# Animation by scenes

It is not a video: each scene is drawn live from the current moment and the time, so it is possible to move forward, go back and jump.

| I want to change | File |
|---|---|
| Order of scenes and moments | `src/content/story.ts` |
| Camera and position of the narrator | `takeFor()` in `src/presentation/main.ts` |
| Skies and lights | `PALETTES` in `world/sky.ts`, `skyOf()` and `LAMPS` in `main.ts` |
| Stage sets | `world/worlds.ts`, `planes.ts`, `balloon.ts` |
| Characters | `world/person.ts`, `world/moon.ts` |
| What each phone does | `src/phone/`, type `View` in `src/shared/protocol.ts` |
| Interface texts | `src/content/ui-text.ts` |

## Rules
- Sync with the voice using `timing` (`world/timing.ts`): `timing.at(0.5)` is the second at which the line is halfway through. Do not use fixed seconds.
- Everything has to look right when entering a moment directly: compute the state from `(moment, tm)`, without accumulating steps.
- To split a line without restarting the animation, both moments carry the same `shot`.
- Little text on screen. The phones do not steal the show from the big screen.
- Code, comments and file names in English; only what the audience reads or hears is in the language of the story.

## Testing
`/present?at=journey-2` opens that moment. With `?manual`, `window.__pres` lets you move the clock (`goTo`, `advance`, `draw`) to take screenshots. Finish with `npm run build` and, with `npm run dev` open, `npm run test:room`.
