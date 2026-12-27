# Interactive 3D presentation

A story told in 3D in the browser: an animated narrator speaks with its own voice, the presenter moves forward with the keyboard and, from a QR code, every guest takes part with their phone in real time.

On the phones people play, draw, vote and throw things at the screen. A second character, the Herald, interrupts the tale with challenges for points and crowns whoever wins.

It started as the slide show of a sleepover. The included content is a made-up example. The code is in English; the example story, its voices and the on-screen texts are in Spanish.

**Built with** TypeScript, Three.js, Vite and Cloudflare Workers with Durable Objects (WebSockets). The music and sound effects are generated in the browser.

## Getting started

```bash
npm ci
npm run dev        # open http://localhost:8787/present
```

## Make your own

```bash
npm run private    # copies the example to private/, which git ignores
```

With [Claude Code](https://claude.com/claude-code), ask "I want to make my presentation": the skills in the [catalog](.claude/skills/README.md) guide the script, the voice and the animation.

## What is inside

| Folder | What it is |
|---|---|
| `src/` | The engine: presentation, phones and server |
| `example/` | Sample content: texts, photos and voice |
| `private/` | Your story. It is never pushed; if it exists, it replaces the example |
| `.claude/skills/` | Guides for Claude |
| `tools/` | Voice, timings, tests and export |
| `docs/` | How it works |

Only your content is duplicated, in `private/`; there is a single engine. The interface texts are in `src/content/ui-text.ts`.

## Documentation

[Architecture](docs/architecture.md) · [Presenting](docs/presenting.md) · [Structure and timings](docs/structure.md) · [Phones](docs/phones.md) · [Voices](docs/voices.md) · [Sounds](docs/sounds.md) · [Publishing to a portfolio](docs/portfolio.md)
