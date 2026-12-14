# Runbook — running the Family Tree site

Everything the owner does outside the code: setting the site up, keeping backups, checking the
free limits, and what to do when something goes wrong. Clause numbers point at the Vision Doc.

## What the site is made of

| Piece | What it is | Where |
|---|---|---|
| Worker `family-tree` | Serves the screens and the API from one address (§9.2) | `apps/api` + `apps/web` |
| D1 database `family-tree` | People, links, photo records, the admin row, sessions | `apps/api/migrations` |
| KV namespace `photos` | The photo files, one JPG per photo (§9.2, Workers KV, 2026-12-13) | binding `PHOTOS` |
| KV namespace `backups` | The 4 most recent weekly database copies (§7.6.1) | binding `BACKUPS` |
| Cron trigger | Sunday 03:00 UTC, runs the weekly copy | `apps/api/wrangler.jsonc` |
| GitHub Actions | Type-check, tests, then deploy on `master` | `.github/workflows/ci.yml` |

Live address: https://family-tree.chinchwades.workers.dev

## Setting up a fresh Cloudflare account

1. **Sign in to Wrangler** on your computer: `cd apps/api && corepack pnpm exec wrangler login`.
2. **Database:** `corepack pnpm exec wrangler d1 create family-tree`, then put the id it prints
   into `apps/api/wrangler.jsonc` under `d1_databases`.
3. **Photo storage:** `corepack pnpm exec wrangler kv namespace create photos`, and put the id
   into `wrangler.jsonc` under the `PHOTOS` binding.
4. **Backup area:** `corepack pnpm exec wrangler kv namespace create backups`, and put the id
   under the `BACKUPS` binding. Keep it separate from the photo namespace (§7.6.1).
5. **Tables:** `corepack pnpm exec wrangler d1 migrations apply DB --remote`.
6. **Admin account:** follow `set-admin-password.md`. There is no screen for this, by design
   (9.2.2, 9.2.3).
7. **Deploy:** `corepack pnpm --filter @family-tree/web run build && cd apps/api && corepack pnpm exec wrangler deploy`.
   The cron trigger is created by the deploy, from `wrangler.jsonc`.
8. **Deploys from GitHub:** add the repository secrets `CLOUDFLARE_API_TOKEN` (needs Workers
   Scripts edit, D1 edit and Workers KV edit) and `CLOUDFLARE_ACCOUNT_ID`. Every push to
   `master` then deploys once the tests pass.
9. **A custom domain is optional.** The `*.workers.dev` address works as it is; a domain can be
   attached later in the dashboard under the Worker's Settings → Domains.

## Backups

- **Weekly, automatic (§7.6.1):** the cron writes the whole database into the `backups`
  namespace and keeps the 4 newest copies. Photos are **not** copied weekly (Owner,
  2026-12-13), so the monthly download below is what keeps photos safe.
- **Monthly, by you (§7.6.2):** from the repo root run

  ```sh
  corepack pnpm monthly-download
  ```

  It writes `backups/<today>/database.json`, every photo under `backups/<today>/photos/`, and
  `photo-keys.txt` (which photo belongs where). Copy that folder to your own cloud drive and
  keep a copy on your computer.
- **Keep them private (§7.6.3):** never in a shared or public folder, and never sent to anyone.
  A backup holds contact numbers, addresses and photos. The password is in it only as a hash.
- **Restoring:** `restore-backup.md` has the steps, including putting the photo files back.
  Try a restore once, into a scratch database, so you know it works before you need it (§7.6.4).

## Checking the free limits (OQ-55)

Run these once at setup, and again if the site feels slow or an upload fails.

- **Photo storage:** Dashboard → Storage & Databases → KV → `photos`. The free plan holds
  1 GB, about 1,900 photos at the 500 KB each photo is compressed to (1.7.5, §9.2). When it is
  full, uploads are refused with the 1.7.6 message and nothing else breaks. Delete photos, or
  move to the cheapest paid plan (§7.5).
- **Sign-in CPU (OQ-55 c):** the password hash is PBKDF2-SHA256 with 100,000 iterations
  (`packages/shared/src/password.ts`). Sign in on the live site, then look at the Worker's
  metrics → CPU time. The free plan allows 10 ms per request. If sign-in ever starts failing
  with a CPU error, lower `PBKDF2_ITERATIONS` and set the password again; a hash made with the
  old number keeps working, because the number is stored inside the hash.
- **Weekly copy on the free plan (OQ-55 d):** cron triggers are included in the free plan.
  After the first Sunday, check Dashboard → Workers → `family-tree` → Cron events, or list the
  copies: `cd apps/api && corepack pnpm exec wrangler kv key list --binding BACKUPS --remote`.
  Four copies at most should be there, the newest within the last 7 days.
- **Database size:** Dashboard → D1 → `family-tree`. People and links are tiny; the weekly
  copies live in KV, not in D1.

## Speed check (§7.4.2, design target only)

The tree should open in under 2 seconds with 5,000 people. This is a design target, not a
tested rule (Owner, 2026-12-13: "no need to test speed"). To measure it:

```sh
cd e2e && TIMING_CHECK=1 corepack pnpm exec playwright test tests/timing-check.spec.ts --project=desktop-chromium
```

It fills the local database with 5,000 people, opens the tree on one of them, and prints how
long the first view and an expand took. Without `TIMING_CHECK=1` it is skipped, so it never
slows the normal suite down.

## When something is wrong

| What you see | What to do |
|---|---|
| "Photo storage is full..." on upload | Delete photos (1.7.7), or move to the cheapest paid plan (§7.5) |
| Sign-in says the username or password is incorrect, and you're sure it isn't | Set the password again (`set-admin-password.md`). Changing the hash ends every session (9.2.8) |
| "Too many attempts. Try again in 15 minutes." | Wait 15 minutes; the lock clears by itself (9.2.6) |
| A deploy fails in GitHub Actions | Open the run: a red "End-to-end tests" step in any of the three `e2e` jobs means a real failure, and the deploy is skipped on purpose (`deploy` needs `checks` and `e2e`) |
| The weekly copy is missing | Check Cron events in the dashboard, then run the checks above |
| The site shows the sign-in screen for everyone | Check that the admin row still exists: `cd apps/api && corepack pnpm exec wrangler d1 execute DB --remote --command "SELECT username FROM admin;"` |

## Day-to-day commands

```sh
corepack pnpm test            # API tests and the whole end-to-end suite
corepack pnpm test:e2e        # end-to-end only
corepack pnpm hash-password   # make a password hash (9.2.7)
corepack pnpm monthly-download # the monthly copy (§7.6.2)
corepack pnpm restore-backup  # turn a copy into SQL (§7.6.4)
```
