# Sixteen

Sixteen is a 1920×1080 video wall. One install is a **network**: the domain that hosts stations. The first network is meant to be [tv.unites.us](https://tv.unites.us), a YunoHost server dedicated to this app.

| Term | What it is | First install |
| --- | --- | --- |
| Network | The domain and the files under its data directory | `tv.unites.us` |
| Station | A wall of channel tiles. One tile per channel. Clicking a tile opens that channel. | `/1980` — Sixteen Flashback, 1982–1988 Saturday morning |
| Channel | One wall of playlists, in the existing 16-cell layout | `/1980/retro-flashback` — Retro Flashback, TV theme songs in the center |

Visitors watch. Only an admin can create or edit a station, a channel, or a `/tv/<hash>` wall.

## Routes

| URL | What you get |
| --- | --- |
| `/` | The original scratch wall. It still starts from the built-in sample and, in that browser only, `localStorage`. It does not read the network files. Visitors cannot edit it or publish it. |
| `/1980` | Station **1980**. Canonical, lowercase, no trailing slash. |
| `/1980s` | Permanent redirect (`301`) to `/1980`. Upper case (`/1980S`) does the same. |
| `/1980/retro-flashback` | Channel **Retro Flashback**. |
| `/1980/` and `/1980/retro-flashback/` | Permanent redirect to the path without the slash. |
| `/tv/<hash>` | A wall saved in SQLite, same as before. Reading is public. Creating or changing one requires an admin. The old per-browser edit key is not enough. |
| `/admin` | Site style, when this is not a YunoHost install. On YunoHost the page is limited to the admins group; style itself stays in the config panel. |

Slugs are lowercase letters, digits, and single hyphens. These segments are reserved and are never stations: `tv`, `admin`, `api`, `assets`, `fonts`, `__grok`.

Unknown station or channel addresses show a not-found page. A broken JSON file shows the parse error and the process keeps running.

A channel is only served under a station that lists it. The same channel file can be listed on more than one station.

### Station tiles

The station uses the same 11-slot wall. Slots fill in this order: center (cell 6), then 1, 2, 3, 4, 13, 14, 15, 16, then the two side frames. The first channel is the center tile. Further channels fill the remaining slots. A 12th channel is kept in the file and named in the guide, but it does not get a tile.

Tiles are posters (the channel title and its featured cell). They are not live players. The channel file has `preview`: `"poster"` today, `"live"` reserved for later. An optional `poster` URL is used as the still image when it is an `http` or `https` link.

## Config files

The running config is JSON in the YunoHost `data_dir` (locally, `data/sixteen/`, or `$SIXTEEN_DATA_DIR`):

```text
network.json
stations/<slug>.json
channels/<slug>.json
```

Install copies `config/seed/` into that directory **only if `network.json` is absent**. Upgrade does not copy it again, and the app does not replace a file that is already there. Backup and restore already include all of `data_dir`, so these files come back with the rest of the app data.

Edit a file on the server and reload. No rebuild.

### `network.json`

```json
{
  "version": 1,
  "name": "Sixteen",
  "defaultStation": "1980",
  "stations": ["1980"],
  "aliases": { "1980s": "1980" }
}
```

`aliases` are extra paths that permanently redirect to a station. `1980s` → `1980` is also how the first station is wired.

### `stations/1980.json`

```json
{
  "version": 1,
  "slug": "1980",
  "title": "Sixteen Flashback",
  "subtitle": "1982 – 1988 · Saturday Morning",
  "description": "A Saturday-morning station for 1982–1988.",
  "theme": "retro-1980s",
  "channels": ["retro-flashback"]
}
```

`theme` is `retro-1980s` or `default`. Anything else is treated as `default`, so another station can look like the plain dark wall. A channel uses its own `theme` when that is set, and otherwise the station theme.

### `channels/retro-flashback.json`

This is the existing wall import (version 1, `name`, `cells`) plus channel fields:

| Field | Meaning |
| --- | --- |
| `slug` | URL segment. `retro-flashback` for “Retro Flashback”. |
| `title`, `description` | Shown on the tile and the page title. |
| `theme` | `retro-1980s` or `default`. |
| `featured` | Cell id used as the station poster. The seed uses `6` (TV Theme Songs). |
| `poster` | Optional image URL for the tile. |
| `preview` | `poster` now. `live` is stored and not played. |
| `cells` | The wall. Same cell ids as the rest of Sixteen: 1, 2, 3, 4, 5, 6, 8, 13, 14, 15, 16. |

Cell 6 in the seed is the YouTube playlist **TV Theme Songs**. On a retro channel the app draws the left cell (the remote) and the right cell (the channel guide) itself, from the video cell labels. The HTML stored on cells 5 and 8 is not shown there, which keeps those two panels the same on every install even when an older file still has the previous markup. A visitor's `localStorage` is not applied on a station or channel URL.

The seeded channel is the attached import. An admin save writes back to this file and keeps any extra keys already in it.

## Themes

`retro-1980s` is the Saturday-morning palette (cream, gold, orange, rust, dark brown) and the self-hosted fonts Righteous, VT323, and Fredoka (SIL Open Font License, `/fonts/*.woff2`). A retro page does not request Google fonts. The wall is the 4×4 grid itself: it fills the browser window at any size and in fullscreen. There is no television cabinet, carpet, or background image.

`default` is the original dark wall, letterboxed to 16:9.

## Audio

Every video starts muted and playing, because browsers only allow autoplay while muted. Each YouTube player keeps its own control bar, including volume. The left panel is a remote: **Unmute** / **Mute** sends that command to every player, and the red power button **Stop** / **Start** pauses or plays every player, through the YouTube IFrame API (`enablejsapi=1`). A direct video file on the wall gets the same commands.

## Admin

Visitors get read-only pages. The edit, import, export, reset, and save controls stay hidden. `POST` to the old save API returns 401.

Two ways in, on purpose:

1. **YunoHost SSO (primary).** The package adds a permission `admin` on `/api/admin` (and `/admin`) for the **admins** group, with `auth_header` and `protected`. SSOwat blocks everyone else before Node runs, and it passes `Ynh-User` only after that check. The service sets `SIXTEEN_TRUST_SSO=1`. The app trusts that header only on `/api/admin`, not on public pages, because a normal signed-in user also gets `Ynh-User` on `/`. A client cannot forge the header: SSOwat strips it.

2. **Shared admin secret (fallback).** The config panel field **Admin secret** (Applications → Sixteen → Access) is written to `SIXTEEN_ADMIN_SECRET`. The wall's key icon sends it as `Authorization: Bearer …` for that browser session. Install generates one if the setting has never been saved. Clearing it leaves portal sign-in as the only way in.

The secret exists because the public save path is a TanStack server function, not a URL SSOwat can lock without also locking public reads. Writes from the UI go to `/api/admin`, which SSOwat does lock. The secret covers a browser that is not signed in to the portal, and local development where SSOwat is not running.

Signing in to the portal as an admin is enough. You do not have to type the secret. The secret is the spare key.

## Install

```bash
sudo yunohost app install https://github.com/wearenh/sixteen_ynh --debug
```

Use the domain root (`path /`) on `tv.unites.us`. A subpath would prefix every station URL.

The first install runs `npm ci` and `npm run build` on the server. That needs about **1.5 GB of RAM** free during the build (`ram.build = 1500M` in the manifest). A 2 GB machine is the comfortable size; a 1 GB VPS needs swap or the build will be killed.

Node 22 is installed by the package. After install, `/1980` and `/1980/retro-flashback` serve the seed. Changing the JSON does not need a rebuild. Upgrading the package leaves those files in place.

The YunoHost service sets `VITE_GROK_EXTENSIONS=0`. That stops the app-builder script which draws the “Created with Grok / Remix” badge and calls `/remix-eligibility`. The injector stays in the source so an app-builder preview can still use it. The packaged service does not load it.

## Development

```bash
npm test
npm run dev
```

`SIXTEEN_DATA_DIR` chooses the config directory. If `network.json` is missing there, the app copies `config/seed/` once. `SIXTEEN_ADMIN_SECRET` is the local admin secret. Leave `SIXTEEN_TRUST_SSO` unset so a fake `Ynh-User` header is ignored.
