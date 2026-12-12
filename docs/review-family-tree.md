# Vision Doc Review — Family Tree Website · Stage 3c fresh-session re-review · 2026-12-13
Reviewed against: canonical fourteen-section template · AI-DLC Vision Doc best practices
Document: `vision-doc-family-tree.md` v0.16 (signed, previously READY). The first review's report is kept as `review-family-tree.v0.16-first-review.md`.

Verdict: **READY** (2026-12-13, v0.17a). There are no CRITICAL or HIGH findings and no blocking OQs. READY means ready for the Gate's human review. It is not a substitute for it.
**§14 is fully signed:** the owner signed AC-ft-209–211 ("approved", v0.17b), so all 211 rows are signed.

First-pass verdict of this re-review: **CONCERNS** (3 HIGH findings, 9 blocking OQs proposed). The owner then cleared everything in four answer batches. The findings table below is the first-pass record; the status of each finding is in the progress notes.

**Progress (v0.17, 2026-12-13):** the owner answered batch 1.
- **H16** is closed (1.11).
- **H18** is closed (6.7).
- **M26** is closed: §9 was parked.
- **H17** is narrowed: photos are compressed before saving; where that runs, and the hash and export fit, are still open as OQ-55.
- **Batch 2:** M27 closed (photos backed up weekly; photo delete asks first). M28 closed (spouse rules). M31 closed (sign-in rules; cross-site requests refused). H17 narrowed further: photos are compressed in the browser to a JPG of at most 500 KB. Only the hash-strength and weekly-export checks remain (OQ-55 c, d).
- **Batch 3:**
  - M29 closed (6.3.3–6.3.5), M30 closed (3.6, 3.7), M32 closed (2.9.4.4, 2.9.5), OQ-64 confirmed.
  - The editorial fixes were approved and applied: M25 (§ and W prefixes), L7, L9 and L10 (AC-ft-206–208).
  - **H17 downgraded to MEDIUM.** The photo-conversion risk is gone. Both remaining items (hash strength and the weekly export mechanism) are setup checks that change no product behavior.
- **Still open:**
  - OQ-55 (c, d): blocking is proposed; the review proposes reclassifying it as non-blocking.
  - OQ-63 / L8 (orderings, non-blocking).
  - 44 ACs await the owner's QA re-sign: AC-ft-1, 18, 19, 96, 97, 131, 134, 160, 161, 171 and 175–208.
  - The owner, as Dev, must re-confirm §9 and §11.

This is the system working, not failing. The fresh-session re-review exists to catch what the drafting session took for granted. Nearly everything below comes from §8–§11 and §14, which were drafted late in one long session and then confirmed in one "ok". The product rules in §4 have held up well.

- **Batch 4:** OQ-55 reclassified non-blocking by the owner (setup checks); OQ-63 / L8 closed (6.6.5, AC-ft-209–211); the owner signed AC-ft-1–208 as QA and confirmed §9 and §11 as Dev.

**Final status:**
- **Closed:** H16, H18, M25–M32, L7–L10.
- **H17:** downgraded to MEDIUM and reduced to OQ-55 (c, d), which is non-blocking and owned by the owner as Dev, checked at setup.
- **Open:** OQ-55 only, non-blocking.
- **Unsigned:** none.

## What the document does well

- **The negative-case discipline is real.** 1.1/1.1.1, 1.6.2, 1.7.4, 1.8.2, 2.5, 2.7.1–2.7.4, 2.8, 2.9.1–2.9.4.3, 5.2.1, 6.4, 6.6.4, 7.1/7.2 and 9.2.1/9.2.3 each state both sides, with literal strings.
- **The test data block in §14 is excellent.** It names fictional people with fixed dates and sets "today" to 13/12/2026, so the date rows (AC-ft-58–61, 87–89) are deterministic.
- **The decisions are attributable.** Every delegated decision is in "Review decisions", with why, clause and ACs. The change log names which sign-offs each version invalidated.
- **§12 is honest.** Every line in it is genuinely not built, and nothing that needs code has been filed there.
- **The amount of work left is small.** None of the findings below reopens scope. Each one is a missing sentence or an unverified assumption.

## Phase 1 — Structural alignment

The fourteen headings are present and in order. The preamble, the OQ register and the change log are kept, as the template allows. One mapping is proposed, and it is **not yet applied** (it needs the owner's confirmation):

| Content | Currently under | Goes to | Note |
|---|---|---|---|
| 9.3 "Data held": columns per table (deleted flag, version number, storage key, created/updated times, session and attempt rows) | §9 | **Parked** | An internal data model. The interface-level fields are already in §11 (PersonInput, Person, PersonSummary) |
| 9.4 "How the rules are applied" (derived on read, flag-based delete, version compare, resize at upload, serve through API) | §9 | **Parked**, except one line each for photo privacy and derived relatives, kept as interface statements | The mechanism, not the contract |
| "PBKDF2-SHA256 with a random salt… Web Crypto… strongest setting" (in 9.3) | §9 | **Parked** | An implementation choice. The requirement is 9.2.4 |
| 9.6 "a scheduled Worker exports D1… Cloudflare's command-line tool" | §9 | **Parked**, leaving "weekly copy into a private bucket" | The mechanism |
| 9.1, 9.2 (shape, host), 9.5 (load one generation at a time) | §9 | §9 (stays) | Interface level |

`parked-implementation-detail.md` still says "nothing was parked". That was true for v0.2, but §9 was written later (v0.13).

## Findings

| ID | Severity | Lens | Finding | Location | Smallest fix |
|---|---|---|---|---|---|
| H16 | HIGH | conflict / unwritten behavior | **One "Save" is not one action.** 1.1.5 says "a blocked save saves nothing" and 2.10 says every message is shown together. But §11 splits one form into separate calls: person, each spouse link, each photo, the profile photo, and any parent created inline (3.1). Example: the admin edits Arun's contact number and adds Neha with marriage date 14/12/2026. Under 1.1.5 nothing saves; under §11 the person PUT succeeds and the spouse POST fails. Unwritten: whether photo upload, photo delete, "Make profile photo" and spouse edits happen immediately or on Save; whether a parent created inline survives a failed save; what "Cancel" on the form discards; and how photos are uploaded on "Add person" before the person has an id | 1.1.5, 2.10, 1.7, 3.1, §8.1, §8.4, §11 | Owner picks a save model (OQ-54); §11 follows it |
| H17 | HIGH | unsourced load-bearing claim | **The Cloudflare free plan may not run what §9 puts on it.** _Inferred — confirm with Dev._ As I understand Cloudflare's published limits, a free-plan Worker gets about 10 ms of CPU time per request. 9.4 decodes, resizes and converts photos of up to 10 MB (including HEIC) on the server. 9.3 runs PBKDF2 "at the strongest setting" on every sign-in. 9.6 exports D1 from a scheduled Worker. The first is very unlikely to fit, the second may not, and the third has no documented in-Worker export. 1.7.1, 1.7.5 (AC-ft-133, 160, 161) and 7.6.1 depend on these | 9.2–9.6, 1.7.5 | Dev decides where photo conversion runs (e.g. in the browser before upload) and confirms the other two against the limits page (OQ-55) |
| H18 | HIGH | AC hole / unwritten behavior | **Where does the view go?** AC-ft-1 and SC-1 say a new person with no links "appears as a node in the tree". But the tree shows only the own record and expanded generations (6.1, 9.5), so an unlinked person is not on screen. Also unwritten: the view after deleting the person it is centered on, and what a search selection shows (8.1 says only "centers"). AC-ft-1 is signed but tests behavior no clause states | 1, 5, 6.1, 8.1, AC-ft-1, SC-1 | One clause: after Add, the view centers on the new person (or doesn't); same for delete and search (OQ-56). Re-sign AC-ft-1 |
| M25 | MEDIUM | traceability | **Bare numbers collide.** The convention says bare numbers are Solution clauses, but Solution 6.x, 7.x and 9.x share numbers with Workflows 6.1–6.16, §7 Additional Requirements 7.1–7.6 and §9 9.1–9.6. Observed: 1.7.1 says "every supported browser (7.3)", but Solution 7.3 is _Removed_. AC-ft-110 cites "7.1" (first login) for photo privacy. AC-ft-117, 118, 153–155 and 169–171 cite §7 clauses as bare numbers. 7.5 points to "(9.2)", which per the convention is "Single admin user" | throughout | Editorial: write §-qualified refs (`§7.3`, `§9.2`, `W6.4`) for non-Solution items. No meaning changes, but the cited ACs' Req column changes |
| M26 | MEDIUM | implementation detail | Data model and mechanism in §9 (see Phase 1 table). Density in a dev section suppresses elicitation: H16 and H17 were both hidden behind it | §9.3, 9.4, 9.6 | Park as proposed |
| M27 | MEDIUM | conflict | **Backups don't cover photos.** 7.6.1/9.6 copy the database weekly. Photos are only copied by the owner's monthly download (7.6.2). Yet 7.6.4 says a backup "gives back the same… photos". AC-ft-171 can't fail on photos, because the live photo bucket is still there. A lost bucket or a mistaken photo delete (8.4, no confirmation) loses up to a month of photos | 7.6, 8.4, AC-ft-171 | Owner chooses: back up photos weekly too, or narrow 7.6.4 to the database (OQ-57) |
| M28 | MEDIUM | negative case | **Spouse edge cases.** No rule stops a person being their own spouse (2.7.3 covers parent, child and sibling; 2.7.1 covers ancestry). Adding the same pair twice, or a divorced couple remarrying, is unwritten: 9.3 says "one row per couple", but there is no message. Same-gender spouses are unwritten (6.6.2 labels by gender) | 2.6, 2.7.3 | Three sentences (OQ-58) |
| M29 | MEDIUM | unwritten behavior | **The same person reached twice.** Expanding Ravi shows his children, including Arun, who is already the center. Cousin marriage is allowed (2.7.3), so a person can be reached by two paths. Unwritten: is the person drawn once or twice; what 6.3.2 collapse does to someone shown by two expansions; and whether the center node starts expanded ("−") | 6.3, 8.2 | Owner / UX (OQ-59) |
| M30 | MEDIUM | unwritten behavior | **Existing-person picker and duplicate names.** Families repeat names. Unwritten: whether two people can share a full name; what each picker entry shows to tell them apart (e.g. the 6.2 line); and how the picker filters at 5,000 people | 3.1, 8.2, §8.1 | Owner / UX (OQ-60) |
| M31 | MEDIUM | unwritten behavior / security | **Sign-in edges.** Unwritten: whether a correct sign-in resets the wrong-attempt count; whether attempts during a lock extend it (AC-ft-168 implies not); whether replacing the hash in the database (a leaked password) ends existing 30-day sessions (it doesn't today, so a thief keeps access for up to 30 days); username case and spaces. No cross-site request protection or cookie posture is stated, and there's no AC for it | 9.2.1, 9.2.5, 9.2.6, §7 | Owner / Dev (OQ-61) |
| M32 | MEDIUM | negative case | **The year-only date rules are one-directional.** 2.9.4.3 covers a year-only *marriage* in a birth or death year. It doesn't cover a *full* marriage date against a year-only birth or death in the same year (Meera born "1983", married 05/05/1983 → allowed or blocked?). Also, "today" for 2.9.3 and the age in 6.2.1 has no time zone. The host runs on UTC, so a date entered just after midnight in India can read as "future" | 2.9.2, 2.9.3, 2.9.4.3, 6.2.1 | Two sentences (OQ-62) |
| L7 | LOW | hygiene | The §14 status note starts "\1 were generated" (a substitution artifact). The not-drafted list names 9.2.4, which now has AC-ft-172/173, and omits 1.10, §7.2, 7.6.2 and 7.6.3. SC-37 sits after SC-39. Stale text: the last "Review decisions" row says OQ-1, 2 and 24 "stay open" and asks for H8/H9 confirmation; the Stage 1 answers line still says "under review, OQ-37". 1.10 omits 1.1.3, 1.1.4, 1.7.6, 1.8.2, 4.2, 5.2.1, 7.2, 8.2 and 9.2.6 | §14, §13, register, 1.10 | Editorial cleanup |
| L8 | LOW | unwritten behavior | No orderings are written for relatives on the full record (6.6), siblings and children in the tree (§8.2), or spouses | 6.6, §8.2 | One line each (OQ-63) |
| L9 | LOW | conflict | 2.10 lists "1.1 and 2.7–2.9" but leaves out 1.5.3, while 1.1.5, §8.1 and §11 imply every message shows together | 2.10 | Add 1.5.3 |
| L10 | LOW | AC holes | 6.3.1 says expand shows siblings, but AC-ft-95 has none to show. 6.2.2 with both dates year-only has no AC. 1.5.1 is cited by no AC | §14 | Add rows when §14 is next re-signed |

The first review's open MEDIUM/LOW rows (M3, M5, M8–M10, M17, M18, M20, M22, L1, L6) were all closed by "Review decisions" and the 2026-12-13 "ok". Its findings table was not updated, and it used M23 twice. This report supersedes it.

## Open questions raised

Classifications are _(proposed)_ until the owner confirms them.

| OQ | Question | Owner | Blocking? |
|---|---|---|---|
| OQ-54 | What does one "Save" on the Add/Edit form cover? Are photo, profile-photo and spouse actions immediate or done on Save? What does Cancel discard? Does a parent created inline survive a failed save? | Owner (Product + Dev) | [BLOCKING] |
| OQ-55 | Where do photo resize and HEIC conversion run? Does the sign-in hash fit the free-plan CPU limit? How is D1 exported weekly? | Owner (Dev) | [BLOCKING] |
| OQ-56 | Where is the view after adding a person, after deleting the centered person, and after selecting a search result? | Owner (Product / UX) | [BLOCKING] |
| OQ-57 | Are photos backed up weekly, or does 7.6.4 promise only the database? | Owner (Product) | [BLOCKING] |
| OQ-58 | Self-spouse, the same pair twice or remarried, same-gender spouses? | Owner (Product) | [BLOCKING] |
| OQ-59 | Is a person reached by two paths drawn once or twice? What does collapse do to them? Is the center node expanded at start? | Owner (UX) | [BLOCKING] |
| OQ-60 | Are duplicate full names allowed? What does each picker entry show, and how is the picker searched? | Owner (Product / UX) | [BLOCKING] |
| OQ-61 | Does a correct sign-in reset the count? Does a lock extend? Does a hash change end sessions? Username case and spaces? Cross-site request protection? | Owner (Dev) | [BLOCKING] |
| OQ-62 | A full marriage date against a year-only birth or death in the same year? Which time zone is "today"? | Owner (Product) | [BLOCKING] |
| OQ-63 | Orderings of relatives, siblings, children and spouses | Owner (UX) | [NON-BLOCKING] |

## Traceability (gaps only; every other Solution clause has a workflow, an SC and at least one AC)

| Requirement | Workflow | Success criterion | AC(s) | Gap |
|---|---|---|---|---|
| 1 Add (view after save) | W6.1 | SC-1 | AC-ft-1 | No clause says where a new unlinked person appears (H18) |
| 1.1.5 / 2.10 across several calls | W6.1 | SC-35 | AC-ft-129, 141 | Only single-call cases tested (H16) |
| 1.5.1 Address free text | W6.1 | — | — (indirectly AC-ft-31, 123) | No SC, no citing AC |
| 1.6.4 Status by hand | W6.5 | — | AC-ft-17 | No SC |
| 2.3 Grandparents | W6.2 | SC-5 | AC-ft-36, 37 (SC column blank) | SC column blank |
| 3.3 Replace parent | — | SC-9 | AC-ft-70, 142 | No workflow |
| 4.1 Edit | W6.5 | — | AC-ft-75 | No SC |
| 5.2.2 Hidden, not erased | W6.6 | — | AC-ft-83 | No SC |
| 6.3.1 Expand shows siblings | W6.7 | SC-14 | AC-ft-95 (no siblings in data) | Siblings untested |
| §7.1 Photo privacy | — | SC-16 | AC-ft-110 (cites "7.1") | Mis-cited (M25) |
| §7.6.4 Restore photos | — | SC-39 | AC-ft-171 | Can't fail on photos (M27) |
| §7.2, §7.6.2, §7.6.3 | — | — | — | Not drafted and not listed as not-drafted (L7) |

Reverse direction (AC → requirement):
- **AC-ft-1** asserts unstated behavior (H18).
- **AC-ft-110, 117, 118, 153–155 and 169–171** cite colliding bare numbers (M25).
- No other orphans.

## Practice scorecard

| Principle | Score | Why |
|---|---|---|
| Requirements state intent, not solution | Good | §4 is clean; §9 carries a data model and mechanisms (M26) |
| Every requirement testable | Strong | Literal strings and numbers throughout |
| Negative and edge cases elicited | Good | Strong in §4; gaps at seams: spouse self-link, year-only direction, sign-in (M28, M31, M32) |
| Assumptions surfaced | Partial | Free-plan feasibility passed as settled (H17); the register was empty |
| Traceability | Good | Stable IDs; number collisions blur §7/§9 (M25) |
| Decisions attributable | Strong | Review decisions table, dated answers |
| Change history | Strong | Every version logged with the sign-offs it invalidated |

## Readiness (final, v0.17a)

QA Acceptance Criteria: 211 rows. AC-ft-1–208 are **signed off** by the owner as QA (2026-12-13); AC-ft-209–211 (6.6.5 orderings) are **signed off** too (v0.17b).
Dev sections: **3/3 filled**. §9 and §11 were re-confirmed by the owner as Dev for v0.17. §9 is now interface level, and the detail is in `parked-implementation-detail.md`.
Blocking OQs open: **0**. Non-blocking: **1** (OQ-55 c, d: hash strength and the weekly-copy mechanism, checked at setup).

## Smallest next action (final)

1. ~~The owner signs AC-ft-209–211~~ Done ("approved").
2. Take v0.17a to the Gate. After a GO, `story-generator` produces the story record. The parked §9 detail feeds `units-of-work-generator`.

Who needs to be in the room: the owner, as QA for item 1 and as all four hats at the Gate. Worth a quick walk-through at the Gate: most detailed rules were chosen from options the review offered. The owner picked each one, but the Gate should see that the options came from the review.

---

## First-pass readiness (superseded)


QA Acceptance Criteria: signed off by the owner as QA on v0.16. These will need re-signing for any rows that cite clauses changed by OQ-54–62. Rows likely affected: AC-ft-1, 18, 19, 23, 24, 110, 117, 118, 129, 133, 134, 141, 153–155, 160–163, 165–171. New rows will be added from AC-ft-175.
Dev sections: 3/3 filled. §9 needs the parking (M26) and H17 answered.
Blocking OQs open: **9** (proposed). Non-blocking: 1.

## Smallest next action

1. The owner answers batch 1: H16, H17 and H18, plus confirming the §9 parking. This is the only part that could change the build's shape.
2. Batch 2: OQ-57–61. Batch 3: OQ-62 and 63 and the editorial fixes (M25, L7, L9).
3. The review applies the answers as v0.17, regenerates the affected ACs, and the owner re-signs them.

Who needs to be in the room: the owner, in the Product and Dev hats for batch 1, and the UX hat for OQ-56/59/60. These are roughly an hour of answers. Nothing here needs re-running from scratch.
