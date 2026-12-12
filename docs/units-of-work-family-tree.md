# Units of Work — Family Tree Website (APPROVED by the owner as architect, 2026-12-13)

> **Stage 6, Construction.** Generated 2026-12-13 by `units-of-work-generator`.
> **Inputs:**
> - `vision-doc-family-tree.md` v0.18: Gate **GO** 2026-12-13, Stage 5 refinement waived by the owner.
> - `story-family-tree.md`.
> - Vision Doc §9–§11.
> - `parked-implementation-detail.md`.
> - The agreed stack: React + Vite + TypeScript; React Flow + dagre; TanStack Query; React Hook Form + Zod; Tailwind; Cloudflare Workers + Hono; D1 + Drizzle; R2; Vitest + Playwright; pnpm monorepo; GitHub Actions.
>
> **Reviewed and approved** by the owner as architect and engineer, 2026-12-13 (see the review record at the bottom). Ready for `test-first-writer`, one unit at a time, starting with UOW-01.
> **Local file only.** Nothing is created in Jira or anywhere else.

## Repos in scope

| Repo | What lives there | Units |
|---|---|---|
| **`family-tree`** (one new pnpm monorepo, GitHub) | `apps/web` (React screens), `apps/api` (the Worker), `packages/shared` (Zod schemas, §4 message strings, date rules, the 6.2 line formatter, relationship labels and ordering), `tools/hash-password`, `e2e/` (Playwright), `migrations/` (D1), `.github/workflows` | All units |
| **Cloudflare account** (not a repo; dashboard + `wrangler.toml`) | Worker, D1 database, two R2 buckets (photos, backups), cron trigger, optional custom domain | UOW-01, UOW-19, UOW-21 |
| **The owner's machine** (not a repo) | Monthly backup download, `rclone` config, password hashing | UOW-02, UOW-21 |

There is only one repo. The end-to-end suite still gets **its own unit (UOW-20)**, so it can't quietly fall between the units that build features. Each feature unit also writes the Playwright tests for its own ACs, using UOW-20's fixtures.

## Component model

The UI half normally comes from a design spec; none exists, so it's taken from Vision Doc §8 (the text screen list). If a design spec arrives later, re-seed C11–C17 from it.

| ID | Component | Where | Responsibility | Vision Doc |
|---|---|---|---|---|
| C1 | Shared rules package | `packages/shared` | PersonInput / Person / PersonSummary Zod schemas; every §4 message string; trimming, lengths, formats; date comparison including year-only; the 6.2 node line; relationship labels and 6.6.5 ordering | 1.1–1.11, 2.7–2.10, 6.2, 6.6 |
| C2 | Auth and sessions | `apps/api` | Sign-in, PBKDF2 verify, sessions with hash fingerprint, lockout, sign-out, auth middleware (401), `Origin` check | 9.1–9.2.8, §7.1.1 |
| C3 | People service | `apps/api` | Create / update / soft-delete; runs every rule; one atomic save (D1 batch) for person + parents + spouses + inline-created people; version check (409) | 1, 2, 3, 4, 5, 1.11 |
| C4 | Family graph service | `apps/api` | Derived relatives on read; ancestor check (recursive CTE); `/around` one-generation query; labeled relatives | 2.2–2.5, 2.7.1, 6.1, 6.3, 6.6 |
| C5 | Search service | `apps/api` | Name search used by the search box and the picker | 8, 3.7 |
| C6 | Photo service | `apps/api` | Upload (compressed JPG only), limits, storage-full, private serving, delete, profile photo | 1.7, §7.1 |
| C7 | Own-record service | `apps/api` | `GET`/`PUT /api/me` | 7, 5.5 |
| C8 | Backup job | `apps/api` (cron) | Weekly database + new-photo copy, retention | §7.6 |
| C9 | Database schema | `migrations/` | D1 tables (see `parked-implementation-detail.md`) | §9.3 |
| C10 | Hash command | `tools/hash-password` | Prints a PBKDF2 hash for the owner to paste into D1 | 9.2.7 |
| C11 | App shell | `apps/web` | Sign-in screen, own-record prompt, top bar (search, Add person, Sign out), routing and auth guard | §8.1 |
| C12 | Tree view | `apps/web` | React Flow canvas, dagre layout, node component, expand / collapse, once-only drawing, centering | 6.1–6.4, 6.7, §8.2, §8.5 |
| C13 | Person form | `apps/web` | Add / Edit form, date boxes, parents and spouses sections, messages, Save / Cancel, concurrent-edit dialog | §8.1, §8.3, 1.11, 4.2 |
| C14 | Person picker | `apps/web` | Search-box picker with the name, 6.2 line and photo | 3.7 |
| C15 | View details | `apps/web` | Full record, labeled relatives, gallery, Edit / Delete, delete confirmations | 6.5, 6.6, 5.2.1, 1.7.7 |
| C16 | Photo pipeline | `apps/web` | File checks, HEIC decode, compression, upload, gallery actions | 1.7, §8.4 |
| C17 | Search box | `apps/web` | Results drop-down with "No people found." | 8.2, §8.1 |
| C18 | End-to-end suite | `e2e/` | Playwright projects per browser and device, §14 test data, shared fixtures | §7.3, §14 |
| C19 | Delivery and ops | `.github/`, `wrangler.toml`, `docs/` | CI, deploy, Cloudflare setup, runbook, setup checks | §7.5, §7.6, OQ-55 |

## Build order

The order follows the units' dependencies:

1. UOW-01, 02, 03 (sign-in end to end)
2. UOW-04, 05, 08 (the person record)
3. UOW-06, 07, 09 (relationships and one Save)
4. UOW-10, 11, 12 (the tree and View details)
5. UOW-13, 14, 15, 16 (search, picker, delete, own record)
6. UOW-17, 18 (photos)
7. UOW-19, 21 (backups and ops)

UOW-20's fixtures start with UOW-01, and its cross-browser journey runs once UOW-15 is done.

The own-record prompt (UOW-16) lands late, so until then the tree in development centers on a seeded person. That's acceptable because nothing ships before UOW-16.

## Units of work


### UOW-01 — Walking skeleton: sign-in to an empty app

- **Vision Doc:** 9.1, 9.2.1, 9.2.3 (sign-in screen only), 9.2.4 (verify), §7.1
- **Components:** C1, C2, C9, C11, C19  ·  **Depends on:** —
- **Scope:** Monorepo scaffold (apps/web, apps/api, packages/shared, e2e), one Worker with static assets, D1 database and first migration (people, admin, sessions), Hono app with auth middleware returning 401 without a session, `POST /api/session`, sign-in screen. **Also (moved from UOW-02, owner 2026-12-13):** the PBKDF2 `hashPassword` / `verifyPassword` functions in `packages/shared` and the admin table contract `admin(username, password_hash)`, because sign-in can't be checked without them. Username compared ignoring case and surrounding spaces; password exact. Deploy to `*.workers.dev` from CI.
- **Satisfies (7 ACs):** AC-ft-109, 111–114, 193–194  _(edge 1, happy 1, negative 3, security 2)_

### UOW-02 — Password hash and the hash command

- **Vision Doc:** 9.2.2, 9.2.3, 9.2.4, 9.2.7
- **Components:** C2, C10  ·  **Depends on:** UOW-01
- **Scope:** _(Hash and verify functions moved to UOW-01, owner 2026-12-13.)_ The `pnpm hash-password` CLI using the shared `hashPassword`, and the tests that the stored value never contains the password and the hash itself can't sign in; verification that no account, change-password or recovery screen or endpoint exists. Includes the OQ-55 (c) CPU measurement at setup.
- **Satisfies (5 ACs):** AC-ft-115–116, 172–174  _(edge 1, end-to-end 1, negative 1, security 2)_

### UOW-03 — Sessions, sign-out, lockout, cross-site protection

- **Vision Doc:** 9.2.5, 9.2.6, 9.2.6.1, 9.2.6.2, 9.2.8, §7.1.1
- **Components:** C2, C11  ·  **Depends on:** UOW-02
- **Scope:** 30-day sessions (fixed expiry), `DELETE /api/session` and a Sign out button in the top bar, wrong-attempt table with 5-in-15-minutes lock (count reset on success; no extension during a lock), session tied to a fingerprint of the current hash so a hash change ends every session, cookie `HttpOnly; Secure; SameSite=Strict`, `Origin` check on every change request.
- **Satisfies (10 ACs):** AC-ft-164–168, 190–192, 195–196  _(edge 3, happy 3, negative 1, security 3)_

### UOW-04 — Person record: required fields and field validation

- **Vision Doc:** 1.1–1.1.5, 1.9, 4.1
- **Components:** C1, C3, C13  ·  **Depends on:** UOW-01
- **Scope:** Shared Zod schema and message strings for full name, gender, contact numbers, home address; trimming, maximum lengths, contact-number format; plain-text rendering everywhere (no HTML interpretation); `POST`/`PUT /api/people` for these fields; Add / Edit form shell with messages under fields and the form kept filled on a blocked save.
- **Satisfies (20 ACs):** AC-ft-2–5, 28–31, 75, 119–129  _(edge 2, end-to-end 1, happy 2, negative 11, security 4)_

### UOW-05 — Person record: dates, status, map link, story

- **Vision Doc:** 1.2, 1.4, 1.5, 1.6, 1.8
- **Components:** C1, C3, C13, C15  ·  **Depends on:** UOW-04
- **Scope:** Three-box date input (day, month, year; year alone allowed), stored as `{year, month?, day?}`; alive/deceased with alive as default, death date shown only for deceased and cleared on change to alive, never changed by the site; map link URL validation and clickable link; story up to 2,000 characters, cut off with the "shortened" notice, plain text.
- **Satisfies (19 ACs):** AC-ft-6–17, 25–27, 32, 135–136, 208  _(edge 4, happy 9, negative 5, security 1)_

### UOW-06 — Parent links and lineage rules

- **Vision Doc:** 2.1, 2.7.1, 2.7.4, 2.8, 2.9.4.2, 3.1, 3.3, 3.5 (parents)
- **Components:** C1, C3, C4, C13  ·  **Depends on:** UOW-05
- **Scope:** Father and mother on PersonInput (`{id}`, `{new}`, or null); ancestor check by recursive query (2.7.1); father Male / mother Female; parent born before child including same-date and year-only same-year cases; replace and remove parent links with no confirmation.
- **Satisfies (15 ACs):** AC-ft-33, 43–44, 49–53, 63, 65–66, 70–72, 142  _(edge 1, happy 7, negative 7)_

### UOW-07 — Spouse links and spouse rules

- **Vision Doc:** 2.6–2.6.4, 2.7.3, 2.7.5, 2.7.6, 2.9.2, 2.9.4.3, 2.9.4.4, 3.5 (spouses)
- **Components:** C1, C3, C4, C13  ·  **Depends on:** UOW-06
- **Scope:** Spouses list on PersonInput; one shared link per couple with status and optional marriage date; remarriage by status change; same-gender allowed; blocks for spouse = parent/child/sibling, self, second link, parent-who-is-spouse; marriage within both lifetimes, including the year-only same-year rules in both directions.
- **Satisfies (21 ACs):** AC-ft-40–42, 45–48, 56–57, 60, 64, 73, 137–140, 186–188, 203–204  _(edge 5, happy 5, negative 11)_

### UOW-08 — Date rules and several-rules-at-once

- **Vision Doc:** 2.9.1, 2.9.3, 2.9.4.1, 2.9.5, 2.10
- **Components:** C1, C3, C13  ·  **Depends on:** UOW-05
- **Scope:** Death after birth (same day allowed), no future dates by the device's date (sent by the browser with each save), birth/death same year with year-only dates, and returning every broken rule in one 422 response shown together on the form.
- **Satisfies (8 ACs):** AC-ft-54–55, 58–59, 61–62, 141, 205  _(edge 3, negative 5)_

### UOW-09 — One Save and concurrent edits

- **Vision Doc:** 1.11.1, 1.11.2, 1.11.4, 4.2
- **Components:** C3, C13  ·  **Depends on:** UOW-07, UOW-08
- **Scope:** Person, parents, spouses and inline-created relatives written in one D1 batch (all or nothing); Cancel discards unsaved changes; version number on every save, 409 with the newer record, and the concurrent-edit dialog with "Overwrite with my changes" / "Discard my changes".
- **Satisfies (6 ACs):** AC-ft-143–145, 177–179  _(happy 2, negative 4)_

### UOW-10 — Tree data and node display

- **Vision Doc:** 6.1, 6.2, 6.4 (button), 2.2–2.5
- **Components:** C1, C4, C12  ·  **Depends on:** UOW-06, UOW-07
- **Scope:** `GET /api/people/{id}/around` (person plus one generation; derived siblings, grandparents and children worked out on read, never stored; unknown parents leave that side empty); React Flow canvas with dagre layout, drag and pinch-zoom; node with photo or avatar, full name, the 6.2 line, expand/collapse and "View details" buttons; clicking elsewhere on a node does nothing.
- **Satisfies (16 ACs):** AC-ft-34–35, 38–39, 86–94, 98, 147, 207  _(edge 8, happy 6, negative 2)_

### UOW-11 — Expand, collapse and drawing each person once

- **Vision Doc:** 6.3, 3.2, 6.6.5 (tree order)
- **Components:** C4, C12  ·  **Depends on:** UOW-10
- **Scope:** Expand fetches one more generation; collapse hides what that node showed unless another expanded node still shows it; each person drawn once with extra relationship lines; center starts expanded; branches join after linking without duplicating people; siblings, children and spouses left to right in the 6.6.5 order.
- **Satisfies (11 ACs):** AC-ft-68–69, 74, 95–97, 197–199, 206, 210  _(edge 3, end-to-end 3, happy 5)_

### UOW-12 — View details: full record and labeled relatives

- **Vision Doc:** 6.5, 6.6, 2.6.4 (labels)
- **Components:** C4, C15  ·  **Depends on:** UOW-10
- **Scope:** `GET /api/people/{id}`; View details screen with every filled field (empty ones left out), labeled relatives (Father, Mother, Brother/Sister including half-siblings, grandparents, Son/Daughter, Husband/Wife with status) in the 6.6.5 order, unknown and deleted relatives left out; Edit and Delete buttons.
- **Satisfies (14 ACs):** AC-ft-36–37, 99–105, 148–149, 189, 209, 211  _(edge 2, happy 10, negative 2)_

### UOW-13 — Search and where the view goes

- **Vision Doc:** 8.1, 8.2, 6.7
- **Components:** C5, C12, C17  ·  **Depends on:** UOW-10
- **Scope:** `GET /api/people?search=` (any part of the name, any case, trimmed, alphabetical, never deleted people, "No people found."); search box in the top bar with results showing name, 6.2 line and photo; view centers on a selected result, on a newly added person, and back on the own record after the centered person is deleted.
- **Satisfies (9 ACs):** AC-ft-1, 80, 108, 156–159, 175–176  _(edge 2, happy 5, negative 2)_

### UOW-14 — Existing-person picker and same names

- **Vision Doc:** 3.1 (picker), 3.6, 3.7
- **Components:** C5, C14  ·  **Depends on:** UOW-13
- **Scope:** Reusable picker for father, mother and spouse: a search box using the 8.2 rules, entries showing name, 6.2 line and photo or avatar, deleted people never offered; duplicate full names allowed with no warning.
- **Satisfies (4 ACs):** AC-ft-67, 200–202  _(edge 1, happy 2, negative 1)_

### UOW-15 — Delete a person

- **Vision Doc:** 5.1–5.4, 5.2.1, 5.2.2
- **Components:** C3, C4, C15  ·  **Depends on:** UOW-12
- **Scope:** Confirmation with the exact 5.2.1 message; soft delete (record and links kept in D1, hidden from every read); deleted people gone from the tree, derived relatives updated; verification that no restore or undo exists anywhere.
- **Satisfies (8 ACs):** AC-ft-76–79, 82–85  _(end-to-end 2, happy 2, negative 4)_

### UOW-16 — First login and the own record

- **Vision Doc:** 7.1, 7.2, 5.5
- **Components:** C7, C11, C14  ·  **Depends on:** UOW-14, UOW-15
- **Scope:** `GET`/`PUT /api/me`; own-record prompt that can't be skipped (pick with the picker or create), empty-tree variant with the 7.2 message, deleted people never offered, re-prompt after deleting the own record; tree centered on the own record after sign-in.
- **Satisfies (7 ACs):** AC-ft-81, 106–107, 146, 150–152  _(edge 2, happy 3, negative 2)_

### UOW-17 — Photo upload pipeline and private photo serving

- **Vision Doc:** 1.7, 1.7.1, 1.7.4, 1.7.5, 1.7.6, 1.11.3, §7.1
- **Components:** C6, C16  ·  **Depends on:** UOW-04
- **Scope:** Browser-side checks (10 MB, JPG/PNG/HEIC, 20 photos) with the 1.7.4 messages; HEIC decode (heic2any, loaded only when needed) and compression to at most 2,048 px and 500 KB (browser-image-compression); upload endpoint accepting only the compressed JPG, storage-full 507; photos served only through the API to a signed-in session; photos available only on a saved person, acting immediately and untouched by Cancel.
- **Satisfies (15 ACs):** AC-ft-18, 23–24, 110, 130–133, 160–163, 180–182  _(edge 5, happy 3, negative 6, security 1)_

### UOW-18 — Gallery, profile photo and avatar

- **Vision Doc:** 1.7.2, 1.7.3, 1.7.7
- **Components:** C6, C15, C16  ·  **Depends on:** UOW-17, UOW-10
- **Scope:** Gallery thumbnails with "Make profile photo" and "Delete" (with the 1.7.7 confirmation); profile photo on the node; gender avatars when none is set or the profile photo is deleted; uploading never sets a profile photo.
- **Satisfies (7 ACs):** AC-ft-19–22, 134, 183–184  _(edge 1, happy 5, negative 1)_

### UOW-19 — Weekly backups

- **Vision Doc:** §7.6.1, §7.6.4
- **Components:** C8, C19  ·  **Depends on:** UOW-17
- **Scope:** Cron-triggered Worker: weekly database copy and copies of photos added since the last run into a separate private R2 bucket; keep the last 4 database copies; deleted photos kept in the backup for 4 weeks; a documented restore into an empty database and empty photo storage. Includes the OQ-55 (d) feasibility check on the free plan.
- **Satisfies (4 ACs):** AC-ft-169–171, 185  _(edge 1, end-to-end 1, happy 2)_

### UOW-20 — Cross-browser and phone end-to-end suite

- **Vision Doc:** §7.3, §7.3.1, §7.3.2
- **Components:** C18  ·  **Depends on:** UOW-01 (fixtures); journey needs UOW-04, 06, 10, 12, 15
- **Scope:** Playwright projects for phone Safari (WebKit, iPhone viewport), phone Chrome (Chromium, Android viewport), and desktop Chrome, Edge and Safari; the sign-in → add → link → expand → view → delete journey on each. Also hosts the shared Playwright fixtures and the seeded test data from §14 that every other unit's e2e tests reuse.
- **Satisfies (5 ACs):** AC-ft-117–118, 153–155  _(end-to-end 5)_

### UOW-21 — Operations runbook and setup checks

- **Vision Doc:** OQ-55, §7.6.2, §7.6.3, §7.4.2, §7.5
- **Components:** C19  ·  **Depends on:** UOW-19
- **Scope:** Not an AC-delivering unit (deliberate exception, all items are in the Vision Doc): Cloudflare account setup (D1, two R2 buckets, cron trigger, custom domain optional), free-plan limit checks (OQ-55 c, d), the owner's monthly download script (`wrangler d1 export` + `rclone`), the backup privacy rules, and a one-off timing check of the 2-second tree-open design target at 5,000 people.
- **Satisfies:** no AC (deliberate; see Gaps)

## Coverage table (AC → unit)

All 211 ACs, each with its Vision Doc requirement and the one unit that delivers it.

| AC ID | Req | Class | Unit |
|---|---|---|---|
| AC-ft-1 | 1.1, 6.7.1 | happy | UOW-13 |
| AC-ft-2 | 1.1.1 | negative | UOW-04 |
| AC-ft-3 | 1.1.1 | negative | UOW-04 |
| AC-ft-4 | 1.1.1 | negative | UOW-04 |
| AC-ft-5 | 1.3 | happy | UOW-04 |
| AC-ft-6 | 1.4 | happy | UOW-05 |
| AC-ft-7 | 1.4 | happy | UOW-05 |
| AC-ft-8 | 1.4 | happy | UOW-05 |
| AC-ft-9 | 1.5.2, 1.5.4 | happy | UOW-05 |
| AC-ft-10 | 1.5.3 | happy | UOW-05 |
| AC-ft-11 | 1.5.3 | negative | UOW-05 |
| AC-ft-12 | 1.6 | happy | UOW-05 |
| AC-ft-13 | 1.6.1 | happy | UOW-05 |
| AC-ft-14 | 1.6.1 | edge | UOW-05 |
| AC-ft-15 | 1.6.2 | negative | UOW-05 |
| AC-ft-16 | 1.6.2 | negative | UOW-05 |
| AC-ft-17 | 1.6.4 | negative | UOW-05 |
| AC-ft-18 | 1.7, 1.11.3 | happy | UOW-17 |
| AC-ft-19 | 1.7.2 | happy | UOW-18 |
| AC-ft-20 | 1.7.3 | happy | UOW-18 |
| AC-ft-21 | 1.7.3 | happy | UOW-18 |
| AC-ft-22 | 1.7.3 | edge | UOW-18 |
| AC-ft-23 | 1.7.4 | negative | UOW-17 |
| AC-ft-24 | 1.7.4 | negative | UOW-17 |
| AC-ft-25 | 1.8 | happy | UOW-05 |
| AC-ft-26 | 1.8.1 | edge | UOW-05 |
| AC-ft-27 | 1.8.2 | edge | UOW-05 |
| AC-ft-28 | 1.9 | security | UOW-04 |
| AC-ft-29 | 1.9, 1.1.4 | security | UOW-04 |
| AC-ft-30 | 1.9, 1.1.4 | security | UOW-04 |
| AC-ft-31 | 1.9 | security | UOW-04 |
| AC-ft-32 | 1.9, 1.8.3 | security | UOW-05 |
| AC-ft-33 | 2.1 | happy | UOW-06 |
| AC-ft-34 | 2.2 | happy | UOW-10 |
| AC-ft-35 | 2.2 | edge | UOW-10 |
| AC-ft-36 | 2.3, 6.6.1 | happy | UOW-12 |
| AC-ft-37 | 2.3, 6.6.1 | happy | UOW-12 |
| AC-ft-38 | 2.4 | happy | UOW-10 |
| AC-ft-39 | 2.5 | negative | UOW-10 |
| AC-ft-40 | 2.6 | happy | UOW-07 |
| AC-ft-41 | 2.6 | edge | UOW-07 |
| AC-ft-42 | 2.6.1 | edge | UOW-07 |
| AC-ft-43 | 2.7.1 | negative | UOW-06 |
| AC-ft-44 | 2.7.1 | negative | UOW-06 |
| AC-ft-45 | 2.7.3 | negative | UOW-07 |
| AC-ft-46 | 2.7.3 | negative | UOW-07 |
| AC-ft-47 | 2.7.3 | negative | UOW-07 |
| AC-ft-48 | 2.7.3 | negative | UOW-07 |
| AC-ft-49 | 2.7.4 | negative | UOW-06 |
| AC-ft-50 | 2.7.4 | negative | UOW-06 |
| AC-ft-51 | 2.8 | negative | UOW-06 |
| AC-ft-52 | 2.8 | negative | UOW-06 |
| AC-ft-53 | 2.8 | edge | UOW-06 |
| AC-ft-54 | 2.9.1 | negative | UOW-08 |
| AC-ft-55 | 2.9.1 | edge | UOW-08 |
| AC-ft-56 | 2.9.2 | negative | UOW-07 |
| AC-ft-57 | 2.9.2 | negative | UOW-07 |
| AC-ft-58 | 2.9.3 | negative | UOW-08 |
| AC-ft-59 | 2.9.3 | negative | UOW-08 |
| AC-ft-60 | 2.9.3 | negative | UOW-07 |
| AC-ft-61 | 2.9.3 | edge | UOW-08 |
| AC-ft-62 | 2.9.4.1 | negative | UOW-08 |
| AC-ft-63 | 2.9.4.2 | negative | UOW-06 |
| AC-ft-64 | 2.9.4.3 | edge | UOW-07 |
| AC-ft-65 | 3.1 | happy | UOW-06 |
| AC-ft-66 | 3.1 | happy | UOW-06 |
| AC-ft-67 | 3.1, 5.3 | negative | UOW-14 |
| AC-ft-68 | 3.2 | end-to-end | UOW-11 |
| AC-ft-69 | 3.2 | end-to-end | UOW-11 |
| AC-ft-70 | 3.3 | happy | UOW-06 |
| AC-ft-71 | 3.5 | happy | UOW-06 |
| AC-ft-72 | 3.5 | happy | UOW-06 |
| AC-ft-73 | 3.5 | happy | UOW-07 |
| AC-ft-74 | 3.5, 2.5 | end-to-end | UOW-11 |
| AC-ft-75 | 4.1 | end-to-end | UOW-04 |
| AC-ft-76 | 5.2.1 | happy | UOW-15 |
| AC-ft-77 | 5.2.1 | negative | UOW-15 |
| AC-ft-78 | 5.2.1 | negative | UOW-15 |
| AC-ft-79 | 5.3 | negative | UOW-15 |
| AC-ft-80 | 5.3, 8.1 | negative | UOW-13 |
| AC-ft-81 | 5.3, 7.1 | negative | UOW-16 |
| AC-ft-82 | 5.2 | negative | UOW-15 |
| AC-ft-83 | 5.2.2 | happy | UOW-15 |
| AC-ft-84 | 5.4 | end-to-end | UOW-15 |
| AC-ft-85 | 5.4, 2.5 | end-to-end | UOW-15 |
| AC-ft-86 | 6.1 | happy | UOW-10 |
| AC-ft-87 | 6.2.1 | happy | UOW-10 |
| AC-ft-88 | 6.2.1 | edge | UOW-10 |
| AC-ft-89 | 6.2.1 | edge | UOW-10 |
| AC-ft-90 | 6.2.2 | happy | UOW-10 |
| AC-ft-91 | 6.2.4 | edge | UOW-10 |
| AC-ft-92 | 6.2.4 | edge | UOW-10 |
| AC-ft-93 | 6.2.5 | edge | UOW-10 |
| AC-ft-94 | 6.2.3 | edge | UOW-10 |
| AC-ft-95 | 6.3.1 | happy | UOW-11 |
| AC-ft-96 | 6.3.2, 6.3.4 | happy | UOW-11 |
| AC-ft-97 | 6.3.2, 6.3.4 | edge | UOW-11 |
| AC-ft-98 | 6.4 | happy | UOW-10 |
| AC-ft-99 | 6.5 | happy | UOW-12 |
| AC-ft-100 | 6.5 | happy | UOW-12 |
| AC-ft-101 | 6.6.1 | happy | UOW-12 |
| AC-ft-102 | 6.6.1, 6.6.3, 2.2 | happy | UOW-12 |
| AC-ft-103 | 6.6.1, 6.6.3 | happy | UOW-12 |
| AC-ft-104 | 6.6.4 | negative | UOW-12 |
| AC-ft-105 | 6.6.4, 5.4 | negative | UOW-12 |
| AC-ft-106 | 7.1 | happy | UOW-16 |
| AC-ft-107 | 7.1 | happy | UOW-16 |
| AC-ft-108 | 8.1 | happy | UOW-13 |
| AC-ft-109 | 9.1 | security | UOW-01 |
| AC-ft-110 | §7.1 | security | UOW-17 |
| AC-ft-111 | 9.1 | security | UOW-01 |
| AC-ft-112 | 9.2.1 | happy | UOW-01 |
| AC-ft-113 | 9.2.1 | negative | UOW-01 |
| AC-ft-114 | 9.2.1 | negative | UOW-01 |
| AC-ft-115 | 9.2.2, 9.2.7 | end-to-end | UOW-02 |
| AC-ft-116 | 9.2.3 | negative | UOW-02 |
| AC-ft-117 | §7.3.1 | end-to-end | UOW-20 |
| AC-ft-118 | §7.3.1 | end-to-end | UOW-20 |
| AC-ft-119 | 1.1.2 | negative | UOW-04 |
| AC-ft-120 | 1.1.2 | edge | UOW-04 |
| AC-ft-121 | 1.1.3 | edge | UOW-04 |
| AC-ft-122 | 1.1.3 | negative | UOW-04 |
| AC-ft-123 | 1.1.3 | negative | UOW-04 |
| AC-ft-124 | 1.1.4 | negative | UOW-04 |
| AC-ft-125 | 1.1.4 | happy | UOW-04 |
| AC-ft-126 | 1.1.3 | negative | UOW-04 |
| AC-ft-127 | 1.1.4 | negative | UOW-04 |
| AC-ft-128 | 1.1.3 | negative | UOW-04 |
| AC-ft-129 | 1.1.5, 1.5.3 | negative | UOW-04 |
| AC-ft-130 | 1.7.1, 1.7.4 | negative | UOW-17 |
| AC-ft-131 | 1.7.1 | edge | UOW-17 |
| AC-ft-132 | 1.7.1, 1.7.4 | negative | UOW-17 |
| AC-ft-133 | 1.7.1 | happy | UOW-17 |
| AC-ft-134 | 1.7.3 | happy | UOW-18 |
| AC-ft-135 | 1.8.2 | edge | UOW-05 |
| AC-ft-136 | 1.8.2 | negative | UOW-05 |
| AC-ft-137 | 2.6.2 | happy | UOW-07 |
| AC-ft-138 | 2.6.2 | happy | UOW-07 |
| AC-ft-139 | 2.6.2 | edge | UOW-07 |
| AC-ft-140 | 2.9.4.3 | negative | UOW-07 |
| AC-ft-141 | 2.10 | negative | UOW-08 |
| AC-ft-142 | 3.3 | happy | UOW-06 |
| AC-ft-143 | 4.2 | negative | UOW-09 |
| AC-ft-144 | 4.2 | happy | UOW-09 |
| AC-ft-145 | 4.2 | happy | UOW-09 |
| AC-ft-146 | 5.5 | edge | UOW-16 |
| AC-ft-147 | 6.4 | negative | UOW-10 |
| AC-ft-148 | 6.6.2 | happy | UOW-12 |
| AC-ft-149 | 6.6.2 | happy | UOW-12 |
| AC-ft-150 | 7.1 | negative | UOW-16 |
| AC-ft-151 | 7.2 | edge | UOW-16 |
| AC-ft-152 | 7.1, 7.2 | happy | UOW-16 |
| AC-ft-153 | §7.3.2 | end-to-end | UOW-20 |
| AC-ft-154 | §7.3.2 | end-to-end | UOW-20 |
| AC-ft-155 | §7.3.2 | end-to-end | UOW-20 |
| AC-ft-156 | 8.2 | happy | UOW-13 |
| AC-ft-157 | 8.2 | negative | UOW-13 |
| AC-ft-158 | 8.2 | happy | UOW-13 |
| AC-ft-159 | 8.2 | edge | UOW-13 |
| AC-ft-160 | 1.7.5 | happy | UOW-17 |
| AC-ft-161 | 1.7.5 | edge | UOW-17 |
| AC-ft-162 | 1.7.6 | negative | UOW-17 |
| AC-ft-163 | 1.7.6 | negative | UOW-17 |
| AC-ft-164 | 9.2.5 | happy | UOW-03 |
| AC-ft-165 | 9.2.5 | happy | UOW-03 |
| AC-ft-166 | 9.2.5 | edge | UOW-03 |
| AC-ft-167 | 9.2.6 | negative | UOW-03 |
| AC-ft-168 | 9.2.6 | happy | UOW-03 |
| AC-ft-169 | §7.6.1 | happy | UOW-19 |
| AC-ft-170 | §7.6.1 | edge | UOW-19 |
| AC-ft-171 | §7.6.4 | end-to-end | UOW-19 |
| AC-ft-172 | 9.2.4 | security | UOW-02 |
| AC-ft-173 | 9.2.4 | security | UOW-02 |
| AC-ft-174 | 9.2.7 | edge | UOW-02 |
| AC-ft-175 | 6.7.2 | edge | UOW-13 |
| AC-ft-176 | 6.7.3 | happy | UOW-13 |
| AC-ft-177 | 1.11.1 | negative | UOW-09 |
| AC-ft-178 | 1.11.2 | negative | UOW-09 |
| AC-ft-179 | 1.11.4 | negative | UOW-09 |
| AC-ft-180 | 1.11.3 | edge | UOW-17 |
| AC-ft-181 | 1.11.3, 1.11.4 | edge | UOW-17 |
| AC-ft-182 | 1.7.5 | edge | UOW-17 |
| AC-ft-183 | 1.7.7 | happy | UOW-18 |
| AC-ft-184 | 1.7.7 | negative | UOW-18 |
| AC-ft-185 | §7.6.1 | happy | UOW-19 |
| AC-ft-186 | 2.7.5 | negative | UOW-07 |
| AC-ft-187 | 2.7.6, 2.6.3 | negative | UOW-07 |
| AC-ft-188 | 2.6.3 | happy | UOW-07 |
| AC-ft-189 | 2.6.4, 6.6.2 | edge | UOW-12 |
| AC-ft-190 | 9.2.6.1 | edge | UOW-03 |
| AC-ft-191 | 9.2.6.2 | edge | UOW-03 |
| AC-ft-192 | 9.2.8 | security | UOW-03 |
| AC-ft-193 | 9.2.1 | edge | UOW-01 |
| AC-ft-194 | 9.2.1 | negative | UOW-01 |
| AC-ft-195 | §7.1.1 | security | UOW-03 |
| AC-ft-196 | §7.1.1 | security | UOW-03 |
| AC-ft-197 | 6.3.3 | edge | UOW-11 |
| AC-ft-198 | 6.3.3 | edge | UOW-11 |
| AC-ft-199 | 6.3.5 | happy | UOW-11 |
| AC-ft-200 | 3.6 | happy | UOW-14 |
| AC-ft-201 | 3.7 | happy | UOW-14 |
| AC-ft-202 | 3.7, 8.2 | edge | UOW-14 |
| AC-ft-203 | 2.9.4.4 | negative | UOW-07 |
| AC-ft-204 | 2.9.4.4 | edge | UOW-07 |
| AC-ft-205 | 2.9.5 | edge | UOW-08 |
| AC-ft-206 | 6.3.1 | happy | UOW-11 |
| AC-ft-207 | 6.2.2 | edge | UOW-10 |
| AC-ft-208 | 1.5.1 | happy | UOW-05 |
| AC-ft-209 | 6.6.5 | happy | UOW-12 |
| AC-ft-210 | 6.6.5 | happy | UOW-11 |
| AC-ft-211 | 6.6.5 | edge | UOW-12 |

## Story narrative vs AC table

Each promise in the story's prose and the Vision Doc's workflows was checked against the AC table:

| Promise | Covered by | Gap? |
|---|---|---|
| Private, single admin, sign-in managed outside the site | UOW-01–03 | — |
| Add, edit, delete, link people; derived relatives; impossible links blocked | UOW-04–09, 15 | — |
| Interactive tree centered on the admin, expand / collapse, View details | UOW-10–12, 16 | — |
| Search by name | UOW-13 | — |
| Desktop and phone browsers | UOW-20 | — |
| Weekly automatic backups | UOW-19 | — |
| "Sign out" on **every** screen (9.2.5) | UOW-03 | **Minor:** AC-ft-164 tests Sign out from the tree screen only. The other screens are untested |
| Phone: drag and pinch-zoom, 44 × 44 px buttons (§8.5) | UOW-10, 20 | **Minor:** no AC. §8 is UX detail; a later design spec may restyle it |
| Map link "opens in a new tab" (§8.1) | UOW-05 | **Minor:** AC-ft-9 checks that it's clickable, not that it opens in a new tab |
| "Empty fields are left out rather than shown blank" (§8.1) | UOW-12 | **Minor:** no AC |
| Story counter "{n} / 2,000" (§8.1) | UOW-05 | **Minor:** no AC |
| Monthly owner download, backup privacy (§7.6.2–§7.6.3) | UOW-21 | Listed in §14 as not drafted (the owner's own process) |
| Tree opens in under 2 seconds at 5,000 people (§7.4.2) | UOW-10, 21 | A design target, not tested (owner) |

None of the minor rows is a missing requirement. Each is §8 UX text, or a 9.2.5 detail with no AC behind it. The units will build them as §8 describes, but nothing will test them. To get a test, the owner, as QA, adds an AC through `acceptance-criteria-generator`. This breakdown doesn't invent one.

**"Must not" and "is absent" ACs** each sit inside the unit that owns the behavior. For example: AC-ft-116 (no account or password screens) is in UOW-02, AC-ft-82 (no restore) is in UOW-15, AC-ft-147 (clicking a node elsewhere does nothing) is in UOW-10, and AC-ft-150 (the own-record prompt can't be skipped) is in UOW-16. They are verification rows inside those units, not orphans.

## Gaps

- **AC with no unit:** none. All 211 ACs map to exactly one unit (checked by script).
- **Unit with no AC:** UOW-21 only. That's deliberate: every item in it is written in the Vision Doc (OQ-55, §7.4.2, §7.5, §7.6.2–§7.6.3), but none is tested behavior.
- **Scope creep:** none. No unit builds anything the Vision Doc doesn't state.

## Review record

| Reviewer (role) | Date | Decision | Notes |
|---|---|---|---|
| Owner (architect / engineer) | 2026-12-13 | **Changed:** PBKDF2 hash/verify moved from UOW-02 to UOW-01 (found by `test-first-writer`). No AC moved between units |
| Owner (architect / engineer) | 2026-12-13 | **Approved** ("approved") | All 21 units, the component model, the build order and the coverage table as written. The minor untested §8 items stay untested unless ACs are added |

After the review, each unit goes to `test-first-writer` (failing tests from its AC IDs), then to `unit-of-work-build-orchestrator`, one unit at a time.
