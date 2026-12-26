# DashMood

A self-hosted link dashboard with a second, **local** address for every item.

- **Left-click** a card to open its normal URL.
- **Right-click** (long-press on touch) to choose **Open** or **Open local**.

## Features

- Tabs and columns with drag and drop, custom icons and an adjustable column count
- Optional local URL (`ip:port`) per item
- Search across all tabs, tags, accent colours and Markdown notes
- Reachability indicator per item
- Themes, gradient presets and Windows 11 / macOS skins
- Image uploads for item icons and the logo
- JSON export and import, and a standalone read-only HTML export
- Password-protected editing with undo

No database and no npm dependencies: one Node.js process and a data folder.

## Install on Unraid

The repository and image are private, so you need two GitHub tokens:

| Token | Used for | Create it under *Settings → Developer settings* |
|---|---|---|
| Fine-grained: repository **DashMood**, **Contents: Read-only** | downloading the template | *Personal access tokens → Fine-grained tokens* |
| Classic: scope **`read:packages`** only | pulling the image | *Personal access tokens → Tokens (classic)* |

Run the following in the Unraid terminal.

**1. Download the template.** Paste the fine-grained token when asked; it is not shown or saved.

```sh
read -rsp "GitHub token: " GH_TOKEN; echo
wget --header="Authorization: Bearer $GH_TOKEN" \
  -O /tmp/dashmood.xml \
  https://raw.githubusercontent.com/tomfriart/DashMood/main/unraid/dashmood.xml \
  && mv /tmp/dashmood.xml /boot/config/plugins/dockerMan/templates-user/my-DashMood.xml
unset GH_TOKEN
```

**2. Log in to the image registry.** Paste the classic token as the password.

```sh
docker login ghcr.io -u tomfriart
```

**3. Add the container.** Go to **Docker → Add Container**, pick **DashMood** under *Template*, check the
port and data path, and click **Apply**. The dashboard is then at `http://<server-ip>:8095`.

| Setting | Default | |
|---|---|---|
| Web UI port | `8095` | host port |
| Data | `/mnt/user/appdata/dashmood` | mounted on `/data` |
| Initial password | empty (`changeme`) | used on the first start only |
| PUID / PGID | `99` / `100` | owner of the data files |

## Plain Docker

```sh
docker login ghcr.io -u tomfriart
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

A push to `main` runs the tests and publishes `ghcr.io/tomfriart/dashmood:latest`. A `v*` tag also
publishes that version number.
