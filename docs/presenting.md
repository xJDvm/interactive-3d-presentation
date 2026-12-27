# The night of the presentation

## Keys

| Key | What it does |
|---|---|
| → or space | Next moment |
| ← | Previous moment |
| R | Repeat the voice |
| S | Subtitles |
| M | Music |
| Q | Show or hide the QR code |
| F | Full screen |
| Shift + Z | Back to the start with the phones, without erasing points or votes |
| Shift + X | Erase votes, wishes and points from rehearsals, and draw again which challenge gets lost |
| H | Help |

A presentation remote works too. The little dot at the bottom right means the Moon finished speaking.

## Before starting

1. Plug the computer in, and connect it to the TV and the speaker if there are any.
2. Open `/present` in Chrome. If you already rehearsed, open `/present?new` for a fresh room.
   On opening, it downloads all the voices and photos and prepares each scene. When the bar finishes and the show appears, nothing else needs downloading. Do it a few minutes earlier and **do not reload** during the show.
3. Press **F** and test the volume with the first scene. The browser does not let anything play until the first key.
4. Scan the QR code with a phone and check that your firefly appears.
5. Go back to the beginning with **Home** (fn + ← on a Mac).

## If something goes wrong

- **The internet goes down:** the presentation goes on; only the phones pause, and they reconnect by themselves.
- **Nobody hammers the bridge:** press → and it finishes by itself.
- **The room loses one of the Herald's challenges:** press → and it repeats, easier. On the third attempt they always pass.
- **The loading screen says files are missing:** check the internet and press "Reintentar" (retry). With "Empezar así" (start anyway), the browser speaks the missing voices.
- **The page reloads:** it returns to the same moment and the same room.
- **It is slow:** open `/present?quality=low`.

## Without Cloudflare, on the same Wi-Fi

`npm run dev`, and on the computer open `http://YOUR-IP:8787/present` (not `localhost`), so the QR code carries an address the phones can open. Get the IP with `ipconfig getifaddr en0`.
