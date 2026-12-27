# Architecture

```
docs/                    documentation
example/                 sample content: content.ts and public/ (photos, voices)
private/                 your version, ignored by git; same shape as example/
.claude/skills/          guides for Claude
src/content/             order of the story, shapes of the content and interface texts
src/presentation/        the computer: Three.js, voice, music and keyboard
src/presentation/world/  characters, scenes, sky
src/phone/               the page the QR code opens
src/server/              Worker and Durable Object that connect everything
src/shared/              common messages and connection
tools/                   generate voices, test the server
```

- **One room per code.** Each room is a Durable Object with WebSockets. It keeps the current moment, the people, the votes and the wishes, and deletes itself after 48 hours.
- **The computer is in charge.** The first one to open the room keeps the key; no phone can move the story forward.
- **Scenes without stored steps.** Each scene is drawn from the current moment and the time spent in it, so it is possible to go back or jump.
- **A single night with light.** The colors of each scene are in `PALETTES` (`world/sky.ts`): blue fill, cream light coming from the side where the Moon is, and up to two warm lamps per scene (`LAMPS` in `main.ts`). The phones use the same tones in `src/phone/styles.css`.
- **Counter.** At the top left, "4 de 19" and a little moon that fills up. It counts the moments of `story.ts`, so it adjusts by itself.
- **Adding a moment:** add it in `story.ts`. If it carries the `shot` of another one, it uses its animation; if it is a new shot, give it a camera in `takeFor()` in `src/presentation/main.ts`. More in [structure.md](structure.md).

## Checking

`npm run types` checks the types. With `npm run dev` open, `npm run test:room` exercises the server with several simulated phones.

## Deploying to Cloudflare

A free Cloudflare account is enough, with one token per project.

**By hand**, from a computer with an open Wrangler session (`npx wrangler login`):

```bash
npm install && npm run deploy
```

`private/` does not travel with git: it has to be on the computer that deploys. If it is missing, `deploy` stops; `PUBLISH_EXAMPLE=1` publishes the example on purpose.

**Automatic** (it always publishes the example, because GitHub does not have `private/`), on every push to `main` (`.github/workflows/deploy.yml`). It is off until you set up in GitHub:

1. Secrets `CLOUDFLARE_API_TOKEN` (permissions Workers Scripts:Edit and Account Settings:Read) and `CLOUDFLARE_ACCOUNT_ID`.
2. Variable `DEPLOY_ENABLED` with the value `true`.

### Cost

It is made for the free plan: 100,000 daily requests, unlimited static files and Durable Objects with SQLite. It uses no databases, R2 or anything paid. A night with about 12 people spends a tiny fraction. On the free plan, once the limit is passed the service stops until the next day (midnight UTC).

The photos stay at a public address, without a password although hidden from search engines: anyone with the link can see them.

## Preload

`src/presentation/preload.ts` runs before the first scene is shown:

1. It downloads voices and photos with retries and keeps them in memory (`src/shared/assets.ts`). The voices are left decoded. Every photo is requested with `asset(src)`, which returns the in-memory copy.
2. It draws every world once with everything in view. Without this, the graphics card prepares each scene as it enters and there is a noticeable stutter.

A texture assembled asynchronously in a new world has to be added to `pendingTextures` so the preload waits for it. Whatever is created during the show (fireflies, lanterns, reactions) needs a sample in the "Warm up before starting" block of `main.ts`.

With every view the phones receive the `preload` list with the photo they are going to wipe clean, and they store it on joining.

## Delay between screen and phones

- **Taps:** the first one goes out instantly; those that follow quickly are grouped every 70 ms (`batcher` in `src/phone/main.ts`). The firefly's position is sent every 48 ms.
- **Server:** what is seen live is broadcast first and saved afterwards, without waiting for the disk (`NOW` in `src/server/room.ts`).
- **Hung Wi-Fi:** if the server misses two signals in a row, one every 3 s, another connection is opened.
- **Phone:** all the screens and drawings come in the first file, and the photo to wipe is downloaded and drawn on joining.
