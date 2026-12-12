# Vision Doc Review — Family Tree Website · 2026-12-12 to 2026-12-13
Reviewed against: canonical fourteen-section template · AI-DLC Vision Doc best practices
Document: `vision-doc-family-tree.md` v0.16 (earlier versions kept as `vision-doc-family-tree.v0.<n>.md`)
Status of this review: **complete.** All product questions answered or delegated and confirmed; §8–§11 filled and confirmed; §14 signed off.

Verdict: **READY** (2026-12-13, v0.16). No CRITICAL or HIGH findings are open, and no open questions remain. READY means ready for human review and the Gate; it is not a substitute for either.

How it got here:
- Review batches 1–7 settled the scope.
- The AC generator's questions were answered.
- The owner delegated the remaining detail to the review and then confirmed every decision.
- §8–§11 were drafted and confirmed, Cloudflare was chosen, and backups were planned.
- The password was moved from plain text to a hash, which closed H14.
- All 174 ACs were signed off.

Caveat for the Gate: many detailed rules were decided by the review rather than stated by the owner (see "Review decisions" in the doc). The owner confirmed them in one reply ("ok"), so the Gate may want a quick walk-through of that table.

## What the draft does well

- **The product is now small and fully scoped.** One user, one tree, no integrations, no import or export. §12 has twelve dated exclusions and no open candidates.
- **Display, limits and speed are literal.** Display strings (6.2.1–6.2.5), the story limit (1.8.1–1.8.2), the button labels ("View details", "Delete"/"Cancel") and the speed target (7.4) can all be tested as written.
- **Negative cases are the norm.** 1.1, 1.6.2, 1.7.4, 1.8.2, 2.5, 2.7.1–2.7.4, 2.8, 2.9.1–2.9.4, 3.5, 5.2.1, 5.3, 6.3.2, 9.2.1 and 9.2.3 each state both sides.
- **Stable numbering through six rounds of scope change.** Removed requirements kept their numbers, so no reference broke.
- **No pre-solutioning**, so nothing needed parking.

## What changed in alignment

| Draft content | Was under | Now under | Note |
|---|---|---|---|
| Status / source / mob / Stage 2 block | Above §1 | Above §1 (kept) | Preamble pattern. Added convention and scope-note lines |
| Heading "Users and Roles" | §5 | §5 "User and Roles" | Canonical heading name |
| "No view-only role in this version (see §12)" | §5 | Removed | Covered by the §12 user-management exclusion |
| 7.1 "Address location uses Google Maps" | §7 | Removed; replaced by 1.5.2 + a §12 exclusion | Owner decision |
| — | — | Change log (end of doc) | New. Records v0.3–v0.9 |

Parked: nothing (see `parked-implementation-detail.md`). The owner's credential-storage statements (database, plain text) are product decisions with security consequences, so they stay in 9.2 and 7.2, not in the parked file.
Empty sections flagged, not filled: §2, §8, §9, §10 (now expected to say "none", pending dev confirmation), §11, §14. Partially empty: §1 (contradicts scope, M18), §13 outcome level (OQ-24).

## Owner answers applied (batch 7, 2026-12-13)

| Answer | Written as | Still open / inferred |
|---|---|---|
| "For now keep only single tree" | 13, 5.7, 6.15, SC-30 marked removed; §12 exclusion; tree wording removed from 3.1, 3.4, 5.2.1, 5.3, 8.2, §5, §8, §9, §11, SC-11, SC-32 | The tree centers on the admin's own record again (6.1, inferred, OQ-48) |
| Plain-text vs. hashed password | Not re-answered | The batch 6 decision (plain text) stands; H14 |

## Owner answers applied (batch 6, 2026-12-13; tree answers superseded by batch 7)

| Answer | Written as | Still open / inferred |
|---|---|---|
| Same person can be in two trees (e.g. after marriage) | 13.4 | One shared record, edits show everywhere (inferred, OQ-44d) |
| Links across trees allowed | 13.5, 3.4, 6.3 | — |
| Create a tree by name; dropdown to switch | 13.1, 13.2, 6.15 | Name required/unique; rename/delete (OQ-44f) |
| Select a tree first after login | 13.3, 6.1, 6.7, 6.16 | Which person it centers on (OQ-44c); no tree yet (OQ-33) |
| All exports out | 10, 12, 6.11, 6.13, SC-17, SC-19 removed; §12; §10 | — |
| Admin credentials set, changed and reset directly in the database; no in-site change | 9.2.2, 9.2.3, §12, SC-27 | — |
| Password not hashed (plain text) | 9.2.4, 7.2 | Risk logged as H14 |
| 5,000 people per tree; under 2 seconds | 7.4.1–7.4.2, SC-32 | How it's measured (inferred, OQ-46) |
| Hosting decided later | 7.5 | Ceiling before §9 (OQ-46) |
| Story: 2,000 characters, plain text, cut off, not exported | 1.8.1–1.8.3, SC-29 | Is the admin told it was cut off? (OQ-45) |
| "View details" button; collapse hides nested | 6.4, 6.3.2, SC-33, SC-14 | Clicking elsewhere on a node (OQ-16) |

## Findings

| ID | Severity | Lens | Finding | Location | Smallest fix | Status |
|---|---|---|---|---|---|---|
| H13 | HIGH | unwritten behavior | Multiple trees had no membership or boundary rules | 13 | — | **Closed**: multiple trees removed (batch 7) |
| H14 | HIGH | security | The admin password was stored as plain text (9.2.4) | 9.2.4 | — | **Closed 2026-12-13**: owner chose "hash" (9.2.4, 9.2.7; AC-ft-172–174) |
| H7 | HIGH | AC holes | §14 was empty | §14 | — | **Closed 2026-12-13**: all 174 rows signed off by the owner as QA ("approved") |
| H8 | HIGH | readiness | UX Details had no content on a UI story; no design spec | §8 | — | **Closed 2026-12-13**: text screen list confirmed by the owner as UX. A later design spec may restyle it (visual detail only) |
| H9 | HIGH | readiness | Dev sections had no content | §9–§11 | — | **Closed 2026-12-13**: confirmed by the owner as Dev; Cloudflare chosen; backups in 7.6 |
| H15 | HIGH | untestable | "Unlimited", "very cost effective", "mid size" had no numbers | 7.4, 7.5, 1.8 | — | **Fixed** for size, speed and story. Cost deferred, now M21 |
| H1–H6, H10–H12 | HIGH | — | Earlier findings | — | — | **Fixed or closed** in v0.3–v0.8 |
| M21 | MEDIUM | untestable | **Answered 2026-12-13:** free hosting if possible, otherwise the cheapest (7.5). Remaining risk: at the 1.7.1 photo limits, storage may exceed a free tier, so §9 must state the storage limit and what happens when it's full (OQ-52). _Original finding:_ the hosting cost ceiling was deferred. It doesn't change any product requirement, but §9 can't be filled responsibly without it, because the 2-second target at 5,000 people has to fit the budget | 7.5 | A monthly figure before Stage 3b | OQ-46 |
| M24 | MEDIUM | unwritten behavior | Four behaviors found while drafting §9 (1.7.5, 1.7.6, 9.2.5, 9.2.6) | 1.7, 9.2 | — | **Closed**: confirmed by the owner, 2026-12-13 |
| M23 | MEDIUM | delegated decisions | Open points decided by the review at the owner's request | Solution | — | **Closed**: every row confirmed by the owner, 2026-12-13 |
| M22 | MEDIUM | literal string | The delete message says "for everyone", which no longer fits one user. Inferred, to confirm | 5.2.1 | Owner confirms the wording | OQ-41 |
| M23 | MEDIUM | unwritten behavior | **New.** Removing multiple trees also removed the only statement of where the view starts. 6.1 now centers on the admin's own record again (the Stage 1 decision), inferred, to confirm | 6.1, SC-13 | Owner confirms | OQ-48 |
| M18 | MEDIUM | conflict | §1 Vision still describes invited family members recording together; §2 Problem is empty. Now that nobody but the admin can see the site and nothing can be exported, what the site is for matters more | §1, §2 | A few sentences from the owner | OQ-1, OQ-2 |
| M20 | MEDIUM | conflict | The concurrent-edit rule (4.2) was written for several editors; under review | 4.2 | Owner keeps or drops it | OQ-37 |
| M17 | MEDIUM | unwritten behavior | "Age 146" for old ancestors with no status. Owner decision, logged | 1.6.4 | Owner accepts | OQ-43 |
| M3, M5, M8, M9, M10 | MEDIUM | various | Spouse symmetry; empty states (now including "no tree yet"); free-text validation; proposed blocking flags; outcome success | — | — | OQ-31, 33, 36, M9, OQ-24 |
| M11 | MEDIUM | — | Contact numbers in exports | — | — | **Closed**: exports removed |
| L1 | LOW | unwritten behavior | Profile photo fallback and auto-selection | 1.7 | Confirm | OQ-38 |
| L6 | LOW | unwritten behavior | **New.** Whether the admin is told when a story is cut off | 1.8.2 | Confirm | OQ-45 |

## Traceability

AC column blank throughout (§14 empty).

| Requirement | Workflow | Success criterion | AC(s) |
|---|---|---|---|
| 1.1 Name + gender required | 6.1 | SC-1 | — |
| 1.2 Optional fields (contacts) | 6.1 | — | — |
| 1.3 Gender Male/Female | 6.1 | SC-4 (avatar only) | — |
| 1.5 Address + map link | 6.1 | SC-22 (link only) | — |
| 1.6 Status, death date clearing | 6.1, 6.5 | SC-3 | — |
| 1.6.4 Status set by hand | 6.5 | — | — |
| 1.7 Photos, profile, avatar | 6.1 | SC-4 | — |
| 1.7.4 Photo rejection | 6.1 | — | — |
| 1.8 Story | 6.1 | SC-29 | — |
| 2.1–2.5 Parents, derived relatives | 6.2 | SC-5 | — |
| 2.6 Spouses | 6.3 | SC-6 | — |
| 2.7 Impossible links | 6.1–6.3 | SC-7 | — |
| 2.8 Parent born after child | 6.1 | SC-8 | — |
| 2.9 Invalid dates | 6.1, 6.3 | SC-24 | — |
| 3.1–3.2 Link existing | 6.4 | SC-9 | — |
| 3.3 Replace parent link | — | — | — |
| 3.5 Remove link | 6.2 | SC-25 | — |
| 4.1 Edit any person | 6.5 | — | — |
| 4.2 Concurrent edits | — | SC-10 (under review) | — |
| 5.1–5.4 Delete | 6.6 | SC-11 | — |
| 5.5 Own record deleted | — | — | — |
| 6.1 Tree opens on admin's own record | 6.7, 6.16 | SC-13 | — |
| 6.2 Node display | 6.7 | SC-2 | — |
| 6.3 Expand/collapse | 6.7 | SC-14 | — |
| 6.4 View details | 6.5, 6.7 | SC-33 | — |
| 7.1 First login own record | 6.8 | SC-13 | — |
| 7.3 Desktop and phone | all | SC-31 | — |
| 7.4 Scale and speed | — | SC-32 | — |
| 8 Search | 6.9 | SC-15 | — |
| 9.1 Private | 6.16 | SC-16 | — |
| 9.2 Admin sign-in, no in-site password screens | 6.16 | SC-27 | — |

Reverse direction (AC → requirement): no ACs exist yet, so there are no orphans to report.

## Practice scorecard

| Principle | Score | Why |
|---|---|---|
| Requirements state intent, not solution | Strong | No implementation detail |
| Every requirement testable and verifiable | Strong | Literal strings, limits and targets throughout; only cost deferred |
| Negative and edge cases elicited | Strong | No open negative-case findings above MEDIUM |
| Assumptions surfaced for human validation | Good | Every inference marked; blocking flags still proposed |
| Traceability across artifacts | Partial | Stable numbering; no ACs yet |
| Decisions attributable | Strong | Every answer dated; supersessions and accepted risks recorded |
| Change history | Strong | v0.3–v0.10 logged |

## Readiness

QA Acceptance Criteria: **signed off** by the owner as QA, 2026-12-13. 174 rows (AC-ft-1 to 174) against Vision Doc v0.16; coverage in `ac-coverage-family-tree.md`.
Dev sections (Technical Architecture, API Integration, API Resources): **3/3 filled and confirmed** by the owner as Dev
UX Details: **filled and confirmed** (text screen list; no design spec)
Blocking OQs open: **0**. Non-blocking OQs open: **0**.

## Smallest next action

1. Re-run this review in a fresh session for the Stage 3c verdict.
2. Take the doc to the Gate. After a GO, `story-generator` produces the story record.

Who needs to be in the room: the owner, in each hat. Nothing needs re-running before item 1.
