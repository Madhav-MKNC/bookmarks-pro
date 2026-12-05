# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install
npm run build     # generates icons, type-checks, builds dist/
npm run watch     # rebuild on change
```

Load the extension: `chrome://extensions` > Developer mode > Load unpacked > select `dist/`. Reload the extension after each build.

There are no tests or linters configured.

## Architecture

Chrome extension (Manifest V3) that replaces the new tab page with a bookmark dashboard. No backend, no analytics. Network access is only for the optional GitHub stars view.

- **Chrome is the single source of truth.** Read with `chrome.bookmarks.getTree()`; write with `create`, `update`, `move`, `remove`. Never mirror the tree into another database.
- **Realtime sync.** `src/hooks/useBookmarks.ts` subscribes to bookmark change events and debounces a full tree reload by 100ms.
- **Metadata overlay.** Tags, notes, stars, and open counts are stored in IndexedDB (`src/lib/meta.ts`, database `bookmarks-pro`, store `meta`), keyed by Chrome bookmark id. Chrome has no fields for these.
- **Favicons** come from Chrome's local `/_favicon/?pageUrl=...` endpoint, enabled by the `favicon` permission. Do not add a third-party favicon service.
- **Search, filter, sort, group** run in memory over title, URL, folder path, tags, and notes (`src/lib/bookmarks.ts`). Query operators: `tag:`, `folder:`, `site:`, `category:`.
- **Appearance system.** `data-theme` and `data-style` on `<html>` select token and layout variants defined in `src/styles.css`; available options live in `src/lib/appearance.ts`. Choices persist in localStorage.
- **Categorization.** `src/lib/categorize.ts` is a deterministic domain/keyword/folder classifier. On first load with metadata ready, it runs once (guarded by `bp.organized.v1`), writes one category plus generated tags per bookmark through a bulk IndexedDB patch. Sidebar Auto-organize re-runs it for uncategorized or untagged bookmarks.
- **GitHub view.** `src/lib/github.ts` fetches public stars for the username stored in `bp.gh.user` from `api.github.com`; the UI is `src/components/GitHubPanel.tsx`. Never hardcode a username. No trending scraping. Importing stars into bookmarks is explicit through the `Fetch GH stars -> Bookmarks` button, never automatic.
- **Layout modes.** Grid and list are selected from the toolbar and stored in `bp.view.v2`.
- **New tab override** is configured in `public/manifest.json`; the toolbar action is handled by `src/background.ts`.
- Build config emits the HTML app plus a root-level `background.js`; `public/` is copied verbatim by Vite, including the manifest.

## Constraints

- Keep it local-first. No server, auth, analytics, or remote assets.
- Do not duplicate bookmark titles/URLs in IndexedDB; only metadata that Chrome lacks.
- The dashboard page has full extension API access, so bookmark listeners live in the page, not the service worker.
- `npm run build` runs `scripts/gen-icons.mjs` first; the manifest references those generated PNGs.
