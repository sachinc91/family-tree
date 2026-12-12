# AC Coverage — Family Tree Website · 2026-12-13
Document: `vision-doc-family-tree.md` v0.16
Solution clauses (testable, active): 90 · Success criteria (active): 26 testable, plus SC-32 as a design target · ACs before this run: 118 · ACs generated in v0.12: 41 (AC-ft-119 to AC-ft-159) · Changed: AC-ft-29, 30, 102 · Clauses still uncovered: 0

**Status: drafted, not signed.** All 171 rows are marked `generated 2026-12-13` in §14. QA and the mob own that section: they review, extend and sign it. Until then this is a proposal, not coverage.

## What changed in the Solution before generating

Each answer went into Solution as a numbered clause first, so no AC is an orphan.

| Discrepancy | Owner answer (2026-12-13) | Written as |
|---|---|---|
| D2 Block messages had no wording | "You can decide the error message" | Literal messages in 1.1.1, 1.5.3, 1.7.4, 2.7.1, 2.7.3, 2.7.4, 2.8, 2.9.1–2.9.4.2, 9.2.1; delegation recorded in 1.10 |
| D3 Markup in text fields | "No need to add markup support" | 1.9: every text field is plain text and markup is shown as typed; SC-34 |
| D4 Where relatives and labels appear | (a), the full record lists labeled relatives | 6.6.1, 6.6.3, 6.6.4; Son/Daughter/Husband/Wife inferred in 6.6.2 (OQ-49) |
| D5 Speed; phone | Speed not tested; Safari and Chrome on phone | 7.4.2 design target only, SC-32 has no AC; 7.3.1; desktop browsers OQ-50 |
| D6a–e | All yes | 6.1 confirmed; 5.2.1 wording; 1.5.3 https; 2.7.2 removed; 2.8 includes the same date |

## Coverage map

| Solution clause | Success criterion | AC(s) | Classes | Status |
|---|---|---|---|---|
| 1.1, 1.1.1 Name + gender required, messages | SC-1 | AC-ft-1–4 | happy, negative ×3 | Covered |
| 1.1 Whitespace-only name; max lengths | — | — | — | **Uncovered**: OQ-36 |
| 1.3 Male / Female only | SC-4 | AC-ft-5 | happy | Covered |
| 1.4 Full / year-only / unknown dates | SC-2 | AC-ft-6–8 | happy ×3 | Covered |
| 1.5.1 Home address alongside link | — | AC-ft-31 (markup only) | security | Partly: "alongside the link" is inferred, OQ-8 |
| 1.5.2–1.5.4 Map link, http/https, clickable, invalid | SC-22 | AC-ft-9–11 | happy ×2, negative | Covered. Whole-save vs. field rejection: OQ-8, not asserted |
| 1.6, 1.6.1, 1.6.2 Status and death date | SC-3 | AC-ft-12–16 | happy, edge, negative ×2 | Covered |
| 1.6.4 Status never changed by the site | — | AC-ft-17 | negative | Covered |
| 1.7, 1.7.2, 1.7.3 Photos, profile, avatars | SC-4 | AC-ft-18–22 | happy ×4, edge | Covered |
| 1.7.1 Photo limits; size/count parts of 1.7.4 | — | — | — | **Uncovered**: OQ-10 |
| 1.7.3 After deleting the profile photo | SC-4 | — | — | **Uncovered**: OQ-38 |
| 1.7.4 Unsupported file rejected; rest saves | — | AC-ft-23, 24 | negative ×2 | Covered (format, using a non-image file) |
| 1.8, 1.8.1, 1.8.2 Story and its limit | SC-29 | AC-ft-25–27 | happy, edge ×2 | Covered. Notice when cut off: OQ-45, not asserted |
| 1.8.3, 1.9 Plain text, markup shown as typed | SC-34 | AC-ft-28–32 | security ×5 | Covered |
| 2.1 Set father / mother | SC-5 | AC-ft-33 | happy | Covered |
| 2.2 Siblings, incl. one shared parent | SC-5 | AC-ft-34, 35 | happy, edge | Covered. Half-sibling label: OQ-11 |
| 2.3 Grandparents | — | AC-ft-36, 37 | happy ×2 | Covered |
| 2.4 Children | SC-5 | AC-ft-38 | happy | Covered |
| 2.5 Unknown parent | SC-5 | AC-ft-39 | negative | Covered |
| 2.6, 2.6.1 Spouses, statuses, several current | SC-6 | AC-ft-40–42 | happy, edge ×2 | Covered |
| 2.6.2 Spouse symmetry; widowed consistency | SC-6 | — | — | **Uncovered**: OQ-31 |
| 2.7.1 Ancestor loop | SC-7 | AC-ft-43, 44 | negative ×2 | Covered |
| 2.7.3 Spouse is parent / child / sibling; parent is spouse | SC-7 | AC-ft-45–48 | negative ×4 | Covered |
| 2.7.4 Father Male, mother Female | SC-7 | AC-ft-49, 50 | negative ×2 | Covered |
| 2.8 Parent born on or after child (link; edit; same date) | SC-8 | AC-ft-51–53 | negative ×2, edge | Covered |
| 2.9.1 Death before birth; same day allowed | SC-24 | AC-ft-54, 55 | negative, edge | Covered |
| 2.9.2 Marriage outside either lifetime | SC-24 | AC-ft-56, 57 | negative ×2 | Covered |
| 2.9.3 Future dates; today allowed | SC-24 | AC-ft-58–61 | negative ×3, edge | Covered |
| 2.9.4.1–2.9.4.3 Year-only same-year rules | SC-24 | AC-ft-62–64 | negative ×2, edge | Covered. Marriage in a birth year: OQ-29 |
| 2.7–2.9 Several rules broken at once | — | — | — | **Uncovered**: OQ-51 (new) |
| 3.1 Pick, create, deleted not offered | SC-9, SC-11 | AC-ft-65–67 | happy ×2, negative | Covered |
| 3.2 Branches join; no duplicate | SC-9 | AC-ft-68, 69 | end-to-end ×2 | Covered |
| 3.3 Replace a parent | — | AC-ft-70 | happy | Covered. Confirmation: OQ-13, not asserted |
| 3.4 Rules apply when linking | SC-7 | AC-ft-43–53, 56–57, 63–64 | — | Covered through the 2.7–2.9 rows |
| 3.5 Remove father / mother / spouse; knock-on | SC-25 | AC-ft-71–74 | happy ×3, end-to-end | Covered |
| 4.1 Edit any field | — | AC-ft-75 | end-to-end | Covered |
| 4.2 Concurrent edits | SC-10 | — | — | **Uncovered**: OQ-37 |
| 5.2, 5.2.1 No restore; confirmation; Cancel; close | SC-11 | AC-ft-76–78, 82 | happy, negative ×3 | Covered |
| 5.2.2 Kept in storage | — | AC-ft-83 | happy (database check) | Covered |
| 5.3 Gone from tree / search / pickers | SC-11 | AC-ft-67, 79–81 | negative ×4 | Covered |
| 5.4 Links go; derived relatives update | SC-11 | AC-ft-84, 85, 105 | end-to-end ×2, negative | Covered |
| 5.5 Admin deletes own record | — | — | — | **Uncovered**: inferred, OQ-41 |
| 6.1 Opens centered on own record | SC-13 | AC-ft-86 | happy | Covered |
| 6.2.1–6.2.5 Node display strings | SC-2 | AC-ft-87–94 | happy ×2, edge ×6 | Covered |
| 6.3.1, 6.3.2 Expand, collapse, nested | SC-14 | AC-ft-95–97 | happy ×2, edge | Covered |
| 6.4 "View details" | SC-33 | AC-ft-98 | happy | Covered. Clicking elsewhere: OQ-16 |
| 6.5 Every field, living and deceased | SC-33 | AC-ft-99, 100 | happy ×2 | Covered |
| 6.6.1, 6.6.3, 6.6.4 Labeled relatives | SC-33 | AC-ft-36, 37, 101–105 | happy ×5, negative ×2 | Covered |
| 6.6.2 Son / Daughter / Husband / Wife | SC-33 | — | — | **Uncovered**: inferred, OQ-49 |
| 7.1 First login: pick or create | SC-13 | AC-ft-106, 107 | happy ×2 | Covered |
| 7.2 Before an own record exists; empty tree | — | — | — | **Uncovered**: OQ-33 |
| 7.3.1 Safari and Chrome on phone | SC-31 | AC-ft-117, 118 | end-to-end ×2 | Covered (core journey, not every workflow) |
| 7.3.2 Desktop browsers | — | — | — | **Uncovered**: OQ-50 |
| 8.1 Search and center | SC-15 | AC-ft-108, 80 | happy, negative | Covered. Matching rules: OQ-18 |
| 9.1, 7.1 Private: page, photo link, data request | SC-16 | AC-ft-109–111 | security ×3 | Covered (incl. the server-side request) |
| 9.2.1 Sign in; wrong username; wrong password | SC-27 | AC-ft-112–114 | happy, negative ×2 | Covered |
| 9.2.2 Credentials changed in the database | SC-27 | AC-ft-115 | end-to-end | Covered |
| 9.2.3 No password or account screens | SC-27 | AC-ft-116 | negative | Covered |
| 9.2.4 Plain-text storage | — | — | — | Not drafted: storage format and an owner-accepted risk (review H14) |
| 7.4.2 Speed | SC-32 | — | — | Not drafted: design target only (owner) |
| 7.5 Cost | — | — | — | Not an AC |

Reverse direction: every AC cites a Solution clause. AC-ft-17, 23, 24, 36, 37, 70, 75 and 83 have no success criterion, which is fine; those clauses are plumbing. **No orphan ACs.**

## Success criteria not covered by an AC

| SC | Pre-ship or post-ship? | Disposition |
|---|---|---|
| SC-10 Concurrent edit | — | Under review, OQ-37 |
| SC-32 Speed | Neither (owner: not tested) | Design target only. Not an AC and not a Success Metric |

All other active success criteria (SC-1–9, 11, 13–16, 22, 24, 25, 27, 29, 31, 33, 34) have at least one AC. There are still no outcome-level success criteria (OQ-24), so the end-to-end ACs (AC-ft-68, 69, 74, 75, 84, 85, 115, 117, 118) come from behavior-level criteria and from journeys across clauses.

## Discrepancies raised

| # | What doesn't line up | Asked | Answer / OQ |
|---|---|---|---|
| D2 | Block messages had no wording | 2026-12-13 | Answered: messages drafted, delegation recorded (1.10) |
| D3 | Markup handling outside the story | 2026-12-13 | Answered: plain text everywhere (1.9) |
| D4 | No clause said where labels or derived relatives appear | 2026-12-13 | Answered: labeled relatives on the full record (6.6) |
| D5 | Speed gate vs. measure; what "phone" means | 2026-12-13 | Answered: speed untested; Safari and Chrome |
| D6 | Centering; delete wording; https; 2.7.2 overlap; same-date parent | 2026-12-13 | Answered: all yes |
| D7 | **New, found while generating.** A single link can break several rules at once (e.g. a descendant born after you set as your father breaks 2.7.1 and 2.8). Nothing says which message(s) show. AC-ft-43, 44 and 48 were written with test data that triggers only one rule, so they aren't ambiguous, but the combined case is untested | Not yet | OQ-51 |

## Still uncovered, and why

| Clause | Blocked on |
|---|---|
| 1.1 whitespace / max length; contact number format | OQ-36. AC-ft-29 and 30 may need revisiting if a number format is added |
| 1.5.1 address stays alongside the link | OQ-8 (inferred) |
| 1.7.1 photo limits (size, count) | OQ-10 |
| 1.7.3 after deleting the profile photo | OQ-38 |
| 2.6.2 spouse symmetry; widowed consistency | OQ-31 |
| 2.7–2.9 several rules at once | OQ-51 |
| 4.2 concurrent edits | OQ-37 |
| 5.5 admin deletes own record | OQ-41 (inferred) |
| 6.6.2 Son / Daughter / Husband / Wife | OQ-49 (inferred) |
| 7.2 before an own record exists; empty tree | OQ-33 |
| 7.3.2 desktop browsers | OQ-50 |
| 8.2 search matching rules | OQ-18 |
| 3.3 confirmation when replacing a parent | OQ-13 |
| 1.8.2 notice when a story is cut off | OQ-45 |

## Open questions

| OQ | Question | Owner | Blocking? |
|---|---|---|---|
| OQ-51 | When one link or date breaks several rules in 2.7–2.9, which message(s) show? | Owner (Product) | NON-BLOCKING (proposed) |
| OQ-49 | Confirm Son / Daughter and Husband / Wife plus status labels | Owner (Product) | NON-BLOCKING (proposed) |
| OQ-50 | Desktop browsers | Owner (Product/Dev) | NON-BLOCKING (proposed) |

The other uncovered clauses wait on existing OQs in the Vision Doc's register.

## What's left, and who needs to be in the room

1. **Owner as QA:** read all 118 rows. Check that the test data and messages match your intent. Add any negative, edge or security cases you know of that are missing. Then sign §14. Nobody else can sign it.
2. **Owner as Product:** answer the 14 blocking items above (mostly one-liners). Each answer becomes a Solution clause first, then new ACs, continuing from AC-ft-119. Existing rows are never renumbered.
3. When the owner signs §14, update the review's readiness line from "drafted" to "signed off by Owner (QA), <date>".

This section is **drafted, not signed**. A generated AC set that nobody has reviewed is a proposal, not coverage.


## v0.12 update (2026-12-13): review decisions

The owner delegated the remaining open points ("now keep answer as per your intelligence"). Each decision went into Solution as a numbered clause before any AC was written, so there are no orphans. The full list, with reasons, is under "Review decisions" in the doc.

| Clause (was uncovered) | Was blocked on | Now covered by |
|---|---|---|
| 1.1.2 trim / spaces-only name | OQ-36 | AC-ft-119, 120 |
| 1.1.3 max lengths | OQ-36 | AC-ft-121–123, 126, 128 |
| 1.1.4 contact format | OQ-36 | AC-ft-124, 125, 127, 29, 30 |
| 1.1.5 blocked save keeps form | new | AC-ft-129 |
| 1.5.1 / 1.5.3 address + whole-save block | OQ-8 | AC-ft-129 |
| 1.7.1 photo limits, HEIC | OQ-10 | AC-ft-130–133 |
| 1.7.3 profile photo deletion | OQ-38 | AC-ft-134 |
| 1.8.2 shortened notice | OQ-45 | AC-ft-135, 136 |
| 2.2 / 6.6.4 half-sibling label | OQ-11 | AC-ft-102 (citation updated) |
| 2.6.2 shared spouse link | OQ-31 | AC-ft-137–139 |
| 2.9.4.3 marriage in birth year | OQ-29 | AC-ft-140 |
| 2.10 several messages | OQ-51 | AC-ft-141 |
| 3.3 no replace confirmation | OQ-13 | AC-ft-142 |
| 4.2 concurrent edits (SC-10 revived) | OQ-37 | AC-ft-143–145 |
| 5.5 own record deleted | OQ-41 | AC-ft-146 |
| 6.4 click outside buttons | OQ-16 | AC-ft-147 |
| 6.6.2 Son/Daughter, Husband/Wife | OQ-49 | AC-ft-148, 149 |
| 7.1 / 7.2 mandatory prompt, empty tree | OQ-33 | AC-ft-150–152 |
| 7.3.2 desktop browsers (SC-37) | OQ-50 | AC-ft-153–155 |
| 8.2 search rules (SC-36) | OQ-18 | AC-ft-156–159 |

**Changed rows.** AC-ft-29 and 30 now expect the contact-format message, because 1.1.4 rejects markup in contact numbers. Plain-text display of markup is still tested by AC-ft-28, 31 and 32. AC-ft-102 now also cites 2.2.

**Still not ACs, deliberately.** 7.4.2 speed (a design target, which the owner said not to test). 7.5 cost (answered: free if possible). 9.2.4 plain-text storage (an owner decision; H14). SM-ft-1 and SM-ft-2 are post-ship Success Metrics.

**Open questions left.** OQ-1, 2, 24: owner confirms the drafted wording. OQ-52: photo storage on free hosting (Dev, in §9). None blocks an AC.

If the owner overrules a review decision, the rows listed against that clause must change with it.


## v0.13 update (2026-12-13): gaps found while drafting §8–§11

| Clause | Covered by |
|---|---|
| 1.7.5 stored photo size | AC-ft-160, 161 |
| 1.7.6 storage full | AC-ft-162, 163 |
| 9.2.5 30-day sign-in, Sign out (SC-38) | AC-ft-164–166 |
| 9.2.6 sign-in lock (SC-38) | AC-ft-167, 168 |

§8–§11 are design and interface sections, so they get no ACs of their own; the behaviors they describe are tested through the Solution clauses they cite. Total: 168 rows, 0 clauses uncovered. Still drafted, not signed.

## v0.14 update (2026-12-13): backups

| Clause | Covered by |
|---|---|
| 7.6.1 weekly copy, 4 kept (SC-39) | AC-ft-169, 170 |
| 7.6.4 restore (SC-39) | AC-ft-171 |
| 7.6.2 monthly owner download, 7.6.3 kept private | No AC: these are the owner's own routine, not site behavior |

Total: 171 rows. Still drafted, not signed.

## Sign-off

All 171 rows signed off by the owner as QA, 2026-12-13 ("ok", then "approved"). 0 clauses uncovered, 0 open questions.

## v0.16 update (2026-12-13): password hashing

| Clause | Covered by |
|---|---|
| 9.2.4 stored as a hash | AC-ft-172, 173 |
| 9.2.7 hash command | AC-ft-174, 115 (changed) |

Total: 174 rows. AC-ft-115 and 172–174 await the owner's re-sign; the other 170 are signed.

## Sign-off complete

All 174 rows signed off by the owner as QA, 2026-12-13 ("approved"). 0 clauses uncovered, 0 open questions.
