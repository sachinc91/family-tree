# Handover — state of the project, 2026-12-13

Written so another session (or another person) can pick this up cold. It says what is built,
what was decided along the way, the traps this machine has, and what is still open.

## Where things stand

- **All 21 units of work are built, pushed and deployed.** `docs/units-of-work-family-tree.md`
  lists them; every one is on `master`.
- **Live:** https://family-tree.chinchwades.workers.dev — running the current code.
- **CI green** on the latest commit, including the deploy job: tests gate the deploy
  (`deploy` needs `test`), so a red test never ships.
- **Tests:** 275 end-to-end (1 skipped on purpose, the speed check) and 11 API tests.
- **Vision Doc is at v0.19** and §14 is fully signed at 211 rows.

## The ground rules this project follows

- **`master` is the only branch.** The owner does not want `main`; it was deleted. Pushing to
  `master` deploys.
- **One unit of work at a time:** write its tests from the AC IDs first, then build, then run
  the unit's spec, then commit and push with a short report. For small changes see `CLAUDE.md`.
- **Never invent behaviour.** Every rule comes from the Vision Doc, by clause number. If the
  document is wrong or missing something, say so instead of deciding quietly — the owner
  decides, and only they had edited the document until 2026-12-13, when they asked for the
  v0.19 edits to be made for them.
- **Nothing goes to Jira or any other system of record.** The owner was explicit.
- **Secrets never land in files, commits or messages.** The password lives only as a hash
  (9.2.4); a Cloudflare API token was once pasted in chat and should be treated as burned.

## How to run it

```sh
corepack pnpm install
cd apps/api && corepack pnpm run dev        # the whole site on http://localhost:8787
```

Checks, in the order CI runs them:

```sh
# type-check — run it exactly like this, see "Traps" below
for d in apps/api apps/web e2e tools/hash-password tools/monthly-download tools/restore-backup; do (cd "$d" && corepack pnpm exec tsc --noEmit -p .); done
(cd apps/api && corepack pnpm exec tsc --noEmit -p test)
corepack pnpm run test:api                  # 11 Vitest tests
corepack pnpm run test:e2e                  # Playwright, in Google Chrome only; about 5 minutes here
# Phones, Safari and Edge (§7.3) are not tested automatically (owner, 2026-12-15).
```

Useful extras:

```sh
cd e2e && corepack pnpm exec playwright test tests/uow-17-photos.spec.ts   # one unit's spec
cd e2e && TIMING_CHECK=1 corepack pnpm exec playwright test tests/timing-check.spec.ts --project=desktop-chrome
corepack pnpm hash-password                 # set the admin password (9.2.7)
corepack pnpm monthly-download              # the owner's monthly copy (§7.6.2)
```

`docs/runbook.md` covers the Cloudflare side: account setup, backups, free-limit checks and
what to do when something breaks.

## What runs where

| Piece | Name / id | Notes |
|---|---|---|
| Worker | `family-tree` | Serves the screens and `/api/*` from one address (§9.2) |
| D1 | `family-tree`, `42675472-2a19-4962-878c-cc2781ee2077` | 10 migrations, applied remotely by CI |
| KV `photos` | `dc2975cb4ae149f3a415480ddb2d8301` | Binding `PHOTOS`, the photo JPGs |
| KV `backups` | `9b18901a14b145b4bd03d4b041533ca0` | Binding `BACKUPS`, the 4 weekly database copies |
| Cron | `0 3 * * SUN` | The weekly copy. **Cloudflare refuses `0` for Sunday** (API error 10100) |
| GitHub | `git@github.com:sachinc91/family-tree.git` | Secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` |

The repository is **public** at the time of writing. It was made public so CI could be read
without a login; the GitHub CLI is now signed in (`"/c/Program Files/GitHub CLI/gh.exe" auth
status`), so it can go private again whenever the owner wants.

## Decisions made during Construction

| Decision | Why | Where it shows |
|---|---|---|
| Photos live in **Workers KV**, not R2 | R2 asks for a debit card; the owner said "Workers KV is fine" | §9.2, 7.5 (v0.19), `apps/api/src/photos.ts` |
| Weekly backup is the **database only** | Copying photos inside KV would store each twice in the same free 1 GB | §7.6.1 (v0.19), `apps/api/src/backup.ts` |
| The session cookie is `Secure` **only over HTTPS** | Safari refuses a Secure cookie on plain HTTP, so nobody could sign in locally in Safari | `apps/api/src/auth.ts` `cookieOptions()` |
| Local tests talk to the SQLite file directly | A `wrangler d1 execute` per helper call made the suite take 10–15 minutes; now about 3 | `e2e/fixtures/db.ts` |
| Spouse order in the tree is by age | The tree doesn't carry the marriage date yet | `apps/web/src/treeView.ts` |

Wording that is **not** in the Vision Doc, so it can be changed freely by a design spec: the
home hint "Search for someone above to see their family, or add a new person.", the form
section titles "Basics" / "Contact and story" / "Family", the own-record button "Create my
record", and the messages marked UNCONFIRMED in `packages/shared/src/messages.ts`.

## Traps on this machine

- **Type-check the way CI does.** A plain `tsc --noEmit` in `apps/api` misses
  `tsc --noEmit -p test`, which is what went red for three pushes without being noticed.
- **Don't edit Worker files while the e2e server is running** — wrangler reloads and every
  test fails with a connection error.
- **Git Bash crashes now and then** (msys `add_item` fatal error). Just run the command again.
- **No Python here.** Use small `node` scripts; `String.replace` expands `$&`, so pass a
  function as the replacement.
- Most repository files use **CRLF**; a search-and-replace that assumes `\n` will not match.
- `wrangler dev` does not run cron triggers. In a test, hit
  `/cdn-cgi/handler/scheduled?cron=...`; `/__scheduled` is answered by the static assets first.
- Test photos must be **compressible** (gradients, not random noise), or the browser-side
  compression shrinks them to meet 500 KB and the "not enlarged" check fails.
- Local KV sits in `e2e/.state/v3/kv/miniflare-KVNamespaceObject/<hash>.sqlite` (`_mf_entries`)
  with the values as files under `e2e/.state/v3/kv/<namespace id>/blobs/`.

## Still open

1. **Make the repository private** when the owner wants; nothing depends on it being public now.
2. **Design spec:** Stage 2 (`design-spec-reconciler`) has never run, because no design spec
   exists. The UI was redesigned by hand in 7fe96c6.
3. **Parked Vision Doc detail:** §9.3, most of §9.4 and the §9.6 mechanism are parked, with the
   owner's agreement (`docs/parked-implementation-detail.md`).
4. **OQ-55 setup checks** (the hash's CPU cost, and the weekly copy on the free plan) are
   written up in `docs/runbook.md` but have not been measured on the live site.
5. **The first weekly backup** runs on the Sunday after 2026-12-13. Check afterwards that a
   copy appeared: `cd apps/api && corepack pnpm exec wrangler kv key list --binding BACKUPS --remote`.
6. **Try a restore once** into a scratch database, so §7.6.4 is proven before it is needed.

## Reading order for a new session

1. `docs/vision-doc-family-tree.md` — what the site must do. Every clause is numbered and the
   code comments cite those numbers.
2. `docs/units-of-work-family-tree.md` — how it was split up, and which AC each unit covers.
3. `docs/runbook.md` — operating it.
4. `e2e/fixtures/` — the test helpers; they show the contracts the screens must keep (labels,
   test ids, accessible names). **Changing a label breaks tests on purpose:** they are the
   record of what the Vision Doc asked for.
