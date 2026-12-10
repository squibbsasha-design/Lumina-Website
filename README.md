# Lumina — Genshin Impact Database

A Project Amber–style reference site for Genshin Impact, built with **Vue 3 +
Vite + Tailwind CSS**. Data is parsed from the raw 6.7 client files
(`ExcelBinOutput` + `TextMap`) by a Node pipeline.

Pink + pastel "cute" theme. Character rarity stars render as ★ (gold/purple).

## Quick start

Double-click **`start.bat`** — it starts the dev server and opens the site.

Or manually:

```bash
npm install
npm run data      # parse game files -> src/data/*.json + public/data/
npm run dev       # start dev server (http://localhost:5173)
```

The pipeline reads from the LunaGC resources folder by default; point it
elsewhere with `AMBER_RESOURCES="C:\path\to\resources" npm run data`.

## Layout

```
scripts/parse-data.mjs   # data pipeline (game files -> src/data/*.json)
src/data/                # generated site data (characters.json, ...)
src/views/               # Home, Characters, Weapons, Artifacts, Materials
src/router/              # vue-router routes
```

## Accounts and the game connection

The **Add** buttons and **Server Controls** act on your own character in a Lumina 7.0 server. They need the
**Lumina plugin** (`LuminaBackend.jar`, source in the `lumina-plugin/` folder of the
[Lumina 7.0 server repo](https://github.com/squibbsasha-design/Lumina)) in the server's `plugins/` folder.

- **A website account is a game account** - same username and password. *Create account* on the site makes
  the game account; log into the game with it once and the character is created.
- Existing game accounts sign in with their game password (it is set on the first game login).
- The server decides which character a request acts on from the sign-in; a UID sent by the browser is ignored.
  Only admin accounts (permission `*` or `lumina.admin`) can target another UID, list players, mail other
  players or move characters between accounts.
- Wrong passwords lock that username for a minute after 5 tries; sign-ups are limited to 20 per hour.
- Sessions live in the server's memory, so restarting the server signs everyone out.

The site reaches the server through the Vite proxy (`/lumina` -> `https://127.0.0.1:443`), so run it on the
same machine as the game server.

## Roadmap

- [x] Scaffold: Vue 3 + Vite + Tailwind + router
- [x] Characters: element, base stats, talents (level scaling 1–15), passives, constellations, ascension — full detail pages + splash art
- [x] Weapons: base ATK, sub-stat, refinement R1–R5, ascension
- [x] Artifacts: sets, 2/4-piece bonuses, pieces
- [x] Materials: full list with search + type filter
- [x] Search + filters on characters & weapons
- [ ] Character builds/recommendations
- [ ] Localization (17 TextMap languages)

