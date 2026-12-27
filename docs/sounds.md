# Sounds and permissions

## Sounds

All the effects are in `src/shared/effects.ts`. They are generated on the spot, without files or copyrighted music, and use the same scale as the music box so many phones together never sound out of tune.

| Action | How it sounds |
|---|---|
| Moving the firefly | A buzz that rises with the height and grows with the speed. Each color has its own note |
| Tapping it or shaking the phone | A little hop with the note of its color |
| Hammering | Wood and metal, higher the deeper the nail goes; at the end, the plank flies off |
| Little steps | Left and right foot differ; sometimes the wood creaks |
| Heart, star, laugh | A beat, a rising sparkle and a "ha, ha, ha" |
| Voting | One note per option; on closing, it sounds different if you got it right |
| Releasing the lantern | Hot air and bells drifting away |

The computer plays the same, softer and with a limit on repetitions. While the Moon speaks, all the effects turn down.

## Music and suspense

The computer composes the soundtrack while it plays (`src/presentation/soundtrack.ts`): 14 themes, without files or copyrighted songs. A single melody returns changed in almost every scene.

- `themeFor` says what plays in each moment and `stingFor` which effect opens it: drumroll before the answer, record scratch, impact, trombone when the room gets it wrong.
- When the Moon speaks, the music drops to less than a third and returns when the line ends.
- The **M** key removes the music and leaves the effects.

## Permissions

After the name, a single button prepares the phone (`src/phone/setup.ts`):

- **Sound.** It opens no prompt, but the browser requires a tap.
- **Screen awake.** It does not ask either. It can fail with battery saving on.
- **Motion.** On iPhone it opens a permission prompt. It is used to shake the phone.

Camera, microphone, location and notifications are never requested because nothing uses them. Whoever denies something can still take part in everything.

Motion only works with `https`, so it does not show as active in the local Wi-Fi test.
