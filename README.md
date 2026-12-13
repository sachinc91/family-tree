# Family Tree

A private family tree website for one admin: people, their parents, spouses and children, with
photos, search and a tree view. Built as a Cloudflare Worker with D1 and Workers KV.

- **Live:** https://family-tree.chinchwades.workers.dev
- **What it must do:** `docs/vision-doc-family-tree.md` (the Vision Doc; every rule is numbered)
- **How it's built, unit by unit:** `docs/units-of-work-family-tree.md`
- **Running it:** `docs/runbook.md` — setup, backups, free-plan checks, what to do when something breaks
- **Admin password:** `docs/set-admin-password.md`
- **Restoring a backup:** `docs/restore-backup.md`

## Getting started

```sh
corepack pnpm install
cd apps/api && corepack pnpm run dev     # the site on http://localhost:8787
```

## Tests

```sh
corepack pnpm test        # API tests, then the end-to-end suite
```

The end-to-end suite runs in desktop Chromium, and the one journey spec also runs in phone
Safari and Chrome and in desktop Chrome, Edge and Safari (Vision Doc §7.3). A browser that
isn't installed is skipped with a note.

## Layout

| Folder | What's in it |
|---|---|
| `apps/api` | The Worker: Hono routes, Drizzle schema, D1 migrations |
| `apps/web` | The React screens |
| `packages/shared` | Rules and message strings both sides use |
| `e2e` | Playwright tests and fixtures |
| `tools` | Password hashing, monthly download, backup restore |
| `docs` | Vision Doc, units of work, runbooks |
