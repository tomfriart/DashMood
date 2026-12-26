# DashMood

A self-hosted link dashboard: tabs, columns, themes, tags, notes, status checks, import/export and a
static HTML export. Every item can have a second **local URL** (`ip:port`).

- Left-click a card: opens the normal URL.
- Right-click (long-press on touch): **Open** or **Open local**.

`http://` is assumed for a local URL unless you type `https://`.

## Install on Unraid

The image is private, so log in once on the server with a GitHub token that has only `read:packages`:

```sh
docker login ghcr.io -u <github-user>
```

Unraid forgets this login after a reboot unless you keep `/root/.docker/config.json`; add the login to
`/boot/config/go` or repeat it before updating.

Copy `unraid/dashmood.xml` to `/boot/config/plugins/dockerMan/templates-user/my-DashMood.xml`, then
**Docker → Add Container → Template → DashMood → Apply**.

## Plain Docker

```sh
docker run -d --name dashmood -p 8087:8080 -v /path/to/data:/data ghcr.io/tomfriart/dashmood:latest
```

## Password

Press `e` or the gear to edit. A new install uses `changeme` (or `DASHMOOD_PASSWORD`); change it under
**Settings → Password**. Viewing needs no password, every change does. Forgotten it? Delete
`auth.json` in the data folder and restart.

DashMood speaks plain HTTP. Put it behind a reverse proxy with TLS before exposing it beyond your LAN.

## Coming from the PHP dashboard (1.19.5)

1. In the old dashboard: edit mode → **Export / Import** → **Download .json**.
2. Copy the old `images/` folder into the DashMood data folder, so it becomes `<data>/images/`.
3. In DashMood: edit mode → **Export / Import** → **Import** → *Replace all*.

Exports hold tabs, columns and items, not the theme or logo. To bring those too, instead of steps 1 and 3
stop the container, copy the old `data.json` into the data folder and start it. The old password is not
carried over.

## Data

`/data/data.json` (dashboard), `/data/auth.json` (password hash), `/data/images/`.

## Development

```sh
npm test            # unit and API tests
test/run-e2e.sh     # browser test (Docker)
DATA_DIR=./data npm start
```

Outside your network the browser also loads Google Fonts, shows your public IP through wtfismyip.com and,
if you use the favicon button, fetches icons from Google.
