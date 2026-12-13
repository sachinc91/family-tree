# Restoring a backup

What this gives back: every person, their father/mother and spouse links, stories and all
other fields, plus the admin row (username and password hash). Photo *files* are not in the
weekly copy — they come from your monthly download (Vision Doc §7.6.2). Restoring without
them leaves each photo listed but its file missing, so put the photo files back too if you
have them.

## 1. See which copies exist

```bash
cd apps/api
corepack pnpm exec wrangler kv key list --binding BACKUPS --remote
```

Four copies are kept, named after the moment each was made (§7.6.1); the last one is newest.

## 2. Download the copy you want

```bash
corepack pnpm exec wrangler kv key get "db/2026-12-13T03-00-00-000Z.json" --binding BACKUPS --remote > backup.json
```

Keep this file private: it holds contact details, addresses and the password hash (§7.6.3).

## 3. Turn it into SQL

From the repo root:

```bash
corepack pnpm restore-backup backup.json > restore.sql
```

## 4. Load it into an empty database

The database must be empty first. For a brand-new database, apply the migrations:

```bash
cd apps/api
corepack pnpm exec wrangler d1 migrations apply DB --remote
corepack pnpm exec wrangler d1 execute DB --remote --file ../../restore.sql
```

To wipe and reload an existing database, delete the rows first (photos, spouse links, people,
admin — photos and links point at people, so they go first):

```bash
corepack pnpm exec wrangler d1 execute DB --remote --command "DELETE FROM photos; DELETE FROM spouse_links; DELETE FROM people; DELETE FROM admin;"
```

## 5. Put the photo files back

Each row in `photos` names an `object_key`. For every photo file from your monthly download:

```bash
corepack pnpm exec wrangler kv key put "people/<person id>/<photo id>.jpg" --path <file> --binding PHOTOS --remote
```

## 6. Check it

Sign in with the same username and password as before the restore, and open the tree: the
same people, links and stories are there (§7.6.4).
