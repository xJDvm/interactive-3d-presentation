---
name: create-my-presentation
description: Start your own presentation from the example. Use it when someone wants to tell their story with this project.
---
# Create my presentation

## How it is put together
- `src/`: the engine. It holds no texts of the story.
- `example/`: made-up content, for testing and for showing.
- `private/`: the real story. Git ignores it. If `private/content.ts` exists, it replaces the example when building, recording the voice and deploying.

## Steps
1. `npm ci` and `npm run private` (copies the example to `private/`; it never overwrites an existing one).
2. Ask only what is needed: who they are, who will listen, about 6 to 10 memories and how long it should last.
3. Script with the `script` skill. The photos go in `private/public/photos/`.
4. Voice with the `narrator-voice` skill.
5. `npm run dev`, open `http://localhost:8787/present` and go through everything with the arrow keys.
6. `npm run deploy` (Cloudflare, with `npx wrangler login` done). First change `name` in `wrangler.jsonc`.

## Careful
- Nothing from `private/` is copied to `example/`, to `docs/` or to a commit.
- `private/` only exists on that computer: make a backup. A new clone or a deployment from GitHub does not have it.
- Everything published stays at an address without a password.
