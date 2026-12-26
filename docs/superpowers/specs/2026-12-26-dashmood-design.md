# DashMood design

## Intent
Rebuild an existing self-hosted link dashboard without PHP, add a second "local" (ip:port) address per
item, and ship it as a Docker image with an Unraid template from a private repository.

## Goals
- Same look and features as the previous version (1.19.5); version history kept, new entry 2.0.0.
- Optional local URL per item; right-click / long-press offers "Open" or "Open local".
- Exports made with 1.19.5 import unchanged.
- A fresh install is an empty dashboard.

## Non-goals
- No database, no user accounts, no new features beyond the local URL.
- The separate SSH-based Unraid page of the old folder is not part of this.

## Anti-goals
- Any personal data, hostname, password, log or image from the old install in the repository or image.
- Modifying the old install.

## Approaches
| Approach | For | Against |
|---|---|---|
| **Node.js server, plain browser modules (chosen)** | one language, features carry over, no build step | larger image |
| Go server | tiny image | two languages, more rewriting |

## Decisions
- Node 22, no npm dependencies (http, crypto, fs only). No front-end framework or build step.
- Data in `/data`: `data.json` (dashboard), `auth.json` (scrypt password hash), `images/`.
- Every change needs a session (HttpOnly, SameSite=Strict cookie); reading is open. Theme and import ask
  for the password. Collapsing a column as a visitor is not saved.
- Initial password: `DASHMOOD_PASSWORD`, else `changeme` with a reminder after unlocking.
- Saves carry a revision number; a stale save is refused instead of overwriting.
- Status checks take an item id, not a URL, so only saved addresses are fetched.
- Strict Content-Security-Policy (no inline script); uploaded images are served sandboxed.
- `localUrl`: stored as typed; `http://` is assumed when no scheme is given.
- `javascript:`, `data:` and `vbscript:` item URLs are never made clickable.
- Image publishing: GitHub Actions builds and pushes `ghcr.io/<owner>/dashmood`.
- Container starts as root only to own `/data`, then drops to PUID/PGID (99/100).

## Compatibility
Export shape stays `{version, exported, tabs}`. `localUrl` is an added item field. Exports never held
image files: copy the old `images/` folder into `/data/images/`. An old `data.json` dropped into `/data`
is read as is; its bcrypt password is discarded.

## Left to the builder
Module boundaries, endpoint names, menu styling (using the existing theme variables).
