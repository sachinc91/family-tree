# Vision Document — Family Tree Website

> **Status:** DRAFT v0.2, Stage 1 complete, ready for Stage 3 (mob walkthrough + owned sections)
> **Source:** `family-tree.md` (owner's feature brief) + Stage 1 interview (4 rounds)
> **Mob:** Project owner, covering Product, Development, UX and QA (personal project)
> **Stage 2 (design-spec-reconciler):** No design spec exists yet. Run Stage 2 once one does, since this is a UI story.

---

## 1. Vision

A private family website where invited family members together record our relatives, with details, photos and how everyone is related, and browse them as an interactive tree centered on themselves.

_TBD: confirm the wording and add the long-term intent. See OQ-1._

## 2. Problem

_TBD. The brief doesn't say what this replaces or what's painful today (memory, paper, spreadsheets, scattered photos, older relatives' knowledge being lost). See OQ-2._

## 3. Jira Discovery Ticket

N/A: personal project. The owner is the primary user, and the owner's own needs (captured in `family-tree.md` and the Stage 1 interview) are the discovery input.

## 4. Solution

1. **Add a person record.**
   1.1 Only **full name** is required to save. All other fields are optional.
   1.2 Optional fields: gender, birth date, contact number, alternate contact number, home address, alive/deceased status, death date, photos.
   1.3 **Gender** is recorded so the default avatar and relationship labels (brother/sister, etc.) can be chosen. _TBD: list of options. See OQ-7._
   1.4 **Dates** (birth, death, marriage) may be full (day/month/year), year-only, or unknown.
   1.5 **Home address** can be located on Google Maps. _TBD: picked on a map vs. typed and looked up; whether the map pin is shown on the person's record. See OQ-8._
   1.6 **Status** is alive or deceased. _TBD: default when not specified. See OQ-9._
      1.6.1 When deceased, a death date can optionally be entered.
      1.6.2 When alive, no death date can be entered. _TBD: if status is changed from deceased back to alive, is an existing death date cleared? See OQ-9._
   1.7 **Photos:** a person can have several photos.
      1.7.1 Proposed limits: up to 20 photos per person, 10 MB each, JPG/PNG/HEIC. _To confirm. See OQ-10._
      1.7.2 One photo can be marked as the **profile photo**; it's shown on the person's tree node.
      1.7.3 When no profile photo is set, the node shows a **default avatar based on gender**. _TBD: avatar when gender is not recorded. See OQ-7._
      1.7.4 An upload that exceeds a limit or has an unsupported format is rejected with a message saying which limit; the rest of the record still saves.
2. **Relationships.**
   2.1 An editor sets a person's **father** and **mother** directly. Each is optional.
   2.2 **Siblings** are worked out, not entered: people who share at least one parent. _TBD: whether half-siblings (one shared parent) are labeled differently. See OQ-11._
   2.3 **Grandparents** are worked out, not entered: paternal = father's parents; maternal = mother's parents.
   2.4 **Children** are worked out: anyone who lists this person as father or mother.
   2.5 When a parent is unknown, the relatives worked out through that parent (siblings via that parent, grandparents on that side) are empty. No placeholder people are created.
   2.6 **Spouses/partners:** a person can have several, each with a status of current, divorced or widowed, and an optional marriage date.
      2.6.1 _TBD: can a person have more than one *current* spouse at once? See OQ-12._
   2.7 **Loops are blocked:** a father/mother link that would make someone their own ancestor is rejected with a message, and nothing is saved.
   2.8 **Age inconsistencies warn, not block:** if a parent's birth date is after the child's, the editor sees a warning and can still save.
3. **Link an existing person as a relative.**
   3.1 When setting a father, mother or spouse, the editor can either pick a person already in the tree or create a new person.
   3.2 After linking, the two branches are joined and the tree redraws to show the connection.
   3.3 Replacing an existing father/mother link (e.g. changing who a person's father is) is allowed. _TBD: whether it needs a confirmation. See OQ-13._
   3.4 Linking is subject to the loop and age rules in 2.7–2.8.
4. **Edit a person record.**
   4.1 Any editor can change any field or relationship on any person.
   4.2 **Concurrent edits:** if the record was changed by someone else after the editor opened it, saving shows a notice with the newer version. The editor then chooses to overwrite it or to discard their own changes. No save silently overwrites another editor's change.
5. **Delete a person record.**
   5.1 Only the **owner** can delete. Editors don't see a delete action.
   5.2 Deletion is a **soft delete**: the person and their links are hidden from the tree and search, but kept.
   5.3 The owner can restore a deleted person, with all links, within a restore period. _TBD: period length (30 days proposed) and what happens after it ends. See OQ-14._
   5.4 While a person is deleted, the relatives worked out through them (e.g. grandparents via that parent) disappear from views, as in 2.5.
6. **View the tree.**
   6.1 The tree opens centered on the **logged-in editor's own record**, showing their parents, spouse(s), siblings and children.
   6.2 Each node shows full name and profile photo or default avatar, plus:
      6.2.1 Alive with known birth date: current age.
      6.2.2 Deceased: lifespan, e.g. "1932 – 1998". Year-only dates show with "c." where approximate. _TBD: exact format. See OQ-15._
      6.2.3 Unknown birth date (alive): "Age unknown".
      6.2.4 Deceased with an unknown date: the unknown end shows as "?", e.g. "? – 1998".
   6.3 Clicking a node expands that person's parents, spouse(s), siblings and children (one more generation from them).
   6.4 _TBD: how to collapse an expanded node, and whether clicking also opens the person's full record. See OQ-16._
   6.5 Contact numbers and home address are visible to all editors on the person's record, for both living and deceased people.
7. **First login / editor's own record.**
   7.1 On first login, an editor is asked to pick their own record from the tree or create one.
   7.2 Until they do, the tree centers on the owner's record.
   7.3 _TBD: whether an editor can change which record is theirs later, and whether two editors can claim the same record. See OQ-17._
8. **Search for a person by name.**
   8.1 Search returns matching people (excluding soft-deleted ones), and selecting a result centers the tree on that person.
   8.2 _TBD: match rules (partial names, maiden/other names) and what shows when there are no results. See OQ-18._
9. **Editors and access.**
   9.1 The site is private: only logged-in people can see anything.
   9.2 The owner invites editors by email.
   9.3 Editors can add, edit and link any person (4.1), but can't delete people (5.1) or manage editors.
   9.4 The owner can remove an editor. _TBD: what happens to records that editor created (proposed: they stay). See OQ-19._
   9.5 _TBD: invitation expiry and re-sending. See OQ-19._
10. **GEDCOM export.** Any editor can download the whole tree (excluding soft-deleted people) as a GEDCOM file. _TBD: whether photos are included. See OQ-20._
11. **GEDCOM import.**
    11.1 An editor uploads a GEDCOM file; nothing is saved until they review it.
    11.2 The review lists imported people who may already exist (similar name and birth year). For each one, the editor chooses: use the existing person, or create a new one.
    11.3 Imported links that would create a loop (2.7) are reported and skipped. The rest of the import continues.
    11.4 An invalid or unreadable file is rejected with a message, and nothing is imported.
    11.5 _TBD: whether import is owner-only, and how GEDCOM fields with no matching field here are handled (dropped vs. kept as notes). See OQ-21._
12. **Tree as image/PDF.** An editor can download or print the currently visible tree as an image or PDF. _TBD: visible portion only vs. whole tree. See OQ-22._

## 5. Users and Roles

| Role | Who | Can do | Cannot do |
|---|---|---|---|
| Owner | Project owner | Everything editors can, plus delete/restore people, invite/remove editors | — |
| Editor | Invited family members | Add, edit and link any person; search; view; import/export | Delete people; manage editors |

No public or anonymous access. No view-only role in this version (see §12).

## 6. Key Workflows

**6.1 Add a person:** Editor opens "Add person", enters name (required) and any optional fields, optionally sets father/mother/spouse (new or existing), uploads photos, and saves. _Failure paths: no name, then can't save; bad photo, then that photo is rejected (1.7.4); loop, then blocked (2.7); age mismatch, then warning (2.8)._

**6.2 Set relationships:** Editor sets a father or mother; siblings, grandparents and children update automatically. _Negative: unknown parent leaves that side empty (2.5)._

**6.3 Record a spouse:** Editor adds a spouse with a status and an optional marriage date; a person can have several.

**6.4 Link existing person:** When setting father/mother/spouse, the editor picks an existing person; the branches join and the tree redraws.

**6.5 Edit a person:** Editor changes fields and saves. _Concurrent change: the editor is shown the newer version and decides whether to overwrite (4.2)._

**6.6 Delete & restore:** Owner deletes a person (soft); the person is hidden; the owner restores within the period.

**6.7 Browse the tree:** Editor logs in; the tree centers on their own record; they click a node to expand one generation.

**6.8 First login:** New editor picks or creates their own record; until then, the view centers on the owner.

**6.9 Search:** Editor searches by name and selects a result; the tree centers on that person.

**6.10 Invite / remove editor:** Owner invites by email; the invitee accepts and logs in; the owner can remove the editor later.

**6.11 GEDCOM export:** Editor downloads the tree as GEDCOM.

**6.12 GEDCOM import:** Editor uploads a file, reviews possible duplicates, confirms, and the people are added.

**6.13 Image/PDF export:** Editor downloads or prints the tree.

## 7. Additional Requirements

7.1 Address location uses Google Maps.
7.2 Private site; authentication required for every page and photo (photos must not be viewable through a guessable public link).
7.3 _TBD: devices (desktop only, or mobile too?), expected tree size (tens vs. thousands of people), hosting/budget constraints. See OQ-23._

## 8. UX Details

_Owner (as UX) to fill in Stage 3b: node layout and expand/collapse, add/edit form, map picker, photo gallery and profile selection, gender avatars, duplicate-review screen for import, concurrent-edit notice, warning/block messages._

## 9. Technical Architecture

_Owner (as Dev) to fill in Stage 3b, interface level only: hosting, authentication and invitations, storage for records and photos, soft-delete approach, how the tree view stays fast as the tree grows._

## 10. API Integration

_Owner (as Dev) to fill in Stage 3b: Google Maps (place lookup / map picker), email delivery for invites, GEDCOM parsing/generation._

## 11. API Resources

_Owner (as Dev) to fill in Stage 3b: resources (e.g. person, parent link, spouse link, photo, editor/invite) and their operations._

## 12. Out of Scope

Nothing has been explicitly excluded yet. Every candidate raised in Stage 1 (edit, delete, search, spouses, GEDCOM import/export, image/PDF export) was pulled **in**.

Candidates still needing an in/out decision (OQ-6):
- View-only role (read but not edit)
- Public sharing / anonymous links
- Change history / audit log beyond the concurrent-edit notice
- Notes, stories or documents per person (beyond photos)
- Adoption, step-parent or guardian relationships
- Multiple family trees per site
- Notifications (e.g. birthdays, "someone edited your record")

## 13. Success Criteria

_Behavior-level criteria (one per distinct behavior). Outcome-level criteria (why this is worth building) are TBD, see OQ-24._

| # | Behavior | Observable success |
|---|---|---|
| SC-1 | Add person (4.1) | A person with only a name can be saved and appears in the tree. |
| SC-2 | Partial dates (4.1.4) | A person with a year-only birth date saves and their node shows a sensible age or lifespan. |
| SC-3 | Deceased/death date (4.1.6) | A death date can be entered only when status is deceased. |
| SC-4 | Photos & avatar (4.1.7) | A person's profile photo shows on their node; with none, a gender-based avatar shows. |
| SC-5 | Derived relatives (4.2.2–2.5) | Setting two people's father to the same person makes them appear as siblings, with no manual sibling entry. |
| SC-6 | Spouses (4.2.6) | A person can show a former and a current spouse with distinct statuses. |
| SC-7 | Loop block (4.2.7) | A link that would make someone their own ancestor is rejected, and the tree is unchanged. |
| SC-8 | Age warning (4.2.8) | A parent born after their child produces a warning but still saves. |
| SC-9 | Link existing (4.3) | Choosing an existing person as a father joins two branches without creating a duplicate. |
| SC-10 | Concurrent edit (4.4.2) | When two editors save the same person, the second is shown the first's change before overwriting. |
| SC-11 | Soft delete/restore (4.5) | A deleted person disappears from tree and search, and restoring them brings back all their links. |
| SC-12 | Delete restricted (4.5.1) | An editor has no way to delete a person. |
| SC-13 | Centered view (4.6.1, 4.7) | Each editor lands centered on their own record; a new editor is prompted to choose it. |
| SC-14 | Expand (4.6.3) | Clicking a node reveals that person's parents, spouses, siblings and children. |
| SC-15 | Search (4.8) | Searching a name and selecting a result centers the tree on that person. |
| SC-16 | Private access (4.9.1) | A logged-out visitor can't see any person or photo. |
| SC-17 | GEDCOM export (4.10) | An exported file opens in another genealogy tool with the same people and relationships. |
| SC-18 | GEDCOM import (4.11) | Importing a file containing someone already in the tree offers to reuse them, and doesn't silently duplicate them. |
| SC-19 | Image/PDF (4.12) | The visible tree can be downloaded as an image/PDF that matches the screen. |

## 14. QA Acceptance Criteria

_Owner (as QA) to fill in Stage 3b, or generate with `acceptance-criteria-generator` now that Solution and Success Criteria exist._

---

## Open Questions

| ID | Question | Owner | Blocks |
|---|---|---|---|
| OQ-1 | Confirm the Vision wording; long-term intent (keepsake, hand-down, living family directory?) | Owner (Product) | §1 |
| OQ-2 | What problem does this solve; what's used today? | Owner (Product) | §2 |
| OQ-6 | In or out for each §12 candidate | Owner (Product) | §12, scope of Construction |
| OQ-7 | Gender options; default avatar when gender isn't recorded | Owner (Product/UX) | 4.1.3, 4.1.7.3, SC-4 |
| OQ-8 | Address entry: map pick vs. typed lookup; show the pin on the record? | Owner (Product/UX) | 4.1.5 |
| OQ-9 | Default status; is the death date cleared if status goes back to alive? | Owner (Product) | 4.1.6, SC-3 |
| OQ-10 | Confirm photo limits (20 / 10 MB / JPG-PNG-HEIC) | Owner (Product/Dev) | 4.1.7.1 |
| OQ-11 | Label half-siblings differently? | Owner (Product/UX) | 4.2.2 |
| OQ-12 | More than one *current* spouse allowed? | Owner (Product) | 4.2.6.1 |
| OQ-13 | Confirmation when replacing an existing father/mother link? | Owner (Product/UX) | 4.3.3 |
| OQ-14 | Soft-delete restore period; what happens after it ends (permanent delete?) | Owner (Product) | 4.5.3, SC-11 |
| OQ-15 | Exact lifespan/age format for partial dates | Owner (UX) | 4.6.2 |
| OQ-16 | Collapse behavior; does clicking a node also open the full record? | Owner (UX) | 4.6.4 |
| OQ-17 | Can an editor change their own record later? Can two editors claim one record? | Owner (Product) | 4.7.3 |
| OQ-18 | Search matching rules; empty-result behavior | Owner (Product/UX) | 4.8.2 |
| OQ-19 | Removed editor's records (keep?); invitation expiry/resend | Owner (Product) | 4.9.4–9.5 |
| OQ-20 | Include photos in GEDCOM export? | Owner (Product/Dev) | 4.10 |
| OQ-21 | Import owner-only? Unmapped GEDCOM fields dropped or kept as notes? | Owner (Product/Dev) | 4.11.5 |
| OQ-22 | Image/PDF: visible portion vs. whole tree | Owner (Product) | 4.12, SC-19 |
| OQ-23 | Devices (mobile?), expected tree size, hosting/budget | Owner (Product/Dev) | §7, §9 |
| OQ-24 | Outcome-level success: what would tell you this was worth building? | Owner (Product) | §13 |

_Answered during Stage 1: relationships derived from parents (OQ-3); link = pick existing as relative (OQ-4 core); multiple family editors, owner invites, owner-only delete (OQ-5); soft delete; name-only required with partial dates; concurrent-edit warning; block loops / warn on age; many spouses with status; all three import/export features; self-centered view; first-login prompt; import duplicate review; profile photo + gender avatar; contact details visible to all editors._
