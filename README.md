<img src="public/icon.png" alt="DashMood logo" width="96">

# DashMood

A self-hosted link dashboard with a second, **local** address for every item.

- **Left-click** a card to open its normal URL.
- **Right-click** (long-press on touch) to choose **Open** or **Open local**.

## Screenshots

All services and addresses shown are made up.

![Dashboard with the Unraid colour preset](docs/screenshots/dashboard.png)

| Right-click for the local URL | Editing an item |
| --- | --- |
| ![Menu with Open and Open local](docs/screenshots/local-url-menu.png) | ![Item dialog with URL and local URL fields](docs/screenshots/edit-item.png) |

![Material 3 Expressive skin](docs/screenshots/material-3.png)

## Features

- Tabs and columns with drag and drop, custom icons and an adjustable column count
- Optional local URL (`ip:port`) per item
- Search across all tabs, tags, accent colours and Markdown notes
- Reachability indicator per item
- Themes, gradient presets (including Unraid) and Windows 11, macOS and Material 3 Expressive skins
- Image uploads for item icons and the logo
- JSON export and import, and a standalone read-only HTML export
- In edit mode, drop a link on a column (or paste one) to create an item from it
- The public IP in the header can be switched off (**Settings → Public IP**)
- Add it to a phone's home screen: **Add to Home Screen** in Safari, or the browser menu on Android
  (Android installs it as a full app only over HTTPS; over plain HTTP you get a shortcut)
- Password-protected editing with undo

No database and no npm dependencies: one Node.js process and a data folder.

## Install on Unraid

Run this in the Unraid terminal.

**1. Download the template.**

```sh
wget -O /boot/config/plugins/dockerMan/templates-user/my-DashMood.xml \
  https://raw.githubusercontent.com/tomfriart/DashMood/main/unraid/dashmood.xml
```

**2. Add the container.** Go to **Docker → Add Container**, pick **DashMood** under *Template*, check the
port and data path, and click **Apply**. The dashboard is then at `http://<server-ip>:8095`.

| Setting | Default | |
|---|---|---|
| Web UI port | `8095` | host port |
| Data | `/mnt/user/appdata/dashmood` | mounted on `/data` |
| Initial password | empty (`changeme`) | used on the first start only |
| PUID / PGID | `99` / `100` | owner of the data files |

## Plain Docker

```sh
docker run -d --name dashmood --restart unless-stopped \
  -p 8095:8080 -v /path/to/data:/data \
  ghcr.io/tomfriart/dashmood:latest
```

## Using it

| Key | Action |
|---|---|
| `e` | enter or leave edit mode |
| `/` | search |
| `Ctrl+Z` | undo a delete or import (edit mode) |
| `Esc` | close dialogs and search |

A local URL is `ip:port`, optionally with a path: `192.168.1.10:8080/admin`. `http://` is assumed unless
you type `https://`. The status indicator checks the normal URL, from the server.

## Password and security

A new install uses `changeme` (or the initial password you set). Change it under
**⚙ Settings → Password**. Viewing needs no password, so anyone who can reach the page can read it,
including notes. Every change needs the password. If you forget it, delete `auth.json` in the data folder
and restart the container.

DashMood speaks plain HTTP. Put it behind a reverse proxy with TLS before exposing it beyond your LAN.

Your browser also loads Google Fonts, looks up your public IP at wtfismyip.com and, only if you use the
favicon button, fetches icons from Google.

## Coming from the PHP dashboard (1.19.5)

1. Copy the old `images/` folder into the data folder, so it becomes `<data>/images/`.
2. In the old dashboard: edit mode → **Export / Import** → **Download .json**.
3. In DashMood: edit mode → **Export / Import** → **Import** → **Replace all**.

Exports hold tabs, columns and items, not the theme or logo. To bring those too, skip steps 2 and 3: stop
the container, copy the old `data.json` into the data folder and start it again. The old password is not
carried over.

## Backup and update

Everything is in the data folder: `data.json` (dashboard), `auth.json` (password hash) and `images/`.
Copy that folder to back up. To update on Unraid, use **Docker → Check for Updates**.

## Development

```sh
npm test                    # model and API tests
test/run-e2e.sh             # browser test, needs Docker
DATA_DIR=./data npm start   # http://localhost:8080
```

### Releasing

Raise the version in `package.json` and `public/js/model.js`, add a history entry to
`public/js/changelog.js`, and push to `main`. The tests check that the three agree, then the image is published
as `ghcr.io/tomfriart/dashmood:<version>` and `:latest`, with a matching GitHub release. A push without a new
version only runs the tests.

## License

[MIT](LICENSE)
