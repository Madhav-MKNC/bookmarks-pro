# Bookmarks Pro

A Chrome new tab dashboard for the browser's own bookmarks. Realtime, local, no backend.

## Install

```bash
npm install
npm run build
```

Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the `dist` folder. Open a new tab.

## Develop

```bash
npm run watch
```

Reload the extension from `chrome://extensions` after a build. The dashboard page itself also reloads with `Ctrl+R`.

## Architecture

- **Chrome is the source of truth.** Bookmarks are read with `chrome.bookmarks.getTree()` and written with `create`, `update`, `move`, `remove`. Nothing is copied into an external database.
- **Realtime.** The dashboard page subscribes to `chrome.bookmarks.onCreated/onRemoved/onChanged/onMoved/...` and reloads the tree with a 100ms debounce. Changes made anywhere in Chrome appear without a refresh.
- **Metadata overlay.** Tags, notes, stars, and open counts live in IndexedDB (`bookmarks-pro` database) keyed by bookmark id. Chrome has no fields for these.
- **Favicons.** Served locally by Chrome through the MV3 `favicon` permission at `/_favicon/?pageUrl=...`. No third-party icon service.
- **No backend, no network requests, no analytics.** Search runs in memory over title, URL, folder path, tags, and notes.
- **New tab override.** `chrome_url_overrides.newtab` points at the dashboard. The toolbar action opens it in a regular tab.

## Limits

- Only sees the local Chrome profile's bookmarks. Synced bookmarks arrive when Chrome syncs them.
- Open counts are counted only when a bookmark is opened from this dashboard.
- Deleting from the dashboard deletes the real bookmark. An undo toast restores it for 6 seconds.
