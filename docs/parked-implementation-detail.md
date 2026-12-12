# Parked implementation detail — Family Tree Website

Nothing here is deleted analysis. It is below interface level, so it sits outside the Vision Doc and feeds units-of-work generation after the Gate.

## 2026-12-12 — alignment pass on v0.2

Nothing parked. The v0.2 draft had no implementation detail. (The original note is kept as `parked-implementation-detail.v0.2.md`.)

## 2026-12-13 — Stage 3c re-review, parked from v0.16 §9 Technical Architecture (owner approved: "Yes, park it")

Each item is verbatim from `vision-doc-family-tree.v0.16.md`. Caveats from the re-review:
- **Photo handling:** in v0.17 the owner decided that photos are compressed before saving, and where that runs is OQ-55. The "resized and converted to JPG at upload" line below assumes the server does it. That may not fit the Cloudflare free plan (H17).
- **PBKDF2 and the D1 export:** both are also under OQ-55.

### From 9.3 "Data held"

> - **Person:** id, full name, gender, birth date (day, month, year, each optional apart from year), status, death date, contact number, alternate contact number, home address, map location link, story, father id, mother id, profile photo id, deleted flag, version number (for 4.2), created and updated times.
> - **Spouse link:** id, the two person ids, status, marriage date. One row per couple, so both records always agree (2.6.2).
> - **Photo:** id, person id, storage key, width and height. The file sits in private photo storage (R2), not in the database.
> - **Admin:** username, password hash (9.2.4: PBKDF2-SHA256 with a random salt per hash, using the built-in Web Crypto in Cloudflare Workers at the strongest setting it allows), own person id. The hash command (9.2.7) uses the same method.
> - **Session:** id, expiry (30 days, 9.2.5). **Sign-in attempts:** time of each wrong attempt (9.2.6).

### From 9.4 "How the rules are applied"

The interface-level halves of the first and last bullets stay in the doc (§9.4 in v0.17).

> - **Derived relatives (2.2–2.4):** siblings, grandparents and children are worked out from father and mother ids when read; they are never stored.
> - **Delete (5.2.2):** sets the deleted flag. Every read leaves out flagged people and their links. Nothing in the API clears the flag.
> - **Concurrent edits (4.2):** every save sends the version it started from; if the stored version is newer, the save is refused with the newer record.
> - **Photos (1.7.5):** they are resized and converted to JPG at upload, before storage; this is how HEIC is shown in Chrome and Edge.
> - **Photo privacy (7.1):** photos are served only through the API, to a signed-in session, never from a public storage address.

### From 9.6 "Backups"

> a scheduled Worker exports D1 each week into a separate private R2 bucket, keeping 4 copies (7.6.1). The monthly copy outside Cloudflare (7.6.2) is the owner downloading that export and the photo bucket, e.g. with Cloudflare's command-line tool, to their personal cloud drive.

### From v0.16 §11 (replaced in v0.17 by the single-save model, 1.11)

> | `POST /api/people/{id}/spouses` `{spouseId, status, marriageDate}` | Add spouse (2.6) | 201 SpouseLink | 422 (2.7.3, 2.9.2) |
> | `PUT` / `DELETE /api/spouse-links/{id}` | Change or remove a spouse link (2.6.2, 3.5) | 200 / 204 | 422 |
