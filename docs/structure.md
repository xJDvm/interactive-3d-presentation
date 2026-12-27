# Structure: about 15 minutes

`npm run timings` calculates the duration with the current voices and games. The minutes below are a guide: the presenter moves forward by hand, so the night decides.

| Act | What is seen | What the room does | Approx. | Real detail it needs |
|---|---|---|---|---|
| Cover | The Moon wakes up and opens the book | Watch | 0:25 | Title |
| 1. Two worlds | Each one on their island | Watch | 0:30 | What each one's life was like before |
| QR code | The islands and the code | Join as a firefly | 1:00 | — |
| 2. The bridge | The bridge is built and they meet | Hammer, walk, send hearts | 1:00 | How they met |
| 3. The messages | Paper planes from rooftop to rooftop | Throw planes and light the string of bulbs | 1:00 | 2 to 10 short messages |
| First challenge | The Herald interrupts | Catch stars | 0:45 | — |
| 4. The tournament | A match, a fake ending and the Moon laughing | Hit the ball back, throw tomatoes | 1:30 | An anecdote with a twist |
| Intermission | Towers that grow with the votes | Vote | 0:30 | A question |
| Second challenge | The hung portraits | Draw the Herald and vote | 1:20 | — |
| 5. The memories | Photos on the clothesline | Reveal photos | 2:00 | Photos, captions and secrets |
| 6. The journey | The couple in a balloon, from stop to stop | Feed the flame and draw | 1:05 | 1 to 7 moments with a date |
| The dessert | The ice cream cart and the vote | Vote on a question with an answer | 0:40 | Question and answer |
| Last challenge and crown | The reflexes and the podium | Tap when it lights up | 1:10 | — |
| Last act | Lanterns, heart and farewell | Write a wish and raise the light | 2:00 | Closing line |

## Changing the script without redoing animations

The texts are in `example/content.ts` (or `private/content.ts`) and the order in `ORDER`, in that same file. What happens inside each scene is in `src/content/story.ts`.

- **Longer or shorter text:** the animation adjusts to the duration of the voice (`src/presentation/world/timing.ts`).
- **Splitting a line in two:** add another moment with the same `shot`. The animation goes on without restarting.
- **More or fewer stops, polls or messages:** edit `MILESTONES`, `POLLS` or `MESSAGES`. Each stop adds about 20 seconds and each poll about 25.
- **Figures for the stops:** heart, star, house, tree, plane, music, cake, beach and gift.

Then run `npm run voices` and `npm run timings`.

## If it gets long

The first thing that can go without breaking the story is one of the Herald's challenges (remove it from `ORDER`), then a poll and then a stop of the journey.
