# What happens on the phones

The idea: the phone does not repeat the big screen, it is **a piece of the same world in your hand**. The background changes hour along with the story, and what you do on it is seen up there.

| Moment | On the phone | On the big screen |
|---|---|---|
| QR code | You choose a name and a color and become a firefly. You drag it with your finger; if you tap it, it hops | Your firefly flies in with your name and moves with you |
| The bridge | You hammer nails; each finished plank flies off upwards | The planks appear and everyone builds the bridge |
| Padel, gym | You tap to the beat; if you slack off, it warns "¡Se congela!" (it is freezing) | If nobody taps, everything freezes in slow motion. One bar per person shows who is helping |
| The walk | One foot and then the other: each tap is a small step | The couple walks along the bridge until they meet |
| Scenes to watch | You drag your firefly and throw that scene's reaction: tomatoes, balls, notes, ice cream… | They come out of your firefly |
| The fake ending | You send broken hearts | They rise with your name over "Fin", break and fall |
| Complaining to the Moon | You throw tomatoes | They fly with your name, hit the Moon, stick for a moment and vanish |
| The drawings | You draw with your firefly's trail, with 12 colors, three thicknesses, eraser and undo, and send it | The drawing floats in the scene just like on your phone, with your name |
| The messages | You swipe a paper plane up | It crosses with your name from one rooftop to the other and lights a bulb of the string |
| The memories | The photo arrives covered in fog and each person gets **one tile**: you wipe it with your finger, it sounds like rubbed glass and you see below how the others are doing. When everyone finishes, each person gets a different **secret** | The fog clears live, with each person's name on their tile and their firefly following the finger |
| The journey | You keep your finger on the flame | The balloon rises towards the star while there are fingers down; if they let go, it sinks |
| The vote | You take your firefly to one of the sides; you can switch until it closes | The towers grow live |
| The wish | You write on a paper lantern and swipe it up: it leaves your phone | It appears in the sky with your wish |
| The lights | **Encender** (light up) button: the screen becomes a light and asks you to raise the phone towards the couple | Each light rises to the sky and lights its part of the heart; a sign counts how many are on |
| The end | The light stays on: good night | The complete heart with everyone's name |

## So they do not steal the show

- **While the Moon speaks, the phones stay almost dark** with "Mira la pantalla grande" (look at the big screen). When the line ends they light up with that moment's interaction.
- The fireflies are dragged with a finger while waiting and while the phone is dark. They have a short range around their spot and, if you release them, they return by themselves.
- **Effort is measured per connected person.** With five, almost everyone is needed; testing alone, one is enough.
- No interaction blocks the story: → completes everything, and the walk moves on by itself if nobody taps.

Whoever joins late or loses the signal lands directly in the current moment and keeps their name, their vote and their wish.

On iPhone web pages cannot make the phone vibrate; on Android they can.

## The Herald's challenges

A crowned shooting star interrupts the story and makes everyone compete. They are enabled by putting `game:bridge`, `game:stars`, `game:portrait`, `game:reflexes` and `game:podium` in `ORDER`, with their lines in `SCRIPT`.

| Challenge | On the phone | How to win |
|---|---|---|
| Bridge | You nail planks against the clock | Most planks |
| Stars | You take your firefly to the golden ones; the red ones subtract | Most stars |
| Portrait | You draw the Herald and then take your firefly to the portrait you like best; they are in the same place as on the big screen, where it is seen flying and perching. Nobody votes for their own, unless they are alone in the room | Most votes: they are counted live over each portrait and the winner wears a crown |
| Reflexes | You tap only when it lights up | The fastest |

- Each of the Herald's challenges hands out up to 100 points. With the Moon, getting a poll right is worth 20 and taking part in an activity up to 5: one point per tap or throw, or all 5 for a drawing. What happens after the podium no longer scores. The podium crowns whoever adds up the most. At the end the grand total is shown; if there is a tie, the crown is shared.
- In the portrait, drawing is worth 1 and each vote 2; whoever gathers the most takes the 100 and the rest, their share.
- Whoever played and has a sleeping phone at the end still counts for the crown.
- **The Herald's entrance** (`INTERRUPTION` in `src/presentation/world/herald.ts`): the music is cut, his voice is heard in the dark, he lands in the center and then goes to his corner. It only happens when he was not already on screen.
- **Subtitles** (`src/presentation/subtitles.ts`): they come out word by word. They use `words` from the voice manifest (the second at which each one starts); if missing, they are distributed by letters.
- Bridge, stars and reflexes ask each person for a small share. Whoever is well ahead covers the others a little, but if someone does not help at all, the room loses. The screen says who is missing.
- If they lose, "the tale is over" and → repeats the challenge. The second attempt asks for half and the third always passes, so the story does not get stuck.
- One of those three challenges, at random, is always lost the first time, so the defeat scene gets seen; the repeat is normal. If the room already lost another one on its own, it is not needed and does not happen.
- The rules are in `src/presentation/games.ts`.

## The photo everyone cleans

- It is enabled per photo with `reveal: 'all'` in the content file; with `'none'` the photo is shown right away.
- The tiles are handed out according to how many people are connected when the photo starts. Latecomers help on one that is missing; if someone leaves, another person who already finished gets theirs.
- If someone is missing, → finishes cleaning the photo and the next → moves forward. Without guests it clears by itself.
- The computer decides the distribution and what is ready (`src/presentation/reveal.ts`); the server only forwards the strokes.
