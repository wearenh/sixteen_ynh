# Sixteen on YunoHost

Install from this git repository:

```bash
sudo yunohost app install https://github.com/wearenh/sixteen_ynh --debug
```

Use path `/` on the domain that should serve the wall. A saved wall is then:

```text
https://mydomain.tv/tv/<hash>
```

If you install the app at `/tv` instead, station URLs become `/tv/1980` and a saved wall becomes `/tv/tv/<hash>`. Leave the path at `/` when the domain is dedicated to Sixteen.

The first install seeds `network.json`, `stations/1980.json`, and `channels/retro-flashback.json` in the data directory when `network.json` is not already there. Upgrade does not overwrite them. Backup and restore include the whole data directory.

Open `/1980` for the station and `/1980/retro-flashback` for the channel. `/1980s` redirects to `/1980`.

## Access

Visitors can watch. They cannot create or edit stations, channels, or `/tv/<hash>` walls.

YunoHost administrators edit while signed in to the portal. The `admin` permission covers `/api/admin` and is limited to the admins group.

There is also an **Admin secret** under Applications → Sixteen → Access. The wall's key button asks for it. That is the fallback when the browser is not signed in to the portal. Install generates one if the setting has never been saved. See `README.md` for the file format and why both checks exist.

## Site style

Site style is not a page in Sixteen. Open the YunoHost webadmin, then Applications → Sixteen → Site style. The fields match a domain Features page:

- Custom title
- Description
- Feature image
- Favicon
- Custom HTML
- Custom CSS stylesheet

Saving there writes the branding the wall inherits. The title and feature image are the Open Graph tags for X, Telegram, Signal, and Nextcloud Collectives. An oEmbed document is also published at `/api/oembed`.

If the panel reports that `custom_html` was not initialized, upgrade to 1.1~ynh1 or newer:

```bash
sudo yunohost app upgrade sixteen -u https://github.com/wearenh/sixteen_ynh --debug
```

## Walls

`/` is still the scratch wall. Publishing it, or changing a `/tv/<hash>` wall, requires an admin. The old edit key no longer grants write access.

Channel edits from the wall are written back to `channels/<slug>.json`. Station title, theme, and channel list are edited from the station page.

## Build

The first install compiles the Node app. It needs about 1.5 GB of RAM during `npm run build`. A machine with 2 GB is the comfortable size. Add swap on a 1 GB VPS.
