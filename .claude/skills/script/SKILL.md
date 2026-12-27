---
name: script
description: Write or change the narrator's script, the photos, messages, stops and polls. Use it before recording the voice.
---
# Script

Edit only `private/content.ts` (create it with `npm run private`). The shapes are in `src/content/types.ts`.

| What | Where | Limits |
|---|---|---|
| Lines of the cover, worlds, QR code, bridge, messages and ending | `SCRIPT['scene-n']` | 1 or 2 sentences per moment |
| Photos | `PHOTOS` | 1 to 12; `reveal: 'all'` or `'none'` |
| First messages | `MESSAGES` | 2 to 10, 40 letters at most |
| Stops of the journey | `MILESTONES` | 1 to 7, about 20 s each |
| Which scenes play and in what order | `ORDER` | `vote:id` for a poll, `game:…` for one of the Herald's challenges |
| The Herald's challenges | `SCRIPT['game-…']` | another voice; see `docs/phones.md` |
| Opening notice and credits | `SCRIPT['notice-n']`, `TEXTS.notices`, `SCRIPT['final-5']`, `TEXTS.credits` | optional |
| Vote | `POLLS` | about 25 s per poll; `answer: null` if it is not revealed |
| Title cards and labels | `TEXTS`, `TITLE` | |
| Characters | `COUPLE` | colors and hairstyle |

## How to write
- Do not make up facts. If a detail is missing, ask for it or leave the placeholder and say so.
- Write the story in the language of the audience; the names and comments in the file stay in English.
- The narrator is a character (in the example, the Moon): they speak to the room, short and warm. Exclamations where there is emotion, ellipses for the pauses.
- Every moment in which the room plays must say what to do with the phone.
- The order of the acts is `ORDER`, in `content.ts`. The moments of each scene and their ids are in `src/content/story.ts`: do not add ids to `SCRIPT` without adding the moment there.

## Before delivering
`npm run types` and `npm run timings` (about 12 letters per second). If it runs over, first remove a poll and then a stop. Show the whole script for approval before recording: re-recording costs credits.
