# Vision Document — Family Tree Website

> **Status:** v0.23 (6.8, "How are they related?", added 2026-12-15, no ACs). v0.22: (6.3.9, three tree views, and 6.3.7 changed to follow the view, added 2026-12-15, no ACs). v0.21: (8.3, names in Marathi, and 5.2.3, a security question before deleting, added 2026-12-15, no ACs). v0.20: (6.3.6 to 6.3.8 added by the owner during construction, 2026-12-15; no ACs written for them). The Stage 3c fresh-session re-review is complete (2026-12-13). Review verdict: **READY** (see `review-family-tree.md`). All 211 ACs are signed off by the owner as QA; ready for the Gate. Re-review batches 1–4 are applied. No blocking open questions remain; OQ-55 (two setup checks) is non-blocking. All 211 ACs are signed (§14 note). §9 and §11 were re-confirmed by the owner as Dev. Earlier versions kept as `vision-doc-family-tree.v0.<n>.md`.
> **Source:** `family-tree.md` (owner's feature brief) + Stage 1 interview (4 rounds) + vision-doc-review answers (2026-12-12 to 2026-12-13, batches 0–7)
> **Gate (2026-12-13): GO.** Recorded by the owner as PM and Tech Lead. Stage 5 Story Refinement was **waived** by the owner (one-person project). Inputs: this document v0.18 and `story-family-tree.md`. Open at GO: OQ-55 only (non-blocking setup checks).
> **Mob:** Project owner, covering Product, Development, UX and QA (personal project)
> **Stage 2 (design-spec-reconciler):** No design spec exists yet. Run Stage 2 once one does, since this is a UI story.
> **Reference convention:** bare numbers (e.g. 2.7, 4.2) are Solution requirement numbers; `§n` is a document section; `§7.n` and `§9.n` are items inside §7 Additional Requirements and §9 Technical Architecture; `W6.n` is a Key Workflow (§6). _(§/W prefixes added v0.17; history entries keep their original wording.)_ Removed requirements keep their number, marked _Removed_, so references stay stable.
> **Scope note (v0.10):** **one user, the admin**, with full access, and **one family tree**. No user management, no multiple trees, no import and no export of any kind.

---

## 1. Vision

A private website where the owner records the family: each relative's details, photos and story, and exactly how everyone is related, so the family's history is kept in one place and can be browsed as an interactive tree centered on the owner.

_Drafted by the review from the owner's brief at the owner's request; confirmed by the owner, 2026-12-13 ("ok")._

## 2. Problem

Family knowledge — who is related to whom, dates, contact details, photos and stories — is held in people's memories and scattered across phones and papers. As older relatives pass away it is lost, and there is no single place where the whole family, across generations and both parents' sides, can be seen at once. _Drafted by the review from the owner's brief at the owner's request; confirmed by the owner, 2026-12-13 ("ok")._

## 3. Jira Discovery Ticket

N/A: personal project. The owner is the primary user, and the owner's own needs (captured in `family-tree.md` and the Stage 1 interview) are the discovery input.

## 4. Solution

1. **Add a person record.**
   1.1 **Full name** and **gender** are required to save. A record missing either is not saved, and the admin is told which is missing. All other fields are optional.
      1.1.1 Messages: no name gives **"Enter a full name."**; no gender gives **"Choose a gender."** When both are missing, both messages show.
      1.1.2 Leading and trailing spaces are removed from every text field before saving. A full name made only of spaces counts as missing (1.1.1). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      1.1.3 **Maximum lengths:** full name 100 characters, home address 500, contact number 20, alternate contact number 20, map location link 2,000 (story: 1.8.1). A longer value isn't saved and shows **"{Field name} can be up to {n} characters."**, e.g. "Full name can be up to 100 characters." _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      1.1.4 **Contact number format:** contact number and alternate contact number accept only digits, spaces and the characters + - ( ). Anything else shows **"Enter a contact number using digits, spaces and + - ( ) only."** _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      1.1.5 **A blocked save saves nothing:** when any rule in 1.1, 1.5.3, 1.6, 2.7–2.9 or 2.10 blocks a save, nothing on the form is saved, and everything the admin entered stays on the form so it can be corrected. Photos aren't part of a save (1.11.3), so a rejected photo (1.7.4) never blocks one. _(v0.17: was "The one exception is a rejected photo".)_ _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   1.2 Optional fields: birth date, contact number, alternate contact number, home address, map location link, alive/deceased status, death date, photos, story (1.8).
   1.3 **Gender** is required (1.1). A person has exactly one gender. The options are **Male** and **Female** only. Gender is used for the default avatar, relationship labels (brother/sister, etc.) and the father/mother rule (2.7.4).
   1.4 **Dates** (birth, death, marriage) may be full (day/month/year), year-only, or unknown.
   1.5 **Home address and map location.**
      1.5.1 **Home address** is a free-text field, kept alongside the map location link (1.5.2). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      1.5.2 **Map location link** is a separate optional field where the admin pastes a link to the location (e.g. a Google Maps share link). There is no map integration in this version (see §12).
      1.5.3 The map location link must be a valid web URL starting with `http://` or `https://`; both are accepted. A value that isn't a valid URL is rejected with **"Enter a valid web link starting with http:// or https://."**, and the whole save is blocked (1.1.5). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      1.5.4 On the person's record, the map location link is shown as a clickable link.
   1.6 **Status** is alive or deceased. When not specified, status is **alive**.
      1.6.1 When deceased, a death date can optionally be entered.
      1.6.2 When alive, no death date can be entered. When a deceased person with a death date is changed to alive, the death date is **cleared automatically**.
      1.6.3 _Removed (Owner, 2026-12-13): there is no over-120 rule._
      1.6.4 The admin can set any person's status to alive or deceased by hand, whatever their birth date. The site never changes a person's status by itself. A person saved with an old birth date and no status therefore shows as alive with their full age (e.g. born 1880 shows "Age 146") until marked deceased; this is accepted, since the owner removed the over-120 rule deliberately. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   1.7 **Photos:** a person can have several photos.
      1.7.1 **Limits:** up to 20 photos per person, 10 MB each, JPG, PNG or HEIC. HEIC photos (the iPhone default) must display in every supported browser (§7.3). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      1.7.2 One photo can be marked as the **profile photo**; it's shown on the person's tree node.
      1.7.3 When no profile photo is set, the node shows a **default avatar based on gender**. Deleting the profile photo returns the node to the default avatar. Uploading photos never sets a profile photo by itself; only marking one does. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      1.7.4 An upload that exceeds a limit or has an unsupported format is rejected with a message saying which limit; the rest of the record still saves. Messages: **"{file name} is larger than 10 MB."**, **"{file name} isn't a JPG, PNG or HEIC image."**, **"A person can have up to 20 photos."**
      1.7.5 **Stored size:** each photo is **compressed before it is saved**, so it is stored as a small file (_Owner, 2026-12-13: "compress uploaded photo before saving and save in less data size"_). It is stored and shown as a JPG at most 2,048 pixels on its longest side; smaller photos aren't enlarged. The uploaded original isn't kept. **The browser does the compression, before upload:** it shrinks the photo to at most 2,048 pixels on the longest side and turns it into a JPG of **at most 500 KB**. The server stores only that JPG. _Owner, 2026-12-13 (re-review batch 2: "Browser, ~500 KB max")._ The 10 MB limit in 1.7.1 applies to the file the admin picks, before compression.
      1.7.7 **Deleting a photo asks first:** **"Delete this photo? This can't be undone."** with **"Delete"** and **"Cancel"**. Choosing Cancel, or closing the message, deletes nothing. _Owner, 2026-12-13 (re-review batch 2)._ This keeps a free host's storage (§7.5) enough for thousands of photos, and makes HEIC photos display everywhere (1.7.1). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      1.7.6 **Storage full:** if the site's photo storage is full, the upload is rejected with **"Photo storage is full. Delete some photos to add more."**; the rest of the record still saves (as 1.7.4). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   1.8 **Story:** each person can have an optional **plain-text** story (notes about their life), shown on their full record (6.4).
      1.8.1 Maximum length is **2,000 characters**.
      1.8.2 Text beyond 2,000 characters is **cut off**: only the first 2,000 characters are saved. The save is not blocked. After such a save the admin sees **"Story was shortened to 2,000 characters."** No notice appears when the story is 2,000 characters or fewer. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      1.8.3 No formatting (bold, links, lists) is supported.
   1.9 **All text fields are plain text.** Full name, contact numbers, home address, map location link and story don't support markup. Whatever is typed is saved and shown exactly as typed; markup such as `<b>` or `<script>` is never interpreted or run. _Owner, 2026-12-13: "no need to add markup support"._
   1.10 _Message wording in 1.1.1, 1.1.3, 1.1.4, 1.5.3, 1.7.4, 1.7.6, 1.7.7, 1.8.2, 2.7–2.9, 4.2, 5.2.1, 7.2, 8.2, 9.2.1 and 9.2.6 was drafted by the review at the owner's request (Owner, 2026-12-13: "you can decide the error message"). A later design spec may restyle messages but not change what they say without updating this document._
   1.11 **What one Save covers** (the Add and Edit person form). _Owner, 2026-12-13 (re-review batch 1)._
      1.11.1 **Save** saves the person's fields, father, mother and spouse links (with status and marriage date) **together**. If any rule blocks the save, none of them is saved (1.1.5), and every message shows together (2.10).
      1.11.2 A person created on the spot as a father, mother or spouse (3.1) is created only if the whole save succeeds. If the save is blocked, they aren't created.
      1.11.3 **Photos act immediately, not on Save.** Uploading a photo, deleting a photo and "Make profile photo" take effect straight away, and Cancel doesn't undo them. They are available only for a person who has already been saved. On "Add person", photos are added after the first Save, from Edit.
      1.11.4 **Cancel** discards every change on the form that hasn't been saved, and saves nothing. Photo changes already made stay (1.11.3).
2. **Relationships.**
   2.1 The admin sets a person's **father** and **mother** directly. Each is optional.
   2.2 **Siblings** are worked out, not entered: people who share at least one parent. Half-siblings (one shared parent) are labeled the same as full siblings (6.6). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   2.3 **Grandparents** are worked out, not entered: paternal = father's parents; maternal = mother's parents.
   2.4 **Children** are worked out: anyone who lists this person as father or mother.
   2.5 When a parent is unknown, the relatives worked out through that parent (siblings via that parent, grandparents on that side) are empty. No placeholder people are created.
   2.6 **Spouses/partners:** a person can have several, each with a status of current, divorced or widowed, and an optional marriage date.
      2.6.1 A person can have **more than one current spouse** at the same time.
      2.6.2 A spouse link is **shared**: it shows on both people's records with the same status and marriage date, and changing or removing it from either record changes it for both. "Widowed" isn't checked against either spouse's status. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      2.6.3 **One link per couple.** Two people have at most one spouse link. A remarriage is recorded by changing that link's status back to current; the marriage date can be changed too. Adding the same pair again is blocked (2.7.6). _Owner, 2026-12-13 (re-review batch 2)._
      2.6.4 **Same-gender spouses are allowed.** Each spouse is labeled by their own gender (6.6.2, 6.6.3): a Male spouse is "Husband", a Female spouse is "Wife". _Owner, 2026-12-13 (re-review batch 2)._
   2.7 **Impossible links are blocked.** Each of the following is rejected with a message saying why, and nothing is saved:
      2.7.1 A father/mother link that would make someone their own ancestor. Message: **"This would make {full name} their own ancestor."**
      2.7.2 _Removed (Owner, 2026-12-13): setting the same person as both father and mother is already blocked by 2.7.4, since a person has one gender._
      2.7.3 A spouse link between a person and their own parent, child or sibling, and a parent link to someone who is already that person's spouse. Messages: **"{full name} can't be the spouse of their own {parent / child / sibling}."** and **"{full name} is already {other full name}'s spouse and can't also be their {father / mother}."**
      2.7.4 A father who isn't Male, or a mother who isn't Female. Messages: **"A father must be Male."** and **"A mother must be Female."**
      2.7.5 A person as their own spouse. Message: **"{full name} can't be their own spouse."** _Owner, 2026-12-13 (re-review batch 2)._
      2.7.6 A second spouse link between two people who already have one (2.6.3). Message: **"{full name} is already {other full name}'s spouse."** _Owner, 2026-12-13 (re-review batch 2)._
   2.8 **Parent born on or after child is blocked:** if a parent's birth date is the same as or after the child's, the link or date is rejected and nothing is saved. Message: **"A parent must be born before their child."** _(Same-date case added by Owner, 2026-12-13.)_
   2.9 **Invalid dates are blocked.** Each of the following is rejected with a message saying which date is wrong, and nothing is saved:
      2.9.1 A death date earlier than the person's birth date. Message: **"Death date can't be before the birth date."**
      2.9.2 A marriage date outside either spouse's lifetime (before their birth, or after their death). Message: **"Marriage date must be within both spouses' lifetimes."**
      2.9.3 A birth, death or marriage date in the future. Message: **"{Birth / Death / Marriage} date can't be in the future."**
      2.9.4 **Year-only dates in the same year:**
         2.9.4.1 Birth and death of the same person: if either date is year-only and both fall in the same year, the save is blocked (e.g. birth "1950", death "02/03/1950"). Message: **"Birth and death can't be in the same year when only the year is known."**
         2.9.4.2 Parent and child birth dates (2.8): if either date is year-only and both fall in the same year, the link or date is blocked (e.g. parent born "1950", child born "1950"). Message: **"A parent must be born in an earlier year than their child when only the year is known."**
         2.9.4.3 Marriage and death: a year-only marriage date in the same year as a spouse's death is **allowed** (e.g. married "1980", died "1980"). A year-only marriage date in the same year as either spouse's **birth** is blocked with "Marriage date must be within both spouses' lifetimes." _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
         2.9.4.4 **Full marriage date with a year-only birth or death:** the same rule as 2.9.4.3 applies. A full marriage date in the same year as a spouse's year-only **birth** is blocked with "Marriage date must be within both spouses' lifetimes." (e.g. born "1983", married 05/05/1983). A full marriage date in the same year as a spouse's year-only **death** is allowed (e.g. died "2015", married 01/06/2015). _Owner, 2026-12-13 (re-review batch 3)._
      2.9.5 **"Today"** means the date on the admin's own device. It's used for future dates (2.9.3) and ages (6.2.1). _Owner, 2026-12-13 (re-review batch 3)._
   _There are no warn-only checks: every date and link rule in 2.7–2.9 blocks._
   2.10 **Several rules at once:** when one save breaks more than one rule in 1.1, 1.5.3 and 2.7–2.9 _(1.5.3 added v0.17)_, every applicable message is shown together, and nothing is saved (1.1.5). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
3. **Link an existing person as a relative.**
   3.1 When setting a father, mother or spouse, the admin can either pick an existing person or create a new person (name and gender required, 1.1). Deleted people can't be picked (5.3).
   3.2 After linking, the two branches are joined and the tree redraws to show the connection.
   3.3 Replacing an existing father/mother link (e.g. changing who a person's father is) is allowed, with no confirmation step; a replacement can itself be replaced again. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   3.4 Linking is subject to the rules in 2.7–2.9.
   3.5 **Removing a link:** the admin can remove a person's father, mother or spouse link, setting it back to **unknown**. The other person stays; only the link is removed. Relatives worked out through a removed parent update as in 2.5.
   3.6 **Same names are allowed.** Two or more people can have the same full name; no warning is shown. _Owner, 2026-12-13 (re-review batch 3)._
   3.7 **The existing-person picker** is a search box that follows the search rules in 8.2 and never offers deleted people (5.3). Each entry shows the full name, the 6.2 line (e.g. "Age 76" or "1932 – 1998") and the profile photo or avatar, so people with the same name can be told apart. _Owner, 2026-12-13 (re-review batch 3)._
4. **Edit a person record.**
   4.1 The admin can change any field or relationship on any person.
   4.2 **Concurrent edits:** if a person was changed in another browser or on another device after the admin opened them here, saving shows **"This person was changed somewhere else after you opened them."** with the newer version and two buttons, **"Overwrite with my changes"** and **"Discard my changes"**. Overwrite saves this version; Discard keeps the newer one. No save silently overwrites a newer change. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
5. **Delete a person record.**
   5.1 Only the admin can delete (the admin is the only user, 9.2).
   5.2 **Deletion can't be undone.** No one can restore a deleted person in the site.
      5.2.1 **Confirmation:** before deleting, the admin is asked to confirm. Message: **"Delete {full name}? This can't be undone. {Full name} and all of their family links will be removed from the tree."** Buttons: **"Delete"** and **"Cancel"**. Choosing Cancel, or closing the message, deletes nothing. _Wording written by the review at the owner's request (Owner, 2026-12-13: "you can decide any message"); "for everyone" dropped (Owner, 2026-12-13). A later design spec may restyle it but not remove the confirmation._
      5.2.2 **Kept hidden, not erased:** a deleted person's data and links are kept in storage but hidden forever from every screen, search and picker (5.3). Recovering one is only possible outside the site.
      5.2.3 **Security question.** The confirmation for deleting a person also asks "Who is your favourite hero?". The person is deleted only when the answer is right, ignoring case and outer spaces; otherwise "That answer is not right. Nothing was deleted." is shown. _Owner, 2026-12-15._
   5.3 **No one can reuse a deleted record.** A deleted person no longer appears in the tree, in search (8) or in the link picker (3.1), and can't be picked as the admin's own record (7).
   5.4 A deleted person's links go with them. Relatives worked out through them disappear from views, as in 2.5. For example, a person whose father was deleted now has an unknown father.
   5.5 If the admin deletes their own record, they are immediately asked to pick or create their own record again (7.1). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   5.6 _Removed: answered by 5.2.1 and 5.2.2._
   5.7 _Removed: multiple trees are out of scope (§12)._
6. **View the tree.**
   6.1 After login, the tree opens centered on the **admin's own record** (7.1), showing their parents, spouse(s), siblings and children. _Confirmed by Owner, 2026-12-13._
   6.2 Each node shows full name and profile photo or default avatar, plus one of these, exactly as written:
      6.2.1 Alive with a birth date: **"Age {n}"**, where n is the age in whole years. With a year-only birth date, n is the current year minus the birth year (e.g. born "1950" shows "Age 76" in 2026). No "c." or other marker is added.
      6.2.2 Deceased with both dates known (full or year-only): **"{birth year} – {death year}"**, e.g. "1932 – 1998". No "c." or other marker is added.
      6.2.3 Alive with no birth date: **"Age unknown"**.
      6.2.4 Deceased with one date unknown: the unknown end shows as **"?"**, e.g. "? – 1998" or "1932 – ?".
      6.2.5 Deceased with both dates unknown: **"Deceased"**.
   6.3 **Expand/collapse button:** each node has an expand/collapse button.
      6.3.1 Expanding shows that person's parents, spouse(s), siblings and children (one more generation from them).
      6.3.2 Collapsing hides everything that expanding that node showed, **including anyone expanded further out from it**, except people another expanded node still shows (6.3.4).
      6.3.3 **Each person is drawn once.** When a person on screen is related in another way to someone else on screen (for example, the center person reappearing as a child when their father is expanded, or a marriage between cousins), the extra relationship is drawn as an additional line to the existing node, never as a second copy.
      6.3.4 Collapsing a node hides only the people that no other expanded node still shows. The center person is never hidden.
      6.3.5 The center node starts **expanded** (its button shows "−"). _6.3.2 change and 6.3.3–6.3.5: Owner, 2026-12-13 (re-review batch 3)._
      6.3.6 **A husband or wife is always beside their spouse.** Everyone on screen has their spouse(s) shown next to them without being expanded, and the centre person keeps theirs when collapsed. The spouse's own relatives appear only when the spouse is expanded. A married couple is drawn side by side. _Owner, 2026-12-15._
      6.3.7 **Expand all / Collapse all.** Two buttons above the tree. "Expand all" shows everyone in the chosen view (6.3.9), each of them expanded; "Collapse all" returns the tree to how it opens (6.3.5). Collapsing changes only what is on screen, never the stored people or links. This is the one case where the whole family is loaded at once (9.5); the Extended Family and Relationship views also load it to label the cards. _Owner, 2026-12-15; per view since v0.22._
      6.3.8 **A "+" with nothing to show says so.** When expanding a node would show nobody who isn't already on screen, its button is dimmed, and pressing it says "Everyone directly related to {full name} is already on the tree." _Owner, 2026-12-15._
      6.3.9 **Three views.** A selector above the tree offers **Surname Family** (the default), **Extended Family** and **Relationship**. Switching keeps the centre person; the view is kept in the address. Every view starts as the tree opens (6.3.5) and differs in what "Expand all" shows and what the cards say. Family membership is worked out only from parent and spouse links, never from the last name. _Owner, 2026-12-15._
         6.3.9.1 **The family.** The centre person's family starts at their oldest known ancestor up the father line (the mother line where no father is known). Its own people are that ancestor and every descendant, through sons and daughters alike.
         6.3.9.2 **Surname Family.** The family's own people, everyone they married, and the other parent of each of their children. A married daughter appears with her husband and their children, but her husband's parents, brothers and sisters do not. The same rule holds at every generation. Centred on the husband, his own family shows him and the same children: nobody is stored twice. A card shows "Married in" for someone who married into the family, and "née {father's last name}" for a daughter whose last name differs from her father's. The family's name ("Chinchwade family") is shown above the tree.
         6.3.9.3 **Extended Family.** The Surname Family, and for everyone who married in, their parents, brothers and sisters (each with their husband or wife). One step out, never further. Their cards show "{last name} family".
         6.3.9.4 **Relationship.** The centre person (marked "Selected"), their parents, grandparents, parents' brothers and sisters, brothers and sisters with their spouses and children, spouses with the spouse's parents, brothers and sisters, and children with their spouses and children. Each card shows the relation, e.g. "Brother-in-law", "Niece", "Paternal Grandfather".
         6.3.9.5 Every card other than the centre has a "Show their family" button that centres the tree on that person in the same view. Marriage lines are thicker and rose-coloured; brothers and sisters are also joined by a dotted line; a key to the three kinds of line is shown on larger screens.
   6.4 **"View details" button:** each node has a **"View details"** button that opens the person's full record. Clicking or tapping anywhere else on a node does nothing. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   6.5 The full record shows every field, including contact numbers, home address, map location link and story, for both living and deceased people.
   6.6 **Relatives on the full record:** the full record lists the person's relatives, each with a label. _Owner, 2026-12-13._
      6.6.1 Labels: **Father**, **Mother**, **Brother** / **Sister** (2.2), **Paternal Grandfather**, **Paternal Grandmother**, **Maternal Grandfather**, **Maternal Grandmother** (2.3).
      6.6.2 Children are labeled **Son** / **Daughter** (2.4), and spouses **Husband** / **Wife** followed by the status in brackets, e.g. "Wife (current)", "Husband (divorced)" (2.6). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      6.6.3 Labels that depend on gender use the relative's gender (1.3): a Male sibling is "Brother", a Female sibling is "Sister".
      6.6.4 A relative who is unknown (2.5) or deleted (5.4) isn't listed.
      6.6.5 **Order.** Relatives are listed in this order: Father, Mother, spouses, siblings, children, then grandparents (Paternal Grandfather, Paternal Grandmother, Maternal Grandfather, Maternal Grandmother). Siblings and children are listed oldest first by birth date, and spouses by marriage date, earliest first. People with no date come last. Ties, and people with no date, are in alphabetical order by full name. Two dates that can't be told apart (e.g. a year-only date and a full date in the same year) count as a tie. In the tree, siblings, children and spouses are drawn left to right in the same order. _Owner, 2026-12-13 (re-review batch 4); the tie wording is the review's reading of "then alphabetical"._
   6.7 **Where the view goes.** _Owner, 2026-12-13 (re-review batch 1)._
      6.7.1 After a new person is saved from "Add person", the view centers on them, showing them and one generation around them (as in 6.1), even when they have no links.
      6.7.2 After the person the view is centered on is deleted, the view returns to the admin's own record (6.1). If the deleted person was the admin's own record, 5.5 applies instead.
      6.7.3 Selecting a search result (8.1) centers the view on that person and shows one generation around them, as in 6.1.
   6.8 **How are they related?** A screen where the admin picks two people and sees what each is to the other, e.g. "Ramdas is Sachin's father" and "Sachin is Ramdas's son", with the chain of people that joins them; each person in the chain opens their record. It is opened from the tree's top bar ("Find relation", starting from the centre person) and from any record but the own record ("How are we related?", starting from the own record). Swap turns the question round. Relations are worked out from the father, mother and spouse links along the closest chain, a marriage counting slightly more so that a blood relation wins a tie; nothing is stored. _Owner, 2026-12-15._
      6.8.1 **Words.** A relation with a word of its own is named in English and Marathi: parents, children, spouses, siblings, grandparents and grandchildren (with greats), uncles, aunts, cousins, nephews and nieces with the side they are on (काका, मामा, आत्या, मावशी; चुलत, मामे, आत्ये, मावस), in-laws from each side (सासरे, सासू, जावई, सून, वहिनी, मेहुणे, मेहुणा, मेहुणी, दीर, नणंद, जाऊ, साडू, व्याही, विहीण) and step relations. A brother or sister is "elder" or "younger" when birth dates tell (मोठा, धाकटा), and "half" when only one parent is shared. An ended marriage shows as "Former" or "Late" husband or wife. The Marathi words, and a common second word shown beside them (वडील, किंवा बाबा), follow the owner's reference list of 2026-12-15: नाना / नानी for the mother's parents; खापरपणजोबा and खापरपणतू four generations away; आजोबांचे भाऊ for a grandfather's brother; थोरले / धाकटे काका and मोठे / धाकटे मामा by age; आत्याचे पती and मावसा; नंदोई; जेठ for a husband's elder brother; वहिनी for an elder brother's wife and भावजय for a younger one's. A brother's child is a पुतण्या / पुतणी and a sister's a भाचा / भाची, for a man and a woman alike; a spouse's nephew or niece takes the spouse's word. A half-brother is "एक पालक समान असलेला भाऊ" (सावत्र भाऊ); a stepbrother, with no parent shared, is सावत्र भाऊ. On the father's side one generation further out: चुलत काका / काकू / आत्या for a father's cousin, चुलत पुतण्या / पुतणी and चुलत भाचा / भाची for a cousin's child, and चुलत भाऊ / बहीण for a second cousin. Adoption is not recorded, so adoptive relations are not named. _Owner, 2026-12-15._
      6.8.2 **No word.** Otherwise the chain is spelled out, e.g. "Pooja is Sachin's sister's son's wife" / "पूजा ही सचिनच्या बहिणीच्या मुलाची पत्नी आहे".
      6.8.3 **Both.** When the closest chain goes through a marriage and a blood relation also exists (married cousins), the blood relation is shown too, as "Also: …".
      6.8.4 **Language.** The relation word and sentence follow the language chosen in 8.3, with the other language shown smaller underneath. Sentences use first names.
      6.8.5 Two people with no chain between them show "No connection found in the tree yet."; picking the same person twice says so.
7. **First login / admin's own record.**
   7.1 On first login, the admin is asked to pick their own record or create one. The prompt can't be skipped: the tree isn't shown until the admin has an own record. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   7.2 When the tree has no people yet, the prompt offers only "create", with the message **"Your family tree is empty. Add yourself as the first person."** _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   7.3 _Removed: only one user, so no record can be claimed twice._
8. **Search for a person by name.**
   8.1 Search returns matching people (never deleted ones, 5.3), and selecting a result centers the view on that person (6.7.3).
   8.2 Search matches any part of the full name, ignoring upper/lower case and leading/trailing spaces. Results are listed alphabetically by full name, and each shows the full name, the 6.2 line and the profile photo or avatar (as 3.7). With no match, **"No people found."** is shown. There are no maiden or other names to search (no such field). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   8.3 **Names in Marathi.** A dropdown on top offers Marathi and English; Marathi is the default, and the choice is kept on the device. Only names change, and relation words on the relation screen (6.8.4). They are typed in English; each word of a name has one saved Marathi spelling, guessed by Google's typing service (only the word is sent) and correctable on a person's record, which changes it for everyone with that word. A word with no spelling yet shows in English. While Marathi is chosen, the Add and Edit form has a Marathi box for each name word, saved with the person and marked checked, and a "Check spellings" page lists every unchecked word to correct and confirm together. _Owner, 2026-12-15._
9. **Access.**
   9.1 The site is private: nothing can be seen without logging in.
   9.2 **Single admin user.** There is exactly one user, the **admin**, with full access to everything in this document. There are no other accounts, roles or user screens (§12).
      9.2.1 The admin signs in with a **username** and **password**. A wrong username or password gives no access, and shows **"Username or password is incorrect."** The same message is used for both, so it doesn't reveal which one was wrong. The username ignores upper/lower case and leading/trailing spaces; the password must match exactly. _(Username rule: Owner, 2026-12-13, re-review batch 2.)_
      9.2.2 **The admin account is managed outside the site.** The owner sets the username and the password hash (9.2.4) directly in the database, and changes or resets them there.
      9.2.3 The site must NOT have any screen or action to create the account, change the password or recover a forgotten password.
      9.2.4 **The password is stored as a hash, never as the password itself.** Signing in checks the typed password against the hash. Anyone who reads the database or a backup sees only the hash, which can't be turned back into the password and can't be used to sign in. _Owner, 2026-12-13: "hash" (replaces the earlier plain-text decision)._
      9.2.7 **Making a hash:** the site comes with a small command that asks for a password and prints its hash, for the owner to paste into the database (9.2.2). Hashing the same password twice gives different hashes, and both work. A forgotten password is replaced by making a hash of a new one; the old password can't be recovered. _Owner, 2026-12-13: "hash" (replaces the earlier plain-text decision)._
      9.2.5 **Staying signed in and signing out:** after signing in, the admin stays signed in on that browser for 30 days, then is asked to sign in again. A **"Sign out"** button on every screen ends the session at once and returns to the sign-in screen. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
      9.2.6 **Too many wrong attempts:** after 5 wrong sign-in attempts within 15 minutes, every sign-in attempt, even a correct one, is refused for the next 15 minutes with **"Too many attempts. Try again in 15 minutes."** _Decided by the review because the password is the only protection on the site; confirmed by the owner, 2026-12-13._
         9.2.6.1 A correct sign-in, when sign-in isn't locked, resets the count of wrong attempts to zero.
         9.2.6.2 Attempts made during a lock are refused, aren't counted, and don't extend the lock. _9.2.6.1–9.2.6.2: Owner, 2026-12-13 (re-review batch 2)._
      9.2.8 **Changing the password ends every session.** When the owner replaces the password hash in the database (9.2.2), every browser that was signed in is signed out; its next action shows the sign-in screen. _Owner, 2026-12-13 (re-review batch 2)._
   9.3–9.6 _Removed (Owner, 2026-12-13): editors, viewers, user screens, deactivation and role changes are out of scope (§12). Their requirement text is in v0.7._
10. _Removed (Owner, 2026-12-13): GEDCOM export is out of scope, along with all other exports (§12)._
11. _Removed: GEDCOM import is out of scope (§12)._
12. _Removed (Owner, 2026-12-13): tree as image/PDF/print is out of scope (§12)._
13. _Removed (Owner, 2026-12-13, "for now keep only single tree"): multiple family trees are out of scope (§12). The site holds **one family tree**; every person belongs to it. The v0.9 text of 13.1–13.6 is in the change log's v0.9 entry._

## 5. User and Roles

| Role | Who | Can do | Cannot do |
|---|---|---|---|
| Admin | The project owner; the only user | Everything in §4: add, edit, link, unlink and delete people; search; view | Restore a deleted person in the site (5.2); change or reset the password in the site (9.2.3) |

No other users. No public or anonymous access.

## 6. Key Workflows

**W6.1 Add a person:** Admin opens "Add person", enters name and gender (required) and any optional fields including a story, optionally sets father/mother/spouse (new or existing), and saves; the view centers on the new person (6.7.1). Photos are added afterwards from Edit, and each upload takes effect at once (1.11.3). Cancel discards the unsaved form (1.11.4). _Failure paths: any blocked rule saves nothing, including a new parent or spouse created on the form (1.11.1, 1.11.2); no name or no gender, then can't save (1.1); invalid map link, then rejected (1.5.3); story over 2,000 characters, then cut off (1.8.2); bad photo, then that photo is rejected (1.7.4); impossible link, then blocked (2.7); parent born after child, then blocked (2.8); invalid date, then blocked (2.9)._

**W6.2 Set or remove relationships:** Admin sets a father or mother; siblings, grandparents and children update automatically. The admin can also remove a father, mother or spouse link, setting it back to unknown (3.5). _Negative: unknown parent leaves that side empty (2.5); impossible link blocked (2.7)._

**W6.3 Record a spouse:** Admin adds a spouse with a status and an optional marriage date; a person can have several, including several current ones. _Negative: a spouse who is the person's parent, child or sibling is blocked (2.7.3); the person themself, or someone already their spouse, is blocked (2.7.5, 2.7.6); a remarriage changes the existing link back to current (2.6.3); a marriage date outside either spouse's lifetime is blocked (2.9.2)._

**W6.4 Link existing person:** When setting father/mother/spouse, the admin picks an existing person; the branches join and the tree redraws. _Deleted people aren't offered (5.3)._

**W6.5 Edit a person:** Admin opens the person with "View details" (6.4), changes fields and saves. Changing a deceased person to alive clears their death date (1.6.2).

**W6.6 Delete:** Admin chooses delete on a person and confirms (5.2.1). The person and their links disappear and can't be restored or reused (5.2–5.4). If the view was centered on them, it returns to the admin's own record (6.7.2). _Negative: Cancel or closing the message deletes nothing._

**W6.7 Browse the tree:** Admin logs in; the tree centers on their own record (6.1); they use a node's expand/collapse button to show or hide one more generation (6.3), or "View details" to open a record (6.4).

**W6.8 First login:** Admin picks or creates their own record (7.1).

**W6.9 Search:** Admin searches by name and selects a result; the view centers on that person, with one generation around them (6.7.3).

**W6.10** _Removed: managing users (§12)._

**W6.11** _Removed: GEDCOM export (§12)._

**W6.12** _Removed: GEDCOM import (§12)._

**W6.13** _Removed: image/PDF export (§12)._

**W6.14** _Removed: viewers (§12)._

**W6.15** _Removed: multiple trees (§12)._

**W6.16 Sign in:** Admin opens the site, enters username and password, and gets in; the tree opens (6.1). They stay signed in for 30 days or until they choose "Sign out" (9.2.5). _Negative: wrong username or password, no access (9.2.1); 5 wrong attempts in 15 minutes lock sign-in for 15 minutes (9.2.6). A forgotten password is reset by the owner directly in the database (9.2.2)._

## 7. Additional Requirements

7.1 Private site; authentication required for every page and photo (photos must not be viewable through a guessable public link).
   7.1.1 **Requests from other websites are refused.** The site accepts changes only from its own pages. A request sent from another website, even while the admin is signed in, is refused and changes nothing. The session cookie is sent only over HTTPS and can't be read by scripts on the page. _Owner, 2026-12-13 (re-review batch 2)._
7.2 The admin's username and password hash are stored in the site's database (9.2.4), and are maintained there directly by the owner (9.2.2, 9.2.7).
7.3 **Devices:** the site works on both desktop and phone browsers. Every workflow in §6 can be completed on a phone-sized screen. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   7.3.1 **Phone browsers:** current Safari and Chrome. _Owner, 2026-12-13; "current versions" decided by the review._
   7.3.2 **Desktop browsers:** current Chrome, Edge and Safari. _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
7.4 **Scale:** there is no fixed limit on the number of people.
   7.4.1 **Planning size:** up to **5,000 people** in the tree.
   7.4.2 **Speed:** at that size, the tree opens in **under 2 seconds**. This is a **design target only and is not tested** (Owner, 2026-12-13: "no need to test speed"). It guides §9; it has no acceptance criterion.
7.5 **Cost:** hosting is **free**, on **Cloudflare's free plan** (§9.2). If a free limit is ever reached, the cheapest paid option is used. _Owner, 2026-12-13: "hosting budget is very less and cheap. free is possible"; "choose cloudflare"._ Photo storage is the limit most likely to be reached — Workers KV's free 1 GB, about 1,900 photos (§9.2) — and 1.7.5 and 1.7.6 cover it.
7.6 **Backups** (the owner asked the review to choose where, 2026-12-13). _Decided by the review on the owner's request; confirmed by the owner, 2026-12-13. See "Review decisions"._
   7.6.1 **Weekly, automatic:** every week the database is copied automatically into a separate, private backup storage area in the same Cloudflare account. The 4 most recent weekly copies are kept; older ones are removed. **Photos are not copied weekly:** the weekly copy is the database alone, and photos are kept safe by the owner's monthly download (7.6.2). _Owner, 2026-12-13: "Database only, weekly" — chosen because R2's free 10 GB needs a card on file, and copying photos inside Workers KV would store every photo twice in the same free 1 GB, roughly halving how many photos the site can hold (§9.2). This replaces "Photos are copied weekly too: every photo added since the last copy goes into the same backup area" and the rule that a deleted photo stays in the backup area for 4 weeks (both Owner, 2026-12-13, re-review batches 2 and 3, OQ-64)._
   7.6.2 **Monthly, by the owner:** once a month the owner downloads the latest database copy and all photos to their own personal cloud drive (for example Google Drive or OneDrive, whichever they already use) and keeps a copy on their own computer. This keeps a copy outside Cloudflare, in case the Cloudflare account itself is lost.
   7.6.3 **Kept private:** backups hold everyone's contact details, addresses and photos, so every backup must be kept private: never in a shared or public folder, and never sent to anyone. (The password is in them only as a hash, 9.2.4.)
   7.6.4 **Restorable:** a backup can be loaded into an empty database and gives back the same people, links and stories, and the photo list; the photo files themselves come from the monthly download (7.6.2, as changed by the owner on 2026-12-13 in 7.6.1).

## 8. UX Details

> _Drafted by the review on the owner's request and confirmed by the owner as UX, 2026-12-13 ("ok"). This is a text screen list, not a design spec: there are no mock-ups, colors or exact placement. Where a later design spec disagrees on visual detail (labels, order, placement, states), the design spec wins; wording fixed in §4 stays._

**8.1 Screens**

| Screen | Contents, in order | States |
|---|---|---|
| Sign-in | Username, password, "Sign in" button. No other links (9.2.3) | Error line under the button: 9.2.1 or 9.2.6 message |
| Own-record prompt | Heading "Who are you in this tree?"; search box and list to pick a person; "Create my record" button | Empty tree: only the 7.2 message and "Create my record" |
| Tree | Top bar: search box, "Add person", "Sign out". Tree area centered on the own record (6.1) | Search results drop down under the box; "No people found." when none (8.2) |
| Add / Edit person | Full name*, Gender* (Male / Female), Birth date, Alive / Deceased, Death date (shown only when Deceased, 1.6), Contact number, Alternate contact number, Home address, Map location link, Story (with a "{n} / 2,000" counter), Father, Mother, Spouses (each with status and marriage date), Photos (Edit only; photo actions apply at once, 1.11.3). "Save" and "Cancel" (1.11) | Each message from §4 shows under its field; messages not tied to one field show at the top. All of them show at once (2.10) |
| View details | Photo (profile or avatar), full name, every field (6.5), story, map link as a clickable link that opens in a new tab, labeled relatives (6.6), photo gallery. Buttons "Edit" and "Delete" | Empty fields are left out rather than shown blank |
| Delete confirmation | 5.2.1 message (person) or 1.7.7 message (photo), "Delete" and "Cancel" | — |
| Concurrent edit | 4.2 message, the newer version beside the admin's changes, the two 4.2 buttons | — |

**8.2 Tree node:** profile photo or gender avatar, full name, the 6.2 line, and two buttons: expand/collapse (shows "+" when collapsed, "−" when expanded) and "View details". Parents sit above, children below, siblings and spouses beside. Spouses are joined by a line: a current marriage shows a heart on it, and an ended one is labeled "Divorced" or "Widowed" (Owner, 2026-12-15). Each person appears once; extra relationships are extra lines (6.3.3). The center node starts expanded (6.3.5). The existing-person picker on the Add / Edit form is a search box whose entries show name, the 6.2 line and photo or avatar (3.7).

**8.3 Dates:** entered as three boxes (day, month, year); the year alone may be filled for a year-only date (1.4). Shown as dd/mm/yyyy, or the year alone.

**8.4 Photos:** the photo gallery shows thumbnails; each has "Make profile photo" and "Delete" (Delete asks first, 1.7.7). The current profile photo is marked "Profile". Upload uses the device's file or camera picker.

**8.5 Phone (§7.3):** the same screens in one column. The tree can be dragged and pinch-zoomed. Buttons are at least 44 × 44 pixels so they can be tapped.

## 9. Technical Architecture

> _Drafted by the review on the owner's request and confirmed by the owner as Dev, 2026-12-13 ("ok"), interface level only. Cloudflare's free limits are checked on its pricing page during setup (§9.2)._

**9.1 Shape:** one web application. The browser runs the screens (§8). A small server API (§11) does all reading and writing, applies every rule in §4, and is the only thing that can reach the database and photo storage. All traffic is over HTTPS.

**9.2 Host (§7.5): Cloudflare's free plan.** _Owner, 2026-12-13: "choose cloudflare"._ **One Worker serves both the screens and the API** from the same web address (Cloudflare Workers with static assets; changed in v0.18, confirmed by the owner as Dev, 2026-12-13, replacing "Pages serves the screens, Workers runs the API"). D1 is the database and **Workers KV holds the photos** (_Owner, 2026-12-13: R2 asks for a debit card, which this project won't give; "Workers KV is fine"_ — replacing "R2 holds the photos"). It doesn't pause when unused; KV's free storage (1 GB) holds about 1,900 files at the 1.7.5 size of 500 KB at most, and photos are not copied into the backup area (§7.6.1), so that is about 1,900 photos; and the owner can edit the admin row in D1 from the dashboard console, as 9.2.2 needs. The free limits are checked on Cloudflare's pricing page during setup; if storage runs out, 1.7.6 applies.

**9.3 Data held:** the fields the API exchanges are in §11. The database layout is _parked_ (`parked-implementation-detail.md`, owner approved 2026-12-13). Photos sit in private photo storage, not in the database.

**9.4 Interface rules:**
- **Derived relatives (2.2–2.4)** are worked out when read and never stored.
- **Delete (5.2.2):** no API call restores a deleted person.
- **Photo privacy (§7.1):** photos are served only through the API, to a signed-in session, never from a public storage address.
- **"Today" (2.9.5):** the browser sends the device's date with each save, and the server uses it for the future-date rule (2.9.3).
- **Photo compression (1.7.5)** runs in the browser before upload (Owner, 2026-12-13). The API accepts only a JPG of at most 500 KB and 2,048 pixels. Chrome and Edge can't read HEIC by themselves, so the page itself must decode HEIC before compressing.
- **Password hash (9.2.4):** use the strongest setting that fits the free plan's per-request CPU limit. It is checked by the owner as Dev during setup (OQ-55, non-blocking).

**9.5 Opening quickly at 5,000 people (§7.4.2, design target):** the tree loads only the people on screen: the own record and one generation around it (6.1). Each expand fetches one more generation (6.3). Search runs on the server. No screen loads the whole tree at once.

**9.6 Backups (§7.6):** a weekly database copy goes into a separate private storage bucket, which keeps 4 copies (§7.6.1). The owner downloads the copy monthly, with the photos (§7.6.2). New photos are copied weekly too (§7.6.1). _The mechanism is parked. How the weekly copy runs on the free plan is checked by the owner as Dev during setup (OQ-55, non-blocking). If it can't run free, this is raised before launch._

## 10. API Integration

**None.** The site calls no outside service. The map location link is stored and shown as a plain link; following it is the browser's job (1.5). Map service, email, GEDCOM import and all exports are excluded (§12). _Confirmed by the owner, 2026-12-13 ("ok")._

## 11. API Resources

> _Drafted by the review on the owner's request, interface level. Confirmed by the owner, 2026-12-13 ("ok")._

Every endpoint except sign-in needs a signed-in session; without one it returns **401** and no data (9.1). When a rule blocks a save, the API returns **422** with `{"errors": [{"field": "<name or null>", "message": "<the §4 message>"}]}`, listing every broken rule (2.10). The messages are the exact strings in §4.

| Method and path | Does | Success | Other results |
|---|---|---|---|
| `POST /api/session` `{username, password}` | Sign in (9.2.1) | 204, sets the session cookie | 401 with the 9.2.1 message; 429 with the 9.2.6 message |
| `DELETE /api/session` | Sign out (9.2.5) | 204 | — |
| `GET /api/me` | The admin's own record id (7.1) | 200 `{ownPersonId}` (null if none) | — |
| `PUT /api/me` `{ownPersonId}` | Set own record (7.1) | 200 | 422 if the person is deleted (5.3) |
| `GET /api/people?search={text}` | Search (8.2) | 200, a list of PersonSummary, alphabetical | — |
| `GET /api/people/{id}/around` | A person and one generation around them, for the tree (6.1, 6.3) | 200 `{people: [PersonSummary], links: [...]}` | 404 if missing or deleted |
| `GET /api/people/{id}` | Full record (6.5, 6.6) | 200 Person | 404 if missing or deleted |
| `POST /api/people` PersonInput | Add (1), with parents and spouses in the same call (1.11.1) | 201 Person | 422 (nothing created, including new relatives, 1.11.2) |
| `PUT /api/people/{id}` PersonInput plus `version` | Edit (4), including parent and spouse changes (1.11.1, 2.6.2, 3.5) | 200 Person | 409 `{current: Person}` (4.2); 422 (nothing saved) |
| `DELETE /api/people/{id}` | Delete (5) | 204 | 404 |
| `POST /api/people/{id}/photos` (file upload: the browser-compressed JPG, 1.7.5) | Add photo (1.7) | 201 Photo | 413 (over 500 KB or 2,048 px), 415 (not JPG), 422 (20 photos), 507 (storage full, 1.7.6), each with its §4 message. The 10 MB and format messages in 1.7.4 are shown by the browser before upload |
| `PUT /api/people/{id}/profile-photo` `{photoId}` | Set or clear the profile photo (1.7.2, 1.7.3) | 200 | 422 |
| `DELETE /api/photos/{id}` | Delete photo | 204 | — |
| `GET /api/photos/{id}` | Photo file (§7.1) | 200 JPG | 401 when not signed in |

**PersonInput:** `fullName`, `gender` (`MALE` / `FEMALE`), `birthDate`, `status` (`ALIVE` / `DECEASED`), `deathDate`, `contactNumber`, `alternateContactNumber`, `homeAddress`, `mapLink`, `story`, `father`, `mother`, `spouses`. `father` and `mother` are each `{id}` (an existing person), `{new: {fullName, gender}}` (created only if the save succeeds, 1.11.2), or null (unknown). `spouses` is the full list, each `{person: {id} or {new: {fullName, gender}}, status (CURRENT / DIVORCED / WIDOWED), marriageDate}`. Leaving a spouse out of the list removes that link (3.5), and a change shows on both records (2.6.2). Dates are `{year, month, day}`, or `{year}` alone for a year-only date, or null. Photos aren't in PersonInput; they use the photo endpoints, which act immediately (1.11.3). _§11 changed in v0.17 for the single-save model; the two spouse endpoints are parked. Owner to re-confirm as Dev._
**Person:** PersonInput plus `id`, `version`, `profilePhotoId`, `photos`, `spouses` (each with status and marriage date), `relatives` (each `{label, personId, fullName}`, labels as in 6.6), and `storyShortened` (true right after a save that cut the story, 1.8.2).
**PersonSummary:** `id`, `fullName`, `gender`, `nodeLine` (the 6.2 text), `profilePhotoId`.

## 12. Out of Scope

**Excluded** (each decided by Owner):
- **Google Maps (or any map service) integration:** no place lookup, map picker, embedded map or pin. Map location is a pasted link only (1.5.2). _2026-12-12._
- **Invitation system:** no invitation emails, invite expiry or re-sending. _2026-12-12._
- **GEDCOM import.** _2026-12-13._
- **All exports:** no GEDCOM export, no image or PDF of the tree, no printing (10, 12). _2026-12-13._
- **Restoring deleted people:** there is no restore or undo for a delete (5.2). _2026-12-13._
- **User management and every role except admin:** no editors, no viewers, no user screens, no deactivation, no role changes. _2026-12-13 (reverses the 2026-12-12 decision to add viewers)._
- **Managing the admin account in the site:** no account setup, password change or password recovery screens (9.2.3). _2026-12-13._
- **Public sharing / anonymous links.** _2026-12-13._
- **Change history / audit log.** _2026-12-13._
- **Adoption, step-parent and guardian relationships.** Only father, mother and spouse links exist (2). _2026-12-13._
- **Notifications** (birthdays, edit alerts, anything else). _2026-12-13._
- **Multiple family trees:** the site holds one tree (13). _2026-12-13 ("for now"; reverses the same day's decision to allow several)._

No candidates left undecided. Moved **in** scope on 2026-12-13: stories per person (1.8).

## 13. Success Criteria

_Behavior-level criteria (one per distinct behavior) are below. Outcome-level measures, checked after the site is in use, are Success Metrics, not ACs:_

- **SM-ft-1:** within three months of launch, the tree holds at least three generations on both the owner's father's and mother's sides.
- **SM-ft-2:** the owner can answer "how is X related to me?" for anyone in the tree from the site alone, without asking a relative.

_SM-ft-1 and SM-ft-2 were drafted by the review at the owner's request; confirmed by the owner, 2026-12-13 ("ok")._

| # | Behavior | Observable success |
|---|---|---|
| SC-1 | Add person (1) | A person with only a name and gender can be saved, and the view centers on them (6.7.1); a person missing either can't be saved. |
| SC-2 | Node display (6.2) | In 2026, a living person born "1950" shows "Age 76"; a deceased person with years 1932 and 1998 shows "1932 – 1998"; one with an unknown birth shows "? – 1998"; one with both dates unknown shows "Deceased"; a living person with no birth date shows "Age unknown". |
| SC-3 | Deceased/death date (1.6) | A death date can be entered only when status is deceased; changing a deceased person to alive clears their death date. |
| SC-4 | Photos & avatar (1.7) | A person's profile photo shows on their node; with none, a gender-based avatar shows. |
| SC-5 | Derived relatives (2.2–2.5) | Setting two people's father to the same person makes them appear as siblings, with no manual sibling entry. |
| SC-6 | Spouses (2.6) | A person can show a former and a current spouse with distinct statuses, and can have two current spouses at once; a couple has one link, and same-gender spouses can be recorded. |
| SC-7 | Impossible links (2.7) | A link that would make someone their own ancestor, make a parent, child or sibling a spouse, make a person their own spouse, link the same couple twice, or set a Female father or Male mother is rejected, and the tree is unchanged. |
| SC-8 | Parent born on or after child (2.8) | Setting a parent born on or after their child's birth date is rejected, and nothing is saved. |
| SC-9 | Link existing (3) | Choosing an existing person as a father joins two branches without creating a duplicate; people with the same name can be told apart in the picker. |
| SC-10 | Concurrent edit (4.2) | When the same person is saved from two places, the second save shows the newer version and nothing is overwritten unless the admin chooses to. |
| SC-11 | Delete (5) | After confirming, a deleted person disappears from the tree, search and the link picker, and no action in the site brings them back; cancelling the confirmation deletes nothing. |
| SC-12 | _Removed: delete restricted to one role._ | — |
| SC-13 | Own record (6.1, 7) | On first login the admin is prompted to pick or create their own record; after that, the tree opens centered on it. |
| SC-14 | Expand/collapse (6.3) | A node's expand button reveals that person's parents, spouses, siblings and children; its collapse button hides them again, including anyone expanded further out from them, unless another expanded node still shows them; nobody is drawn twice. |
| SC-15 | Search (8) | Searching a name and selecting a result centers the view on that person. |
| SC-16 | Private access (9.1, §7.1.1) | A visitor who isn't logged in can't see any person or photo, and a request from another website can't change anything even while the admin is signed in. |
| SC-17, SC-18, SC-19 | _Removed: GEDCOM export, GEDCOM import, image/PDF (§12)._ | — |
| SC-20, SC-21 | _Removed: viewers (§12)._ | — |
| SC-22 | Map link (1.5.2–1.5.4) | A pasted valid map URL shows as a clickable link on the record; a value that isn't a URL is rejected. |
| SC-23 | _Removed: over-120 rule (1.6.3)._ | — |
| SC-24 | Invalid dates (2.9) | A death date before the birth date, a marriage date outside either spouse's lifetime, a future date (by the device's date), or a same-year year-only birth/death or parent/child birth pair can't be saved; a marriage in the same year as a death can. |
| SC-25 | Remove link (3.5) | Removing a person's father leaves both people in place, unlinked, and the siblings worked out through that father disappear. |
| SC-26, SC-28 | _Removed: deactivation, role changes (§12)._ | — |
| SC-27 | Admin sign-in (9.2) | The admin's username and password give access; any other combination gives none; the site offers no way to change or recover the password; the database never holds the password itself. |
| SC-29 | Story (1.8) | A 2,000-character plain-text story saves in full and shows on "View details"; a longer one is saved as its first 2,000 characters. |
| SC-30 | _Removed: multiple trees (§12)._ | — |
| SC-31 | Phone (§7.3) | Every workflow in §6 can be completed on a phone browser. |
| SC-32 | Speed (§7.4) | _Design target only, not tested (Owner, 2026-12-13); no AC._ |
| SC-33 | View details (6.4, 6.6) | A node's "View details" button opens that person's full record with every field and their labeled relatives, in the 6.6.5 order. |
| SC-34 | Plain text (1.9) | Anything typed into a text field, including markup, is shown exactly as typed. |
| SC-35 | Field validation (1.1.2–1.1.5) | Values that are too long, badly formatted or only spaces are refused with a message naming the field, and nothing typed on the form is lost. |
| SC-36 | Search (8.2) | Typing part of a name in any case finds the person; a search with no match says "No people found." |
| SC-37 | Desktop (§7.3.2) | Every workflow in §6 can be completed in current Chrome, Edge and Safari on a desktop. |
| SC-38 | Staying signed in (9.2.5–9.2.8) | The admin stays signed in for 30 days or until "Sign out"; after 5 wrong attempts, sign-in is locked for 15 minutes; changing the password signs out every browser. |
| SC-39 | Backups (§7.6) | A weekly copy of the database and photos is always available, the last 4 database copies are kept, and a copy can be restored into an empty database and empty photo storage with nothing lost. |
| SC-40 | One Save (1.11) | A save that breaks any rule saves nothing, not even a relative created on the form; Cancel saves nothing; photo uploads and deletes take effect at once. |
| SC-41 | Where the view goes (6.7) | After adding a person the view centers on them; after deleting the centered person it returns to the admin's own record; a search result opens with one generation around it. |

## 14. QA Acceptance Criteria

> **Status (v0.17a): AC-ft-1–208 signed off by the owner as QA, 2026-12-13** (the 44 changed or new rows on "Approved"; the rest from v0.16). AC-ft-209–211 (orderings, 6.6.5) were signed separately ("approved"). **All 211 rows are signed.**
> _v0.17 history:_ v0.17 changed **AC-ft-1, 18, 19, 96, 97, 110, 117, 118, 131, 134, 153–155, 160, 161 and 169–171** and added **AC-ft-175–208**. Of the changes, 110, 117, 118, 153–155, 169 and 170 only gained a `§` in the Req column, and their content is unchanged. **44 rows need the owner's QA re-sign:** AC-ft-1, 18, 19, 96, 97, 131, 134, 160, 161, 171 and 175–208. Every other row keeps its v0.16 sign-off.
> **v0.16 status: signed off by the owner as QA, 2026-12-13.** AC-ft-1–114 and 116–171 on "approved"; AC-ft-115 (changed) and AC-ft-172–174 (added) on a second "approved" after password hashing (v0.16). The rows were generated by `acceptance-criteria-generator` on 2026-12-13: AC-ft-1–118 from Solution v0.11, AC-ft-119–159 from the v0.12 review decisions, AC-ft-160–168 from v0.13, AC-ft-169–171 from v0.14, and AC-ft-172–174 from v0.16. The `Source` column still shows which rows were generated. Any later change to a clause means re-checking, and re-signing, the rows that cite it.
>
> **Test data used by the rows** (fictional people; a row's Given overrides any detail it restates):
> - **Ravi Mehta**: Male, born 05/05/1950, alive. Father of Arun, Meera and Kiran.
> - **Sita Mehta**: Female, born 01/02/1952, alive. Mother of Arun and Meera.
> - **Arun Mehta**: Male, born 10/01/1980, alive. The admin's own record unless a row says otherwise.
> - **Meera Mehta**: Female, born 1983 (year only), alive.
> - **Kiran Mehta**: Male, born 1985, alive. Father Ravi, mother unknown.
> - **Gopal Mehta**: Male, born 1925, deceased. Ravi's father.
> - **Kamala Mehta**: Female, born 1928, deceased. Ravi's mother.
> - **Neha Mehta**: Female, born 1982, alive. Arun's current spouse.
> - **Priya Shah**: Female, born 1981, alive.
>
> **"Today" for every date-dependent row is 13/12/2026.** Dates are written dd/mm/yyyy.
>
> Every AC ID cites its parent Solution clause and success criterion. Not drafted, because they aren't tested behavior: §7.4, §7.4.1 and §7.4.2 scale and speed (design target), §7.5 cost, §7.2 (where the credentials live; 9.2.2–9.2.8 are tested instead), §7.6.2–§7.6.3 (the owner's own monthly download and handling of backups), 1.10 (a note on who wrote the messages). _(List corrected v0.17: 9.2.4 now has AC-ft-172, 173.)_ Rows from AC-ft-119 test decisions the review made on the owner's behalf; if the owner overrules a decision, its rows change with it.

| AC ID | Req | SC | Class | Given | When | Then | Source |
|---|---|---|---|---|---|---|---|
| AC-ft-1 | 1.1, 6.7.1 | SC-1 | happy | The admin is on the "Add person" form | They enter full name "Asha Rao", choose gender Female, leave every other field blank, and save | Asha Rao is saved, and the view centers on her node. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ | generated 2026-12-13 |
| AC-ft-2 | 1.1.1 | SC-1 | negative | The "Add person" form has gender Male chosen and the full name blank | The admin saves | Nothing is saved and "Enter a full name." is shown | generated 2026-12-13 |
| AC-ft-3 | 1.1.1 | SC-1 | negative | The "Add person" form has full name "Asha Rao" and no gender chosen | The admin saves | Nothing is saved and "Choose a gender." is shown | generated 2026-12-13 |
| AC-ft-4 | 1.1.1 | SC-1 | negative | The "Add person" form has no full name and no gender | The admin saves | Nothing is saved, and both "Enter a full name." and "Choose a gender." are shown | generated 2026-12-13 |
| AC-ft-5 | 1.3 | SC-4 | happy | The admin is on the "Add person" form | They open the gender control | It offers exactly two options, Male and Female, and nothing else | generated 2026-12-13 |
| AC-ft-6 | 1.4 | SC-2 | happy | The admin is adding "Asha Rao" (Female) | They enter the full birth date 15/06/1950 and save | The record saves and "View details" shows birth date 15/06/1950 | generated 2026-12-13 |
| AC-ft-7 | 1.4 | SC-2 | happy | The admin is adding "Asha Rao" (Female) | They enter the year-only birth date 1950 and save | The record saves and "View details" shows birth date 1950 with no day or month | generated 2026-12-13 |
| AC-ft-8 | 1.4 | SC-2 | happy | The admin is adding "Asha Rao" (Female) | They leave the birth date unknown and save | The record saves with no birth date | generated 2026-12-13 |
| AC-ft-9 | 1.5.2, 1.5.4 | SC-22 | happy | Arun's record is open for editing | The admin pastes "https://maps.app.goo.gl/abc123" into Map location link, saves, and opens "View details" | The link is shown as a clickable link that opens https://maps.app.goo.gl/abc123 | generated 2026-12-13 |
| AC-ft-10 | 1.5.3 | SC-22 | happy | Arun's record is open for editing | The admin pastes "http://maps.google.com/?q=Pune" into Map location link and saves | The link is accepted and saved | generated 2026-12-13 |
| AC-ft-11 | 1.5.3 | SC-22 | negative | Arun's record is open for editing with no map link saved | The admin types "near the old temple" into Map location link and saves | The value is not saved as the map link, and "Enter a valid web link starting with http:// or https://." is shown | generated 2026-12-13 |
| AC-ft-12 | 1.6 | SC-3 | happy | The admin is adding "Asha Rao" (Female) and doesn't touch the status control | They save | Asha Rao's status is alive | generated 2026-12-13 |
| AC-ft-13 | 1.6.1 | SC-3 | happy | The admin is adding "Asha Rao" (Female) | They set status to deceased, leave the death date empty, and save | The record saves as deceased with no death date | generated 2026-12-13 |
| AC-ft-14 | 1.6.1 | SC-3 | edge | The admin is adding "Asha Rao" (Female, born 15/06/1932) | They set status to deceased, enter death date 02/03/1998, and save | The record saves and "View details" shows death date 02/03/1998 | generated 2026-12-13 |
| AC-ft-15 | 1.6.2 | SC-3 | negative | Arun's record (alive) is open for editing | The admin looks for a way to enter a death date | No death date can be entered while status is alive | generated 2026-12-13 |
| AC-ft-16 | 1.6.2 | SC-3 | negative | "Asha Rao" is deceased with death date 02/03/1998 | The admin changes her status to alive and saves | The record saves as alive with no death date | generated 2026-12-13 |
| AC-ft-17 | 1.6.4 | — | negative | "Asha Rao" is saved with birth year 1880 and status alive | The admin signs out, signs back in, and opens her record without editing it | Her status is still alive; the site hasn't changed it | generated 2026-12-13 |
| AC-ft-18 | 1.7, 1.11.3 | SC-4 | happy | Arun's record is open for editing | The admin uploads three JPG photos | All three photos are saved at once, without pressing Save, and are shown on Arun's record. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ | generated 2026-12-13 |
| AC-ft-19 | 1.7.2 | SC-4 | happy | Arun has two photos | The admin marks the second as the profile photo | Arun's tree node shows the second photo. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ | generated 2026-12-13 |
| AC-ft-20 | 1.7.3 | SC-4 | happy | Arun (Male) has no photos | The admin views the tree | Arun's node shows the default Male avatar | generated 2026-12-13 |
| AC-ft-21 | 1.7.3 | SC-4 | happy | Meera (Female) has no photos | The admin views the tree | Meera's node shows the default Female avatar, which is different from the Male avatar | generated 2026-12-13 |
| AC-ft-22 | 1.7.3 | SC-4 | edge | Arun (Male) has two photos and neither is marked as the profile photo | The admin views the tree | Arun's node shows the default Male avatar, not either photo | generated 2026-12-13 |
| AC-ft-23 | 1.7.4 | — | negative | Arun's record is open for editing | The admin uploads the file "notes.txt" | "notes.txt" isn't attached, and "notes.txt isn't a JPG, PNG or HEIC image." is shown | generated 2026-12-13 |
| AC-ft-24 | 1.7.4 | — | negative | Arun's record is open for editing, his contact number has been changed to "9800000001", and an upload of "notes.txt" has just been rejected | The admin saves | The new contact number "9800000001" is saved | generated 2026-12-13 |
| AC-ft-25 | 1.8 | SC-29 | happy | Arun's record is open for editing | The admin enters the story "Grew up in Nashik and moved to Pune in 2001." and saves | "View details" shows exactly that story | generated 2026-12-13 |
| AC-ft-26 | 1.8.1 | SC-29 | edge | Arun's record is open for editing | The admin enters a story of exactly 2,000 characters and saves | All 2,000 characters are saved and shown | generated 2026-12-13 |
| AC-ft-27 | 1.8.2 | SC-29 | edge | Arun's record is open for editing | The admin enters a story of 2,001 characters and saves | The save succeeds, and the saved story is exactly the first 2,000 characters | generated 2026-12-13 |
| AC-ft-28 | 1.9 | SC-34 | security | The admin is adding a person | They enter full name `<b>Asha</b> Rao`, choose Female, and save | The node and "View details" show the text `<b>Asha</b> Rao` exactly as typed, with nothing in bold | generated 2026-12-13 |
| AC-ft-29 | 1.9, 1.1.4 | SC-34 | security | Arun's record is open for editing | The admin enters contact number `<script>alert(1)</script>` and saves | Nothing is saved, "Enter a contact number using digits, spaces and + - ( ) only." is shown, and no script runs. _Changed 2026-12-13: 1.1.4 now rejects this value; the plain-text display of markup is still tested by AC-ft-28, 31 and 32._ | generated 2026-12-13 |
| AC-ft-30 | 1.9, 1.1.4 | SC-34 | security | Arun's record is open for editing | The admin enters alternate contact number `<script>alert(1)</script>` and saves | Nothing is saved, "Enter a contact number using digits, spaces and + - ( ) only." is shown, and no script runs. _Changed 2026-12-13: 1.1.4 now rejects this value; the plain-text display of markup is still tested by AC-ft-28, 31 and 32._ | generated 2026-12-13 |
| AC-ft-31 | 1.9 | SC-34 | security | Arun's record is open for editing | The admin enters home address `<img src=x onerror=alert(1)>`, saves, and opens "View details" | The text is shown exactly as typed; no image loads and no script runs | generated 2026-12-13 |
| AC-ft-32 | 1.9, 1.8.3 | SC-34 | security | Arun's record is open for editing | The admin enters the story `<script>alert('x')</script> **bold**`, saves, and opens "View details" | The story is shown exactly as typed, with no script run and no formatting applied | generated 2026-12-13 |
| AC-ft-33 | 2.1 | SC-5 | happy | Arun has no father or mother set | The admin sets Ravi as Arun's father and Sita as his mother, and saves | Expanding Arun shows Ravi and Sita as his parents | generated 2026-12-13 |
| AC-ft-34 | 2.2 | SC-5 | happy | Arun and Meera both have father Ravi and mother Sita, and no sibling has been entered by hand | The admin expands Arun | Meera is shown as Arun's sibling | generated 2026-12-13 |
| AC-ft-35 | 2.2 | SC-5 | edge | Arun has father Ravi and mother Sita; Kiran has father Ravi and no mother | The admin expands Arun | Kiran is shown as Arun's sibling | generated 2026-12-13 |
| AC-ft-36 | 2.3, 6.6.1 | — | happy | Arun's father is Ravi, and Ravi's parents are Gopal (Male) and Kamala (Female) | The admin opens "View details" for Arun | It lists "Paternal Grandfather: Gopal Mehta" and "Paternal Grandmother: Kamala Mehta" | generated 2026-12-13 |
| AC-ft-37 | 2.3, 6.6.1 | — | happy | Arun's mother is Sita, and Sita's parents are "Hari Joshi" (Male) and "Lata Joshi" (Female) | The admin opens "View details" for Arun | It lists "Maternal Grandfather: Hari Joshi" and "Maternal Grandmother: Lata Joshi" | generated 2026-12-13 |
| AC-ft-38 | 2.4 | SC-5 | happy | Arun's father is Ravi, and no child has been entered on Ravi's record by hand | The admin expands Ravi | Arun is shown as Ravi's child | generated 2026-12-13 |
| AC-ft-39 | 2.5 | SC-5 | negative | Arun has mother Sita and no father | The admin expands Arun | No father node and no placeholder person appear on Arun's father's side | generated 2026-12-13 |
| AC-ft-40 | 2.6 | SC-6 | happy | Arun has spouse Priya with status divorced and spouse Neha with status current | The admin opens "View details" for Arun | Both spouses are shown, Priya as divorced and Neha as current | generated 2026-12-13 |
| AC-ft-41 | 2.6 | SC-6 | edge | Arun has no spouse | The admin adds Neha as Arun's spouse with status current and no marriage date, and saves | The spouse link saves with no marriage date | generated 2026-12-13 |
| AC-ft-42 | 2.6.1 | SC-6 | edge | Arun has Neha as a current spouse | The admin adds Priya as a second spouse with status current and saves | The save succeeds and both Neha and Priya are Arun's current spouses | generated 2026-12-13 |
| AC-ft-43 | 2.7.1 | SC-7 | negative | Arun has no father, and for this row no birth date (so only the ancestor rule applies) | The admin tries to set Arun as his own father | It's rejected with "This would make Arun Mehta their own ancestor." and Arun still has no father | generated 2026-12-13 |
| AC-ft-44 | 2.7.1 | SC-7 | negative | Arun is the father of "Rohan Mehta" (Male, no birth date recorded), and Arun has no father | The admin tries to set Rohan as Arun's father | It's rejected with "This would make Arun Mehta their own ancestor." and Arun still has no father | generated 2026-12-13 |
| AC-ft-45 | 2.7.3 | SC-7 | negative | Ravi is Arun's father | The admin tries to add Ravi as Arun's spouse | It's rejected with "Arun Mehta can't be the spouse of their own parent." and no spouse link is saved | generated 2026-12-13 |
| AC-ft-46 | 2.7.3 | SC-7 | negative | Ravi is Meera's father | The admin tries to add Meera as Ravi's spouse | It's rejected with "Ravi Mehta can't be the spouse of their own child." and no spouse link is saved | generated 2026-12-13 |
| AC-ft-47 | 2.7.3 | SC-7 | negative | Arun and Meera are siblings (both children of Ravi) | The admin tries to add Meera as Arun's spouse | It's rejected with "Arun Mehta can't be the spouse of their own sibling." and no spouse link is saved | generated 2026-12-13 |
| AC-ft-48 | 2.7.3 | SC-7 | negative | Neha is Arun's spouse and, for this row, has no birth date recorded; Arun has no mother set | The admin tries to set Neha as Arun's mother | It's rejected with "Neha Mehta is already Arun Mehta's spouse and can't also be their mother." and Arun still has no mother | generated 2026-12-13 |
| AC-ft-49 | 2.7.4 | SC-7 | negative | Arun has no father | The admin tries to set Sita (Female) as Arun's father | It's rejected with "A father must be Male." and Arun still has no father | generated 2026-12-13 |
| AC-ft-50 | 2.7.4 | SC-7 | negative | Arun has no mother | The admin tries to set Ravi (Male) as Arun's mother | It's rejected with "A mother must be Female." and Arun still has no mother | generated 2026-12-13 |
| AC-ft-51 | 2.8 | SC-8 | negative | Arun (born 10/01/1980) has no father; "Vikram Rao" is Male, born 05/05/1990 | The admin tries to set Vikram as Arun's father | It's rejected with "A parent must be born before their child." and Arun still has no father | generated 2026-12-13 |
| AC-ft-52 | 2.8 | SC-8 | negative | Ravi (born 05/05/1950) is the father of Arun (born 10/01/1980) | The admin changes Ravi's birth date to 05/05/1990 and saves | It's rejected with "A parent must be born before their child." and Ravi's birth date stays 05/05/1950 | generated 2026-12-13 |
| AC-ft-53 | 2.8 | SC-8 | edge | Arun (born 10/01/1980) has no father; "Vikram Rao" is Male, born 10/01/1980 | The admin tries to set Vikram as Arun's father | It's rejected with "A parent must be born before their child." and Arun still has no father | generated 2026-12-13 |
| AC-ft-54 | 2.9.1 | SC-24 | negative | "Asha Rao" (Female, born 10/01/1980) is open for editing with status deceased | The admin enters death date 01/01/1979 and saves | It's rejected with "Death date can't be before the birth date." and no death date is saved | generated 2026-12-13 |
| AC-ft-55 | 2.9.1 | SC-24 | edge | "Asha Rao" (Female, born 10/01/1980) is open for editing with status deceased | The admin enters death date 10/01/1980, the same day as her birth, and saves | The death date saves | generated 2026-12-13 |
| AC-ft-56 | 2.9.2 | SC-24 | negative | Arun (born 10/01/1980) has no spouse | The admin adds Neha (born 1982) as his spouse with marriage date 05/05/1979 | It's rejected with "Marriage date must be within both spouses' lifetimes." and no spouse link is saved | generated 2026-12-13 |
| AC-ft-57 | 2.9.2 | SC-24 | negative | Priya (born 1981) is deceased with death date 01/06/2015, and Arun has no spouse | The admin adds Priya as Arun's spouse with marriage date 01/01/2016 | It's rejected with "Marriage date must be within both spouses' lifetimes." and no spouse link is saved | generated 2026-12-13 |
| AC-ft-58 | 2.9.3 | SC-24 | negative | Today is 13/12/2026, and the admin is adding "Asha Rao" (Female) | They enter birth date 14/12/2026 and save | It's rejected with "Birth date can't be in the future." and nothing is saved | generated 2026-12-13 |
| AC-ft-59 | 2.9.3 | SC-24 | negative | Today is 13/12/2026, and Gopal (deceased, born 1925) is open for editing | The admin enters death date 14/12/2026 and saves | It's rejected with "Death date can't be in the future." and the death date is unchanged | generated 2026-12-13 |
| AC-ft-60 | 2.9.3 | SC-24 | negative | Today is 13/12/2026, and Arun has no spouse | The admin adds Neha as his spouse with marriage date 14/12/2026 | It's rejected with "Marriage date can't be in the future." and no spouse link is saved | generated 2026-12-13 |
| AC-ft-61 | 2.9.3 | SC-24 | edge | Today is 13/12/2026, and the admin is adding "Asha Rao" (Female) | They enter birth date 13/12/2026 and save | The record saves | generated 2026-12-13 |
| AC-ft-62 | 2.9.4.1 | SC-24 | negative | "Asha Rao" has year-only birth date 1950 and status deceased | The admin enters death date 02/03/1950 and saves | It's rejected with "Birth and death can't be in the same year when only the year is known." and no death date is saved | generated 2026-12-13 |
| AC-ft-63 | 2.9.4.2 | SC-24 | negative | "Asha Rao" (Female) has year-only birth date 1950; "Dev Rao" (Male) has birth date 20/08/1950 and no mother | The admin tries to set Asha as Dev's mother | It's rejected with "A parent must be born in an earlier year than their child when only the year is known." and Dev still has no mother | generated 2026-12-13 |
| AC-ft-64 | 2.9.4.3 | SC-24 | edge | Priya (born 1981) is deceased with year-only death date 2015, and Arun has no spouse | The admin adds Priya as Arun's spouse with year-only marriage date 2015 and status widowed | The spouse link saves | generated 2026-12-13 |
| AC-ft-65 | 3.1 | SC-9 | happy | Arun has no father, and Ravi exists in the tree | The admin sets Arun's father by picking Ravi from the list of existing people | Ravi is saved as Arun's father | generated 2026-12-13 |
| AC-ft-66 | 3.1 | SC-9 | happy | Arun has no father | The admin chooses to create a new person as the father, enters "Suresh Mehta" with gender Male, and saves | A new person, Suresh Mehta, is created and saved as Arun's father | generated 2026-12-13 |
| AC-ft-67 | 3.1, 5.3 | SC-11 | negative | Kiran has been deleted, and Arun has no father | The admin opens the existing-person picker to set Arun's father | Kiran isn't offered | generated 2026-12-13 |
| AC-ft-68 | 3.2 | SC-9 | end-to-end | Arun has mother Sita and no father; Ravi and his parents Gopal and Kamala exist but aren't linked to Arun | The admin sets Ravi as Arun's father and expands Ravi from Arun's view | Gopal and Kamala are shown as Ravi's parents, so both groups appear as one connected tree | generated 2026-12-13 |
| AC-ft-69 | 3.2 | SC-9 | end-to-end | The tree has a known number of people, N, including Ravi, and Arun has no father | The admin picks the existing Ravi as Arun's father and saves | The tree still has N people, and search for "Ravi Mehta" returns exactly one person | generated 2026-12-13 |
| AC-ft-70 | 3.3 | — | happy | Ravi is Arun's father; "Suresh Mehta" is Male, born 1948 | The admin replaces Arun's father with Suresh and saves | Arun's father is Suresh, and Ravi is no longer Arun's father | generated 2026-12-13 |
| AC-ft-71 | 3.5 | SC-25 | happy | Ravi is Arun's father | The admin removes Arun's father link and saves | Arun's father is unknown, and Ravi is still in the tree (found by search) | generated 2026-12-13 |
| AC-ft-72 | 3.5 | SC-25 | happy | Sita is Arun's mother | The admin removes Arun's mother link and saves | Arun's mother is unknown, and Sita is still in the tree (found by search) | generated 2026-12-13 |
| AC-ft-73 | 3.5 | SC-25 | happy | Neha is Arun's spouse | The admin removes the spouse link and saves | Neha is no longer listed as Arun's spouse, and is still in the tree (found by search) | generated 2026-12-13 |
| AC-ft-74 | 3.5, 2.5 | SC-25 | end-to-end | Arun and Kiran are siblings only through their father Ravi (Kiran has no mother) | The admin removes Arun's father link, saves, and expands Arun | Kiran is no longer shown as Arun's sibling | generated 2026-12-13 |
| AC-ft-75 | 4.1 | — | end-to-end | Arun's node shows "Arun Mehta" | The admin changes his full name to "Arun K. Mehta" and saves | Arun's node shows "Arun K. Mehta" | generated 2026-12-13 |
| AC-ft-76 | 5.2.1 | SC-11 | happy | Kiran exists in the tree | The admin chooses delete on Kiran | A confirmation shows exactly "Delete Kiran Mehta? This can't be undone. Kiran Mehta and all of their family links will be removed from the tree." with buttons "Delete" and "Cancel" | generated 2026-12-13 |
| AC-ft-77 | 5.2.1 | SC-11 | negative | The delete confirmation for Kiran is showing | The admin chooses "Cancel" | Nothing is deleted, and Kiran and his links are still in the tree | generated 2026-12-13 |
| AC-ft-78 | 5.2.1 | SC-11 | negative | The delete confirmation for Kiran is showing | The admin closes it without choosing a button | Nothing is deleted, and Kiran and his links are still in the tree | generated 2026-12-13 |
| AC-ft-79 | 5.3 | SC-11 | negative | The admin has confirmed deleting Kiran | They view the tree and expand Ravi | Kiran doesn't appear anywhere in the tree | generated 2026-12-13 |
| AC-ft-80 | 5.3, 8.1 | SC-11 | negative | The admin has confirmed deleting Kiran | They search for "Kiran Mehta" | No result is returned | generated 2026-12-13 |
| AC-ft-81 | 5.3, 7.1 | SC-11 | negative | Kiran has been deleted, and the admin has no own record yet | The admin is asked to pick their own record | Kiran isn't offered | generated 2026-12-13 |
| AC-ft-82 | 5.2 | SC-11 | negative | The admin has confirmed deleting Kiran | They look for a way to restore or undo the delete, on every screen | No screen offers a restore or undo for Kiran | generated 2026-12-13 |
| AC-ft-83 | 5.2.2 | — | happy | The admin has confirmed deleting Kiran | A tester with database access looks up Kiran's record and his links | Kiran's record and links are still present in the database | generated 2026-12-13 |
| AC-ft-84 | 5.4 | SC-11 | end-to-end | Kiran is the father of "Rohan Mehta" (Male, born 2012) | The admin deletes Kiran, confirms, and opens "View details" for Rohan | Rohan's father is unknown | generated 2026-12-13 |
| AC-ft-85 | 5.4, 2.5 | SC-11 | end-to-end | Rohan and "Tara Mehta" are siblings only through their father Kiran | The admin deletes Kiran, confirms, and expands Rohan | Tara is no longer shown as Rohan's sibling | generated 2026-12-13 |
| AC-ft-86 | 6.1 | SC-13 | happy | Arun is the admin's own record, with parents, a spouse, siblings and a child | The admin signs in | The tree opens centered on Arun, showing his parents, spouse, siblings and child | generated 2026-12-13 |
| AC-ft-87 | 6.2.1 | SC-2 | happy | Today is 13/12/2026; "Asha Rao" is alive, born 15/06/1950 | The admin views her node | It shows "Age 76" | generated 2026-12-13 |
| AC-ft-88 | 6.2.1 | SC-2 | edge | Today is 13/12/2026; "Asha Rao" is alive, born 14/12/1950 (her birthday is tomorrow) | The admin views her node | It shows "Age 75" | generated 2026-12-13 |
| AC-ft-89 | 6.2.1 | SC-2 | edge | Today is 13/12/2026; Meera is alive with year-only birth date 1983 | The admin views her node | It shows "Age 43", with no "c." or other marker | generated 2026-12-13 |
| AC-ft-90 | 6.2.2 | SC-2 | happy | "Asha Rao" is deceased, born 15/06/1932, died 02/03/1998 | The admin views her node | It shows "1932 – 1998" | generated 2026-12-13 |
| AC-ft-91 | 6.2.4 | SC-2 | edge | "Asha Rao" is deceased with no birth date and death date 1998 | The admin views her node | It shows "? – 1998" | generated 2026-12-13 |
| AC-ft-92 | 6.2.4 | SC-2 | edge | "Asha Rao" is deceased with birth date 1932 and no death date | The admin views her node | It shows "1932 – ?" | generated 2026-12-13 |
| AC-ft-93 | 6.2.5 | SC-2 | edge | "Asha Rao" is deceased with no birth date and no death date | The admin views her node | It shows "Deceased" | generated 2026-12-13 |
| AC-ft-94 | 6.2.3 | SC-2 | edge | "Asha Rao" is alive with no birth date | The admin views her node | It shows "Age unknown" | generated 2026-12-13 |
| AC-ft-95 | 6.3.1 | SC-14 | happy | The tree is centered on Arun; Ravi has parents (Gopal, Kamala), a spouse (Sita) and children (Arun, Meera, Kiran) | The admin presses the expand button on Ravi's node | Ravi's parents, spouse and children are shown | generated 2026-12-13 |
| AC-ft-96 | 6.3.2, 6.3.4 | SC-14 | happy | Ravi's node has been expanded | The admin presses its collapse button | Ravi's parents Gopal and Kamala are hidden again; Arun, Meera, Kiran and Sita stay, because Arun's expanded center node still shows them. _Changed v0.17 (6.3.4); re-signed by the owner, 2026-12-13._ | generated 2026-12-13 |
| AC-ft-97 | 6.3.2, 6.3.4 | SC-14 | edge | Ravi's node has been expanded, and then Gopal's node (shown by that expansion) has been expanded | The admin presses the collapse button on Ravi's node | Gopal, Kamala and everything Gopal's expansion showed are hidden; the people Arun's expanded center node shows stay. _Changed v0.17 (6.3.4); re-signed by the owner, 2026-12-13._ | generated 2026-12-13 |
| AC-ft-98 | 6.4 | SC-33 | happy | Arun's node is visible in the tree | The admin presses the "View details" button on Arun's node | Arun's full record opens | generated 2026-12-13 |
| AC-ft-99 | 6.5 | SC-33 | happy | Arun is alive and every field is filled: name, gender, birth date, contact number, alternate contact number, home address, map location link, photos, story | The admin opens "View details" for Arun | Every one of those fields is shown | generated 2026-12-13 |
| AC-ft-100 | 6.5 | SC-33 | happy | Gopal is deceased and every field is filled, including contact number, alternate contact number, home address and death date | The admin opens "View details" for Gopal | Every field is shown, including both contact numbers and the home address | generated 2026-12-13 |
| AC-ft-101 | 6.6.1 | SC-33 | happy | Arun's father is Ravi and his mother is Sita | The admin opens "View details" for Arun | It lists "Father: Ravi Mehta" and "Mother: Sita Mehta" | generated 2026-12-13 |
| AC-ft-102 | 6.6.1, 6.6.3, 2.2 | SC-33 | happy | Arun and Kiran (Male) share father Ravi; Kiran's mother is unknown, so he is a half-sibling | The admin opens "View details" for Arun | It lists "Brother: Kiran Mehta" | generated 2026-12-13 |
| AC-ft-103 | 6.6.1, 6.6.3 | SC-33 | happy | Arun and Meera (Female) share parents Ravi and Sita | The admin opens "View details" for Arun | It lists "Sister: Meera Mehta" | generated 2026-12-13 |
| AC-ft-104 | 6.6.4 | SC-33 | negative | Arun has no father set | The admin opens "View details" for Arun | No "Father" entry is listed | generated 2026-12-13 |
| AC-ft-105 | 6.6.4, 5.4 | SC-33 | negative | Kiran was Arun's brother and has been deleted | The admin opens "View details" for Arun | Kiran isn't listed | generated 2026-12-13 |
| AC-ft-106 | 7.1 | SC-13 | happy | The admin signs in for the first time and has no own record; Arun exists in the tree | They are asked to pick their own record, pick Arun, then sign out and back in | The tree opens centered on Arun | generated 2026-12-13 |
| AC-ft-107 | 7.1 | SC-13 | happy | The admin signs in for the first time and has no own record | When asked to pick their own record, they choose to create one, enter "Asha Rao" with gender Female, and save | Asha Rao is created and the tree opens centered on her | generated 2026-12-13 |
| AC-ft-108 | 8.1 | SC-15 | happy | The tree is centered on Arun, and Meera exists | The admin searches for "Meera Mehta" and selects the result | The view centers on Meera | generated 2026-12-13 |
| AC-ft-109 | 9.1 | SC-16 | security | Nobody is signed in | A visitor opens the site's tree page address directly | The sign-in screen is shown, and no person's name, photo or details appear | generated 2026-12-13 |
| AC-ft-110 | §7.1 | SC-16 | security | The admin, while signed in, has copied the web address of one of Arun's photos | A visitor opens that address in a browser where nobody is signed in | The photo isn't shown | generated 2026-12-13 |
| AC-ft-111 | 9.1 | SC-16 | security | Nobody is signed in | A tester replays, without a signed-in session, the request the tree page makes to load people | No person data is returned | generated 2026-12-13 |
| AC-ft-112 | 9.2.1 | SC-27 | happy | The admin's username and password are set in the database | The admin enters them on the sign-in screen | They are signed in and the tree opens | generated 2026-12-13 |
| AC-ft-113 | 9.2.1 | SC-27 | negative | The admin's username and password are set in the database | Someone enters a wrong username with the correct password | They aren't signed in, and "Username or password is incorrect." is shown | generated 2026-12-13 |
| AC-ft-114 | 9.2.1 | SC-27 | negative | The admin's username and password are set in the database | Someone enters the correct username with a wrong password | They aren't signed in, and "Username or password is incorrect." is shown | generated 2026-12-13 |
| AC-ft-115 | 9.2.2, 9.2.7 | SC-27 | end-to-end | The admin can sign in with password "old-pass-1" | The owner makes a hash of "new-pass-2" with the hash command, puts it in the database in place of the old hash, and the admin then signs in with "new-pass-2" | The sign-in succeeds. _Changed 2026-12-13 for hashing (9.2.4); re-signed by the owner._ | generated 2026-12-13 |
| AC-ft-116 | 9.2.3 | SC-27 | negative | The admin is on the sign-in screen, and separately is signed in | They look for a way to recover a forgotten password, change the password, or create an account | No screen or action for any of these exists | generated 2026-12-13 |
| AC-ft-117 | §7.3.1 | SC-31 | end-to-end | The admin is using current Safari on a phone | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed on the phone | generated 2026-12-13 |
| AC-ft-118 | §7.3.1 | SC-31 | end-to-end | The admin is using current Chrome on a phone | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed on the phone | generated 2026-12-13 |
| AC-ft-119 | 1.1.2 | SC-35 | negative | The "Add person" form has gender Male chosen | The admin enters a full name of three spaces and saves | Nothing is saved and "Enter a full name." is shown | generated 2026-12-13 |
| AC-ft-120 | 1.1.2 | SC-35 | edge | The "Add person" form is open | The admin enters full name "  Asha Rao  " with gender Female and saves | Asha Rao is saved with the full name "Asha Rao", without the leading or trailing spaces | generated 2026-12-13 |
| AC-ft-121 | 1.1.3 | SC-35 | edge | The "Add person" form has gender Female chosen | The admin enters a full name of exactly 100 characters and saves | The person is saved with all 100 characters | generated 2026-12-13 |
| AC-ft-122 | 1.1.3 | SC-35 | negative | The "Add person" form has gender Female chosen | The admin enters a full name of 101 characters and saves | Nothing is saved and "Full name can be up to 100 characters." is shown | generated 2026-12-13 |
| AC-ft-123 | 1.1.3 | SC-35 | negative | Arun's record is open for editing | The admin enters a home address of 501 characters and saves | Nothing is saved and "Home address can be up to 500 characters." is shown | generated 2026-12-13 |
| AC-ft-124 | 1.1.4 | SC-35 | negative | Arun's record is open for editing | The admin enters contact number "98abc12345" and saves | Nothing is saved and "Enter a contact number using digits, spaces and + - ( ) only." is shown | generated 2026-12-13 |
| AC-ft-125 | 1.1.4 | SC-35 | happy | Arun's record is open for editing | The admin enters contact number "+91 (22) 555-0101" and saves | The contact number is saved exactly as "+91 (22) 555-0101" | generated 2026-12-13 |
| AC-ft-126 | 1.1.3 | SC-35 | negative | Arun's record is open for editing | The admin enters a contact number of 21 digits and saves | Nothing is saved and "Contact number can be up to 20 characters." is shown | generated 2026-12-13 |
| AC-ft-127 | 1.1.4 | SC-35 | negative | Arun's record is open for editing | The admin enters alternate contact number "call me" and saves | Nothing is saved and "Enter a contact number using digits, spaces and + - ( ) only." is shown | generated 2026-12-13 |
| AC-ft-128 | 1.1.3 | SC-35 | negative | Arun's record is open for editing | The admin enters a map location link starting with "https://" that is 2,001 characters long and saves | Nothing is saved and "Map location link can be up to 2,000 characters." is shown | generated 2026-12-13 |
| AC-ft-129 | 1.1.5, 1.5.3 | SC-22 | negative | Arun's record is open for editing | The admin changes the contact number to "9800000002", enters map location link "my village" and saves | Nothing is saved, including the contact number, and "9800000002" and "my village" are still on the form | generated 2026-12-13 |
| AC-ft-130 | 1.7.1, 1.7.4 | SC-4 | negative | Arun's record is open for editing | The admin uploads "wedding.jpg", which is 11 MB | "wedding.jpg" isn't attached and "wedding.jpg is larger than 10 MB." is shown | generated 2026-12-13 |
| AC-ft-131 | 1.7.1 | SC-4 | edge | Arun's record is open for editing | The admin uploads "wedding.jpg", which is exactly 10 MB | The photo is saved and shown on Arun's record. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ | generated 2026-12-13 |
| AC-ft-132 | 1.7.1, 1.7.4 | SC-4 | negative | Arun has 20 photos | The admin uploads one more JPG | The photo isn't attached and "A person can have up to 20 photos." is shown | generated 2026-12-13 |
| AC-ft-133 | 1.7.1 | SC-4 | happy | Arun has a HEIC photo, taken on an iPhone | The admin opens Arun's record in current Chrome on a desktop | The HEIC photo is displayed | generated 2026-12-13 |
| AC-ft-134 | 1.7.3 | SC-4 | happy | Arun (Male) has a profile photo | The admin deletes that photo and confirms (1.7.7) | Arun's node shows the default Male avatar. _Changed v0.17 (1.11.3, 1.7.7); re-signed by the owner, 2026-12-13._ | generated 2026-12-13 |
| AC-ft-135 | 1.8.2 | SC-29 | edge | Arun's record is open for editing | The admin enters a story of 2,001 characters and saves | "Story was shortened to 2,000 characters." is shown | generated 2026-12-13 |
| AC-ft-136 | 1.8.2 | SC-29 | negative | Arun's record is open for editing | The admin enters a story of exactly 2,000 characters and saves | No "shortened" notice is shown | generated 2026-12-13 |
| AC-ft-137 | 2.6.2 | SC-6 | happy | Arun and Priya have no spouse link | The admin adds Priya as Arun's spouse with status current and marriage date 01/03/2005, from Arun's record, and saves | Priya's record shows Arun as her spouse, status current, marriage date 01/03/2005 | generated 2026-12-13 |
| AC-ft-138 | 2.6.2 | SC-6 | happy | Arun and Neha are spouses with status current | The admin changes the status to divorced from Neha's record and saves | Arun's record shows Neha with status divorced | generated 2026-12-13 |
| AC-ft-139 | 2.6.2 | SC-6 | edge | Arun and Neha are spouses, and both are alive | The admin sets the spouse status to widowed and saves | The status saves as widowed; neither spouse's alive/deceased status is changed or checked | generated 2026-12-13 |
| AC-ft-140 | 2.9.4.3 | SC-24 | negative | Meera is born "1983" (year only), and "Vikram Rao" (Male) is born 1980 | The admin links them as spouses with marriage date "1983" and saves | Nothing is saved and "Marriage date must be within both spouses' lifetimes." is shown | generated 2026-12-13 |
| AC-ft-141 | 2.10 | SC-35 | negative | Arun is born 10/01/1980 and "Rohan Mehta" (Female) is born 01/01/2010 | The admin sets Rohan as Arun's father and saves | Nothing is saved, and both "A parent must be born before their child." and "A father must be Male." are shown | generated 2026-12-13 |
| AC-ft-142 | 3.3 | SC-9 | happy | Arun's father is Ravi, and "Suresh Rao" (Male, born 1945) exists | The admin replaces Arun's father with Suresh and saves | No confirmation is asked, and Arun's father is Suresh | generated 2026-12-13 |
| AC-ft-143 | 4.2 | SC-10 | negative | Arun's record is open in Chrome on a desktop; afterwards, in Safari on a phone, the admin changes Arun's contact number to "9800000003" and saves | In Chrome, the admin changes Arun's home address and saves | "This person was changed somewhere else after you opened them." is shown with the newer version, the buttons "Overwrite with my changes" and "Discard my changes", and nothing is saved yet | generated 2026-12-13 |
| AC-ft-144 | 4.2 | SC-10 | happy | The concurrent-edit message from AC-ft-143 is shown in Chrome | The admin chooses "Overwrite with my changes" | Arun's saved record is the Chrome version: the new home address and the contact number as it was before "9800000003" | generated 2026-12-13 |
| AC-ft-145 | 4.2 | SC-10 | happy | The concurrent-edit message from AC-ft-143 is shown in Chrome | The admin chooses "Discard my changes" | Arun's saved record is the Safari version, with contact number "9800000003", and the Chrome address change isn't saved | generated 2026-12-13 |
| AC-ft-146 | 5.5 | SC-13 | edge | Arun is the admin's own record, and Ravi exists | The admin deletes Arun and confirms | The admin is immediately asked to pick or create their own record | generated 2026-12-13 |
| AC-ft-147 | 6.4 | SC-33 | negative | The tree is showing Ravi's node | The admin clicks Ravi's photo and name, outside the expand/collapse and "View details" buttons | Nothing happens: no record opens and nothing expands | generated 2026-12-13 |
| AC-ft-148 | 6.6.2 | SC-33 | happy | Ravi's children are Arun (Male) and Meera (Female) | The admin opens "View details" for Ravi | It lists "Son: Arun Mehta" and "Daughter: Meera Mehta" | generated 2026-12-13 |
| AC-ft-149 | 6.6.2 | SC-33 | happy | Arun has spouse Neha (current) and spouse Priya (divorced) | The admin opens "View details" for Arun, then for Neha | Arun's record lists "Wife (current): Neha Mehta" and "Wife (divorced): Priya Shah"; Neha's lists "Husband (current): Arun Mehta" | generated 2026-12-13 |
| AC-ft-150 | 7.1 | SC-13 | negative | The admin signs in for the first time with no own record, and Arun exists | They try to close or skip the own-record prompt | The prompt stays, and the tree isn't shown | generated 2026-12-13 |
| AC-ft-151 | 7.2 | SC-13 | edge | The tree has no people | The admin signs in for the first time | Only the "create" option is offered, with "Your family tree is empty. Add yourself as the first person." | generated 2026-12-13 |
| AC-ft-152 | 7.1, 7.2 | SC-13 | happy | The tree has no people and the empty-tree prompt is shown | The admin creates "Asha Rao" (Female) and saves | The tree opens, centered on Asha Rao | generated 2026-12-13 |
| AC-ft-153 | §7.3.2 | SC-37 | end-to-end | The admin is using current Chrome on a desktop | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed | generated 2026-12-13 |
| AC-ft-154 | §7.3.2 | SC-37 | end-to-end | The admin is using current Edge on a desktop | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed | generated 2026-12-13 |
| AC-ft-155 | §7.3.2 | SC-37 | end-to-end | The admin is using current Safari on a desktop | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed | generated 2026-12-13 |
| AC-ft-156 | 8.2 | SC-36 | happy | Ravi, Sita, Arun, Meera and Kiran Mehta exist | The admin searches "MEHT" | All five are listed | generated 2026-12-13 |
| AC-ft-157 | 8.2 | SC-36 | negative | No one named "Zubin" exists | The admin searches "Zubin" | "No people found." is shown | generated 2026-12-13 |
| AC-ft-158 | 8.2 | SC-36 | happy | Ravi, Sita, Arun, Meera and Kiran Mehta exist | The admin searches "Mehta" | Results are listed in this order: Arun Mehta, Kiran Mehta, Meera Mehta, Ravi Mehta, Sita Mehta | generated 2026-12-13 |
| AC-ft-159 | 8.2 | SC-36 | edge | Arun Mehta exists | The admin searches "  arun  " | Arun Mehta is listed | generated 2026-12-13 |
| AC-ft-160 | 1.7.5 | SC-4 | happy | Arun's record is open for editing | The admin uploads a 4,000 × 3,000 pixel JPG | The photo is shown on Arun's record at 2,048 × 1,536 pixels. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ | generated 2026-12-13 |
| AC-ft-161 | 1.7.5 | SC-4 | edge | Arun's record is open for editing | The admin uploads a 1,200 × 800 pixel PNG | The photo is shown at 1,200 × 800 pixels, not enlarged. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ | generated 2026-12-13 |
| AC-ft-162 | 1.7.6 | SC-4 | negative | The site's photo storage is full, and Arun's record is open for editing | The admin uploads a JPG | The photo isn't attached and "Photo storage is full. Delete some photos to add more." is shown | generated 2026-12-13 |
| AC-ft-163 | 1.7.6 | SC-4 | negative | The site's photo storage is full, Arun's contact number has been changed to "9800000004", and an upload has just been rejected for full storage | The admin saves | The new contact number "9800000004" is saved | generated 2026-12-13 |
| AC-ft-164 | 9.2.5 | SC-38 | happy | The admin is signed in and viewing the tree | They choose "Sign out", then open the tree page address again | The sign-in screen is shown, and no person's details appear | generated 2026-12-13 |
| AC-ft-165 | 9.2.5 | SC-38 | happy | The admin signed in on this browser 29 days ago and hasn't signed out | They open the site | The tree opens without asking them to sign in | generated 2026-12-13 |
| AC-ft-166 | 9.2.5 | SC-38 | edge | The admin signed in on this browser 31 days ago and hasn't signed out | They open the site | The sign-in screen is shown | generated 2026-12-13 |
| AC-ft-167 | 9.2.6 | SC-38 | negative | Someone has entered a wrong password 5 times in the last 10 minutes | They enter the correct username and password | They aren't signed in, and "Too many attempts. Try again in 15 minutes." is shown | generated 2026-12-13 |
| AC-ft-168 | 9.2.6 | SC-38 | happy | Sign-in was locked by 5 wrong attempts, and 16 minutes have passed since the lock started | The admin enters the correct username and password | They are signed in | generated 2026-12-13 |
| AC-ft-169 | §7.6.1 | SC-39 | happy | The site has been running for 8 days | The owner looks in the backup storage area | A database copy made within the last 7 days is there | generated 2026-12-13 |
| AC-ft-170 | §7.6.1 | SC-39 | edge | The site has been running for 6 weeks | The owner looks in the backup storage area | Exactly 4 weekly database copies are there, the newest made within the last 7 days | generated 2026-12-13 |
| AC-ft-171 | §7.6.4 | SC-39 | end-to-end | The tree holds Ravi, Sita, Arun, Meera and Kiran, with their links, stories and photos, and a weekly backup has just been made | A tester loads that backup into an empty database, and signs in | The same people, links and stories are shown, and each person's photo list is back; the photo files come from the monthly download (7.6.2). _Changed v0.17 (photos backed up weekly, §7.6.1); re-signed by the owner, 2026-12-13. Changed v0.19 (Owner, 2026-12-13: "Database only, weekly"), replacing "and an empty photo storage area" and "stories and photos are shown"; re-signed by the owner, 2026-12-13 ("approved")._ | generated 2026-12-13 |
| AC-ft-172 | 9.2.4 | SC-27 | security | The owner has set the admin password "family-tree-77" using the hash command | A tester reads the admin row in the database | The stored value doesn't contain "family-tree-77" anywhere | generated 2026-12-13 |
| AC-ft-173 | 9.2.4 | SC-27 | security | A tester has copied the stored hash from the database | They enter the correct username and the copied hash as the password | They aren't signed in, and "Username or password is incorrect." is shown | generated 2026-12-13 |
| AC-ft-174 | 9.2.7 | SC-27 | edge | The hash command is available | The owner hashes "family-tree-77" twice, and puts each hash in the database in turn | The two hashes are different, and "family-tree-77" signs in with each of them | generated 2026-12-13 |
| AC-ft-175 | 6.7.2 | SC-41 | edge | Arun is the admin's own record, and the view is centered on Kiran (selected from search) | The admin deletes Kiran and confirms | The view centers on Arun | generated 2026-12-13 (re-review v0.17) |
| AC-ft-176 | 6.7.3 | SC-41 | happy | The tree is centered on Arun | The admin searches "Ravi Mehta" and selects the result | The view centers on Ravi and shows his parents Gopal and Kamala, his spouse Sita, and his children Arun, Meera and Kiran | generated 2026-12-13 (re-review v0.17) |
| AC-ft-177 | 1.11.1 | SC-40 | negative | Arun's record is open for editing; his contact number has been changed to "9800000005", and Priya is being added as his spouse with marriage date 14/12/2026 | The admin saves | Nothing is saved: Arun's contact number is unchanged and Priya isn't his spouse. "Marriage date can't be in the future." is shown, and "9800000005" and the spouse entry are still on the form | generated 2026-12-13 (re-review v0.17) |
| AC-ft-178 | 1.11.2 | SC-40 | negative | Arun (born 10/01/1980) has no father, no one named "Suresh Mehta" exists, and on Arun's form a new father "Suresh Mehta" (Male, born 01/01/1990) is being created | The admin saves | It's rejected with "A parent must be born before their child.", Arun still has no father, and a search for "Suresh Mehta" finds no one | generated 2026-12-13 (re-review v0.17) |
| AC-ft-179 | 1.11.4 | SC-40 | negative | Arun's record is open for editing, and his home address has been changed to "12 MG Road, Pune" without saving | The admin chooses "Cancel" | Arun's saved home address is unchanged | generated 2026-12-13 (re-review v0.17) |
| AC-ft-180 | 1.11.3 | SC-40 | edge | The admin is on the "Add person" form | They look for a way to add photos before the first Save; then they save "Asha Rao" (Female) and choose "Edit" | No photo upload is offered before the first Save; after it, Edit offers photo upload | generated 2026-12-13 (re-review v0.17) |
| AC-ft-181 | 1.11.3, 1.11.4 | SC-40 | edge | Arun's record is open for editing | The admin uploads a JPG, then chooses "Cancel" | The photo is still on Arun's record | generated 2026-12-13 (re-review v0.17) |
| AC-ft-182 | 1.7.5 | SC-4 | edge | Arun's record is open for editing | The admin uploads an 8 MB, 4,000 × 3,000 pixel JPG, and a tester checks the stored photo file | The stored file is a JPG of at most 500 KB, 2,048 pixels on its longest side | generated 2026-12-13 (re-review v0.17) |
| AC-ft-183 | 1.7.7 | SC-4 | happy | Arun has one photo | The admin chooses "Delete" on that photo | "Delete this photo? This can't be undone." is shown with "Delete" and "Cancel", and the photo is still there | generated 2026-12-13 (re-review v0.17) |
| AC-ft-184 | 1.7.7 | SC-4 | negative | The photo delete message for Arun's photo is showing | The admin chooses "Cancel" | The photo is not deleted and is still shown on Arun's record | generated 2026-12-13 (re-review v0.17) |
| AC-ft-185 | §7.6.1 | SC-39 | happy | A photo was added to Arun's record 8 days ago, and a weekly copy has been made since | The owner looks in the backup storage area | A database copy listing that photo is there; the photo file itself is not, because only the database is copied weekly | changed v0.19 (Owner, 2026-12-13: "Database only, weekly"); replaces "A copy of that photo is there"; re-signed by the owner, 2026-12-13 ("approved") |
| AC-ft-186 | 2.7.5 | SC-7 | negative | Arun has no spouse | The admin tries to add Arun as his own spouse | It's rejected with "Arun Mehta can't be their own spouse." and no spouse link is saved | generated 2026-12-13 (re-review v0.17) |
| AC-ft-187 | 2.7.6, 2.6.3 | SC-7 | negative | Arun and Priya have a spouse link with status divorced | The admin tries to add Priya as Arun's spouse again | It's rejected with "Arun Mehta is already Priya Shah's spouse." and Arun still has one link to Priya, divorced | generated 2026-12-13 (re-review v0.17) |
| AC-ft-188 | 2.6.3 | SC-6 | happy | Arun and Priya have a spouse link with status divorced | The admin changes its status to current and saves | The save succeeds, and Arun and Priya have one spouse link, with status current | generated 2026-12-13 (re-review v0.17) |
| AC-ft-189 | 2.6.4, 6.6.2 | SC-6 | edge | "Vikram Rao" (Male) and "Dev Rao" (Male), both alive, have no spouse | The admin adds Dev as Vikram's spouse with status current, saves, and opens "View details" for Vikram | The link saves, and Vikram's record lists "Husband (current): Dev Rao" | generated 2026-12-13 (re-review v0.17) |
| AC-ft-190 | 9.2.6.1 | SC-38 | edge | Someone has entered a wrong password 4 times in the last 5 minutes | They sign in correctly, sign out, and then enter a wrong password 4 more times | None of those 4 attempts shows "Too many attempts. Try again in 15 minutes."; each shows "Username or password is incorrect." | generated 2026-12-13 (re-review v0.17) |
| AC-ft-191 | 9.2.6.2 | SC-38 | edge | Sign-in was locked by 5 wrong attempts, and 10 minutes into the lock a wrong password was entered again | 16 minutes after the lock started, the admin enters the correct username and password | They are signed in | generated 2026-12-13 (re-review v0.17) |
| AC-ft-192 | 9.2.8 | SC-38 | security | The admin is signed in on a phone and on a desktop | The owner replaces the password hash in the database, then the admin opens the tree on each device | Both devices show the sign-in screen | generated 2026-12-13 (re-review v0.17) |
| AC-ft-193 | 9.2.1 | SC-27 | edge | The admin's username is set as "admin" | The admin signs in with username "  ADMIN " and the correct password | They are signed in | generated 2026-12-13 (re-review v0.17) |
| AC-ft-194 | 9.2.1 | SC-27 | negative | The admin's password is set as "family-tree-77" | The admin signs in with the correct username and "FAMILY-TREE-77" | They aren't signed in, and "Username or password is incorrect." is shown | generated 2026-12-13 (re-review v0.17) |
| AC-ft-195 | §7.1.1 | SC-16 | security | The admin is signed in, and Kiran exists | A page on another website, opened in the same browser, sends a request to delete Kiran | The request is refused, and Kiran is still in the tree | generated 2026-12-13 (re-review v0.17) |
| AC-ft-196 | §7.1.1 | SC-16 | security | The admin is signed in | A tester runs `document.cookie` in the browser console on the site | The session cookie isn't listed | generated 2026-12-13 (re-review v0.17) |
| AC-ft-197 | 6.3.3 | SC-14 | edge | The tree is centered on Arun, with his father Ravi shown | The admin expands Ravi | Arun's node appears once in the tree, joined to Ravi by a parent line; no second "Arun Mehta" node is drawn | generated 2026-12-13 (re-review v0.17) |
| AC-ft-198 | 6.3.3 | SC-14 | edge | "Vikram Rao" (Male, born 1980) is Meera's spouse and also her cousin: his mother "Uma Joshi" is Sita's sister (both children of Hari and Lata Joshi). The tree is centered on Meera, with Vikram shown as her spouse | The admin expands Vikram, then expands Uma | Vikram's node appears once, with a spouse line to Meera and a child line to Uma; Sita, shown again as Uma's sister, also appears once | generated 2026-12-13 (re-review v0.17) |
| AC-ft-199 | 6.3.5 | SC-14 | happy | Arun is the admin's own record | The admin signs in | The tree opens centered on Arun, and Arun's expand/collapse button shows "−" | generated 2026-12-13 (re-review v0.17) |
| AC-ft-200 | 3.6 | SC-9 | happy | "Ravi Mehta" (Male, born 05/05/1950) exists | The admin adds a new person "Ravi Mehta" (Male, born 2015) and saves | The save succeeds with no warning, and a search for "Ravi Mehta" lists two people | generated 2026-12-13 (re-review v0.17) |
| AC-ft-201 | 3.7 | SC-9 | happy | Two people named "Ravi Mehta" exist: one alive, born 05/05/1950; one deceased, born 1902, died 1970 | The admin opens the existing-person picker to set a father and types "Ravi" | Both are listed, one showing "Age 76" and the other "1902 – 1970", each with its photo or avatar | generated 2026-12-13 (re-review v0.17) |
| AC-ft-202 | 3.7, 8.2 | SC-9 | edge | Kiran has been deleted, and Ravi exists | The admin types "  RAV " into the existing-person picker | Ravi Mehta is offered; Kiran is never offered | generated 2026-12-13 (re-review v0.17) |
| AC-ft-203 | 2.9.4.4 | SC-24 | negative | Meera is born "1983" (year only), and "Vikram Rao" (Male, born 1980) is not her spouse | The admin adds Vikram as Meera's spouse with marriage date 05/05/1983 and saves | Nothing is saved, and "Marriage date must be within both spouses' lifetimes." is shown | generated 2026-12-13 (re-review v0.17) |
| AC-ft-204 | 2.9.4.4 | SC-24 | edge | Priya (born 1981) is deceased with year-only death date 2015, and Arun has no spouse | The admin adds Priya as Arun's spouse with marriage date 01/06/2015 and status widowed, and saves | The spouse link saves | generated 2026-12-13 (re-review v0.17) |
| AC-ft-205 | 2.9.5 | SC-24 | edge | The admin's device shows 13/12/2026 00:30 India time (still 12/12/2026 by UTC) | The admin adds "Asha Rao" (Female) with birth date 13/12/2026 and saves | The record saves; the birth date isn't treated as in the future | generated 2026-12-13 (re-review v0.17) |
| AC-ft-206 | 6.3.1 | SC-14 | happy | The tree is centered on Arun; Kiran is shown as Arun's brother | The admin expands Kiran | Kiran's father Ravi and his siblings Arun and Meera are shown, each drawn once | generated 2026-12-13 (re-review v0.17) |
| AC-ft-207 | 6.2.2 | SC-2 | edge | "Asha Rao" is deceased with year-only birth 1932 and year-only death 1998 | The admin views her node | It shows "1932 – 1998", with no "c." or other marker | generated 2026-12-13 (re-review v0.17) |
| AC-ft-208 | 1.5.1 | SC-22 | happy | Arun's record is open for editing | The admin enters home address "Flat 4, Shanti Niwas, Pune 411001" and map location link "https://maps.app.goo.gl/abc123", saves, and opens "View details" | Both the address and the link are shown | generated 2026-12-13 (re-review v0.17) |
| AC-ft-209 | 6.6.5 | SC-33 | happy | Arun's father is Ravi, his mother Sita, his current spouse Neha; his siblings are Meera (born 1983) and Kiran (born 1985); Ravi's parents are Gopal and Kamala; Arun has no children | The admin opens "View details" for Arun | Relatives are listed in exactly this order: Father: Ravi Mehta; Mother: Sita Mehta; Wife (current): Neha Mehta; Sister: Meera Mehta; Brother: Kiran Mehta; Paternal Grandfather: Gopal Mehta; Paternal Grandmother: Kamala Mehta | generated 2026-12-13 (re-review v0.17a) |
| AC-ft-210 | 6.6.5 | SC-14 | happy | Ravi's children are Arun (born 10/01/1980), Meera (born 1983) and Kiran (born 1985) | The admin expands Ravi in the tree | His children are drawn left to right as Arun, Meera, Kiran | generated 2026-12-13 (re-review v0.17a) |
| AC-ft-211 | 6.6.5 | SC-33 | edge | Arun has spouse Priya (divorced, married 01/03/2005), spouse Neha (current, married 2010) and spouse "Lata Rao" (Female, current, no marriage date) | The admin opens "View details" for Arun | The spouses are listed as Priya Shah, then Neha Mehta, then Lata Rao | generated 2026-12-13 (re-review v0.17a) |

---

## Open Questions

`[BLOCKING]` = the build would differ depending on the answer. Classifications marked _(proposed)_ were set by the review and need the owner to confirm.

| ID | Question | Owner | Blocking? | Affects |
|---|---|---|---|---|
| OQ-55 | **Reclassified NON-BLOCKING by the owner, 2026-12-13: checked during setup.** Photo compression is settled (1.7.5). Remaining Dev checks against Cloudflare's free-plan limits: (c) the strongest hash that fits the per-request CPU limit (9.2.4, §9.4); (d) how the weekly copy of the database and photos runs (§7.6.1, §9.6). If (d) can't run free, it is raised before launch. | Owner (Dev), at setup | [NON-BLOCKING] | 9.2.4, §7.6.1, §9.4, §9.6 |

_Raised by the Stage 3c re-review, 2026-12-13. Closed by the owner the same day (batch 1): OQ-54 (one Save covers fields, parents and spouses; photos act immediately; 1.11) and OQ-56 (where the view goes; 6.7). The §9 parking was approved. Closed by the owner in batch 2: OQ-57 (photos backed up weekly, §7.6.1; photo delete asks first, 1.7.7), OQ-58 (own spouse and second link blocked, one link per couple, same-gender allowed; 2.6.3, 2.6.4, 2.7.5, 2.7.6), OQ-61 (count reset, lock not extended, password change ends sessions, username case and spaces, cross-site requests; 9.2.1, 9.2.6.1, 9.2.6.2, 9.2.8, §7.1.1). OQ-55 narrowed (browser compression to at most 500 KB). Closed by the owner in batch 3: OQ-59 (each person drawn once, collapse keeps shared people, center starts expanded; 6.3.2–6.3.5), OQ-60 (same names allowed; the picker shows the 6.2 line and photo; 3.6, 3.7, 8.2), OQ-62 (full marriage date against year-only birth or death; "today" is the device date; 2.9.4.4, 2.9.5), OQ-64 (deleted photos stay in the backup 4 weeks; §7.6.1). Editorial fixes approved: § and W prefixes (M25) and the L7 clean-up. Batch 4: OQ-63 closed (orderings, 6.6.5); OQ-55 reclassified non-blocking by the owner. The owner signed AC-ft-1–208 as QA ("Approved") and confirmed §9 and §11 as Dev ("Confirmed")._

_Closed by owner answers. Stage 1: OQ-3, 4, 5. Review: OQ-6, 7, 9, 12, 14, 15, 15a, 17, 19, 20, 21, 22, 23, 25, 26, 27, 28, 30, 32, 34, 35, 39, 40, 42, 44 (multiple trees removed), 46 (hosting: free if possible), 47, 48, 52 (Cloudflare chosen). OQ-53 (backups) was delegated by the owner and decided by the review. OQ-1, 2 and 24 were closed when the owner confirmed the drafted wording, 2026-12-13._

_Closed by the review on the owner's request (2026-12-13), see "Review decisions": OQ-8, 10, 11, 13, 16, 18, 29, 31, 33, 36, 37, 38, 41, 43, 45, 49, 50, 51._

_Owner answers, in order (each later answer supersedes earlier ones where they conflict):_
- _Stage 1: relationships derived from parents; link = pick existing; family editors, owner-only delete (superseded 12-13: single admin); soft delete; concurrent-edit warning (later kept, 4.2); many spouses with status; import/export (both removed 12-13); self-centered view (superseded 12-13: tree chosen at login); profile photo and gender avatar._
- _2026-12-12: no Google Maps, pasted link, valid URL, clickable. Viewer roles (superseded 12-13). No invitations. Gender required, one gender; both-parents and spouse-relative blocked. Default status alive (over-120 rule superseded 12-13). Removable links. Invalid dates blocked._
- _2026-12-13: delete confirmed, permanent, hidden not erased; message delegated to the review. Father Male / mother Female. Marriage within both lifetimes. Parent born after child blocks. Several current spouses. Same-year year-only rules. Over-120 rule removed. Death date cleared when switched to alive. Display formats. Expand/collapse button. Desktop and phone. Single admin user; no user management. Public links, change history, adoption/step/guardian and notifications out. Stories and multiple trees in._
- _2026-12-13, batch 6: the same person can be in several trees (e.g. after marriage); links across trees allowed; trees created by name and switched with a dropdown; tree chosen at login. All exports out. Admin username and password kept in the database, changed and reset there, no in-site password change, stored as plain text. Planning size 5,000 people per tree, opening in under 2 seconds; hosting decided later. Story: 2,000 characters, plain text, cut off when longer, not exported. "View details" button; collapse hides nested expansions._
- _2026-12-13, batch 7: "for now keep only single tree". Multiple trees removed (13, §12), superseding batch 5 and batch 6 tree answers. The batch 6 plain-text password question ("keep plain text, or hash?") was not re-answered; the batch 6 decision (plain text) stands._
- _2026-12-13, AC generator questions: error messages delegated to the review (1.10); no markup support, so all text fields are plain text (1.9); the full record lists labeled relatives (6.6); speed not tested (7.4.2); phone browsers Safari and Chrome (7.3.1); centering on own record confirmed (6.1, was OQ-48); "for everyone" dropped from the delete message (5.2.1); https accepted (1.5.3); 2.7.2 removed; same-date parent/child blocked (2.8)._
- _2026-12-13, after the AC generator: "now keep answer as per your intelligence" — the remaining open points were delegated to the review (see "Review decisions"). Hosting: "hosting budget is very less and cheap. free is possible" (7.5)._
- _2026-12-13: "proceed". The review drafted §8–§11 for the owner to confirm, and filled the gaps found while drafting (1.7.5, 1.7.6, 9.2.5, 9.2.6)._
- _2026-12-13: "choose cloudfare" (9.2, 7.5). Backups: "since this is personal project you can suggest where to keep" (decided by the review, 7.6)._
- _2026-12-13: "ok" to the full confirmation list: drafted Vision, Problem and Success Metrics; all review decisions; §8–§11; and sign-off of the 171 ACs. The owner then replied "approved" for the ACs._
- _2026-12-13: "hash". The password is stored as a hash, not plain text (9.2.4, 9.2.7), superseding the batch 6 decision._
- _2026-12-13: "approved" for AC-ft-115 and AC-ft-172–174._

### Review decisions

On 2026-12-13 the owner asked the review to answer the remaining open questions itself ("now keep answer as per your intelligence"). Each answer below is written into the Solution as a numbered clause and tested by the ACs listed. **Confirmed by the owner, 2026-12-13 ("ok"), all rows.** If the owner later changes a row, the clause and its ACs change with it. Two items were deliberately not decided by the review: the hosting budget (the owner answered it, §7.5) and password storage (the owner's decision, 9.2.4; later changed by the owner to hashed, v0.16).

| Was | Decision | Why this default | Clause | ACs |
|---|---|---|---|---|
| OQ-36 | Spaces trimmed; spaces-only name = missing. Max lengths: name 100, address 500, contact numbers 20, map link 2,000. Contact numbers: digits, spaces, + - ( ) only | Common limits that fit real names, addresses and international numbers; stops junk in phone fields | 1.1.2–1.1.4 | 119–128, 29, 30 |
| — | A blocked save saves nothing and keeps the form filled (photo rejection excepted) | Losing typed data on an error is the worst outcome for a single admin | 1.1.5 | 129 |
| OQ-8 | Address kept alongside the link; an invalid link blocks the whole save | Same rule as every other field (1.1.5); simplest to explain | 1.5.1, 1.5.3 | 129 |
| OQ-10 | 20 photos, 10 MB each, JPG/PNG/HEIC confirmed; HEIC must display everywhere | Matches phone cameras; HEIC is the iPhone default and the owner uses Safari | 1.7.1 | 130–133 |
| OQ-38 | Deleting the profile photo returns to the avatar; uploading never sets a profile photo by itself | Keeps the node predictable: only an explicit choice changes it | 1.7.3 | 134 |
| OQ-45 | After cut-off, "Story was shortened to 2,000 characters." | Silent data loss would surprise the admin | 1.8.2 | 135, 136 |
| OQ-11 | Half-siblings labeled Brother/Sister, like full siblings | Matches everyday use; the record already shows each parent | 2.2, 6.6.4 | 102 |
| OQ-31 | Spouse link shared: same status and date on both records, changed from either; "widowed" not checked | One link, two views, avoids records that disagree; checking widowed would add a rule the owner didn't ask for | 2.6.2 | 137–139 |
| OQ-29 | Year-only marriage in a spouse's birth year is blocked | Consistent with the same-year rules the owner chose for parents (2.9.4.1–2) | 2.9.4.3 | 140 |
| OQ-51 | When several rules break, every message is shown together | The admin can fix everything in one go | 2.10 | 141 |
| OQ-13 | No confirmation when replacing a parent | Replacing can be undone by replacing again; delete is the only irreversible action | 3.3 | 142 |
| OQ-37 | Concurrent-edit notice kept for two browsers/devices, with "Overwrite with my changes" / "Discard my changes" | The owner uses both phone and desktop, so this can happen | 4.2, SC-10 | 143–145 |
| OQ-41 | Deleting own record → prompted to pick or create again | The tree needs a center (6.1) | 5.5 | 146 |
| OQ-16 | Clicking a node outside its buttons does nothing | The owner chose explicit buttons (6.3, 6.4); avoids accidental opens on a phone | 6.4 | 147 |
| OQ-49 | Son/Daughter; Husband/Wife with status, e.g. "Wife (current)" | Follows the gender-label rule (6.6.3) | 6.6.2 | 148, 149 |
| OQ-33 | Own-record prompt can't be skipped; empty tree offers only "create" | Without an own record there is nothing to center on | 7.1, 7.2 | 150–152 |
| OQ-50 | Desktop: current Chrome, Edge, Safari | The browsers with nearly all desktop use; Safari and Chrome match the owner's phone | §7.3.2, SC-37 | 153–155 |
| OQ-18 | Search: any part of the name, any case, spaces trimmed, alphabetical; "No people found." | What people expect from a name search | 8.2, SC-36 | 156–159 |
| OQ-43 | "Age 146" for an old record with no status is accepted | The owner removed the over-120 rule on purpose; status is set by hand | 1.6.4 | — |
| OQ-52 (part) | Photos stored as JPG, at most 2,048 px on the longest side; original not kept. Full storage: "Photo storage is full. Delete some photos to add more." | Lets free storage hold thousands of photos; solves HEIC display. Photos still look sharp on any screen | 1.7.5, 1.7.6 | 160–163 |
| — (found while drafting §9) | Stay signed in 30 days; "Sign out" on every screen | No sign-in length or sign-out was specified; 30 days suits a personal site on your own devices | 9.2.5, SC-38 | 164–166 |
| — (found while drafting §9) | 5 wrong attempts in 15 minutes lock sign-in for 15 minutes | The password is the site's only protection, so guessing must be slowed | 9.2.6, SC-38 | 167, 168 |
| — | §8 UX, §9 Technical Architecture (Cloudflare free plan proposed), §10 none, §11 API drafted | You asked the review to proceed; confirmed by the owner as UX and Dev, 2026-12-13 (H8, H9 closed). In v0.17, §9 was partly parked and §11 changed for 1.11 | §8–§11 | — |
| OQ-53 | Backups: a weekly automatic copy kept in Cloudflare (last 4), plus a monthly owner download to their personal cloud drive and computer; backups kept private | A free, low-effort plan; a second copy outside Cloudflare covers losing the account; the backups hold everyone's private details | §7.6, §9.6, SC-39 | 169–171 |
| OQ-1, 2, 24 | Vision, Problem and Success Metrics drafted from the brief | Drafted by the review; confirmed by the owner, 2026-12-13 ("ok"), closing OQ-1, 2, 24 | §1, §2, §13 | — |

---

## Change log

| Version | Date | Change | Sign-offs invalidated |
|---|---|---|---|
| v0.3 | 2026-12-12 | Aligned to template; map integration replaced by a pasted link; viewer role added; cross-references normalized; OQ register got a Blocking column. | None. No sign-offs recorded yet |
| v0.4 | 2026-12-12 | Batch 1: gender required; map link validation; default status and over-120 rule; impossible links; import difference review; two viewer levels; no invitations. | None |
| v0.5 | 2026-12-12 | Batch 2: Male/Female; invalid dates blocked; removable links; user deactivation; limited-viewer fields. | None |
| v0.6 | 2026-12-13 | Batch 3: GEDCOM import removed; delete permanent; owner-created accounts; role changes; father/mother gender; parent-after-child blocks. | None |
| v0.7 | 2026-12-13 | Batch 4: over-120 removed; delete confirmation; owner-set passwords; several current spouses; same-year year-only rules. | None |
| v0.8 | 2026-12-13 | Batch 5: single admin; user management removed; multiple trees and stories added; literal display formats; expand/collapse; devices; scale and cost placeholders. | None |
| v0.9 | 2026-12-13 | Batch 6: **all exports removed** (10, 12, 6.11, 6.13, SC-17, SC-19; §12; §10 now has no integrations). Trees: created by name, dropdown switch, chosen at login, shared people, links across trees (13.1–13.6, 3.1, 3.4, 5.7, 6.1, 6.7, 6.15, SC-30). Admin credentials managed in the database, plain text, no in-site password screens (9.2.2–9.2.4, 7.2, 6.16, §5, §12, SC-27). Story limits (1.8.1–1.8.3, SC-29). "View details" (6.4, SC-33); nested collapse (6.3.2, SC-14). Scale 5,000 / under 2 s (7.4, SC-32). OQ-16, 20, 22, 35, 45, 46, 47 closed or narrowed. | None |
| v0.10 | 2026-12-13 | Batch 7: **single tree only.** 13, 5.7, 6.15 and SC-30 marked removed; multiple trees added to §12. Cross-tree text removed from 3.1, 3.4, 5.2.1, 5.3, 6.3 (workflow), 8.2, §5, §8, §9, §11, SC-11. 6.1 restored to centering on the admin's own record (inferred, OQ-48); 6.7, 6.16, 7.4, SC-13, SC-32 adjusted. OQ-44 closed; OQ-33 narrowed; OQ-48 added. **No blocking OQs remain.** _(v0.11 below.)_ v0.9 multi-tree text, for reference: 13.1 create a tree by name; 13.2 dropdown to switch; 13.3 choose a tree at login; 13.4 people shared between trees; 13.5 links across trees; 13.6 open questions on membership, view boundary, removal, rename/delete. | None |
| v0.11 | 2026-12-13 | AC generator answers. Literal messages added (1.1.1, 1.5.3, 1.7.4, 2.7.1, 2.7.3, 2.7.4, 2.8, 2.9.1–2.9.4.2, 9.2.1) with the delegation recorded in 1.10. Plain-text rule for all text fields (1.9, SC-34). Labeled relatives on the full record (6.6, SC-33 changed). 2.7.2 removed (SC-7 changed). 2.8 now blocks the same date (SC-8 changed). Delete message drops "for everyone" (5.2.1). https accepted (1.5.3). 6.1 confirmed. Phone browsers (7.3.1). Speed is a design target only (7.4.2, SC-32). OQ-48 closed; OQ-8, 41, 46 narrowed; OQ-49, OQ-50 added. | None |
| v0.12 | 2026-12-13 | Owner delegated the remaining open points to the review; each decision is listed under "Review decisions". New clauses 1.1.2–1.1.5, 2.6.2, 2.10, 7.3.2; changed 1.5.1, 1.5.3, 1.6.4, 1.7.1, 1.7.3, 1.7.4, 1.8.2, 2.2, 2.9.4.3, 3.3, 4.2, 5.5, 6.4, 6.6.2, 6.6.4, 7.1, 7.2, 7.3, 8.2. Hosting answered by the owner: free if possible (7.5); OQ-52 added for photo storage. §1, §2 and SM-ft-1/2 drafted for the owner to confirm. SC-10 revived; SC-35, 36, 37 added. 41 ACs added (AC-ft-119–159); AC-ft-29, 30 (contact format) and 102 (half-sibling citation) changed. 19 OQs closed. | AC-ft-29, AC-ft-30 (unsigned, so nothing to re-sign) |
| v0.13 | 2026-12-13 | Owner said "proceed". §8 UX (screen list), §9 Technical Architecture (Cloudflare free plan proposed), §10 (none) and §11 API resources drafted by the review, owner to confirm. New clauses 1.7.5 (stored photo size), 1.7.6 (storage full), 9.2.5 (30-day sign-in, Sign out), 9.2.6 (sign-in lock); 6.16 and 7.5 updated; SC-38 added. AC-ft-160–168 added. OQ-52 reworded (check free limits), OQ-53 added (backups). v0.12 kept as `vision-doc-family-tree.v0.12.md`. | None |
| v0.14 | 2026-12-13 | Owner chose Cloudflare (7.5, 9.2; OQ-52 closed). Backups added as 7.6.1–7.6.4 and 9.6, decided by the review on the owner's request (OQ-53 closed); SC-39 added; AC-ft-169–171 added. v0.13 kept as `vision-doc-family-tree.v0.13.md`. | None |
| v0.15 | 2026-12-13 | Owner replied "ok" to the confirmation list. §1, §2, SM-ft-1/2 confirmed (OQ-1, 2, 24 closed; register empty). Every review decision confirmed. §8–§11 confirmed. §14 signed off by the owner as QA. v0.14 kept as `vision-doc-family-tree.v0.14.md`. | None |
| v0.16 | 2026-12-13 | Owner chose "hash": 9.2.4 now stores a password hash; 9.2.7 adds the hash command; 9.2.2, 9.2.6, 7.2, 7.6.3, 9.3 and SC-27 updated. H14 closed. AC-ft-115 changed; AC-ft-172–174 added. v0.15 kept as `vision-doc-family-tree.v0.15.md`. | AC-ft-115 (owner's QA sign-off) |
| v0.16a | 2026-12-13 | Owner re-signed AC-ft-115 and AC-ft-172–174 ("approved"). §14 fully signed off; verdict READY. | None |
| v0.17 | 2026-12-13 | **Stage 3c fresh-session re-review:** verdict CONCERNS (H16–H18, M25–M32, L7–L10; `review-family-tree.md`). Batch 1 answers applied. New 1.11 (one Save: fields, parents and spouses together; photos act immediately and only on a saved person; Cancel). New 6.7 (view after add, delete and search). 1.1.5, 1.7.5 (compressed before saving), 8.1, W6.1, W6.6, W6.9, §8.1, SC-1 changed; SC-40, SC-41 added. §9.3, most of §9.4, and the §9.6 mechanism **parked** (owner approved). §11 now sends parents and spouses inside PersonInput; the two spouse endpoints are parked (Dev to re-confirm). OQ-55, 57–63 opened; OQ-54, 56 closed. AC-ft-1, 18, 19, 131, 134, 160, 161 changed; AC-ft-175–181 added. **Batch 2:** browser compression to a JPG of at most 500 KB (1.7.5, §9.4, §11 photo row, §9.2 capacity); photo delete asks first (1.7.7, §8.1, §8.4); photos backed up weekly (§7.6.1, §9.6); one link per couple, same-gender spouses, own-spouse and second-link blocks (2.6.3, 2.6.4, 2.7.5, 2.7.6); username ignores case and spaces (9.2.1); attempt-count reset and lock not extended (9.2.6.1–9.2.6.2); password change ends sessions (9.2.8); cross-site requests refused and the cookie protected (§7.1.1). SC-6, 7, 16, 38, 39 changed. AC-ft-134 and 171 changed; AC-ft-182–196 added. OQ-57, 58, 61 closed; OQ-55 narrowed; OQ-64 added. **Batch 3:** each person drawn once in the tree, with collapse keeping shared people and the center starting expanded (6.3.2–6.3.5, §8.2, SC-14); same names allowed and a picker that tells them apart (3.6, 3.7, 8.2, SC-9); full marriage date against year-only birth or death (2.9.4.4); "today" is the device's date (2.9.5, §9.4, SC-24); deleted photos kept in the backup 4 weeks (§7.6.1). 2.10 now includes 1.5.3. 1.10 list completed. **Editorial:** § prefixes for §7/§9 items and W prefixes for workflows (reference convention, §7–§9, §11, §13, Review decisions, AC-ft-110, 117, 118, 153–155, 169–171); the stray "\1" and the not-drafted list in the §14 note fixed; stale rows in Review decisions fixed; SC-37 put back in order. AC-ft-96, 97 changed; AC-ft-197–208 added. OQ-59, 60, 62, 64 closed. v0.16 kept as `vision-doc-family-tree.v0.16.md`. | AC-ft-1, 18, 19, 96, 97, 131, 134, 160, 161, 171 (owner's QA sign-off); §9, §11 (owner's Dev confirmation) |
| v0.17a | 2026-12-13 | Batch 4: orderings (6.6.5, SC-33; AC-ft-209–211 added); OQ-63 closed; OQ-55 reclassified NON-BLOCKING (setup checks; §9.4, §9.6 text). The owner signed AC-ft-1, 18, 19, 96, 97, 131, 134, 160, 161, 171 and 175–208 as QA ("Approved") and confirmed §9 and §11 as Dev ("Confirmed"). | None (AC-ft-209–211 are new) |
| v0.17b | 2026-12-13 | The owner signed AC-ft-209–211 as QA ("approved"). §14 is fully signed (211 rows); ready for the Gate. | None |
| v0.19 | 2026-12-13 | **Construction changes, decided by the owner while UOW-17–19 were built.** §9.2 and 7.5: photos are held in **Workers KV**, not R2, because R2 asks for a debit card; KV's free 1 GB holds about 1,900 photos. §7.6.1: the weekly copy is the **database only** — photos are no longer copied weekly and the 4-week rule for deleted photos is gone, with photos kept safe by the monthly download (7.6.2). 7.6.4 and AC-ft-171 and AC-ft-185 follow. v0.18 kept as `history/vision-doc-family-tree.v0.18.md`. | AC-ft-171, AC-ft-185 — both re-signed by the owner, 2026-12-13 ("approved") |
| v0.20 | 2026-12-15 | Owner, after using the tree: spouses always shown beside everyone on screen (6.3.6); Expand all / Collapse all (6.3.7); a "+" with nothing to show says so (6.3.8); a heart on a current marriage's line (§8). No ACs added or changed. v0.19 kept as `vision-doc-family-tree.v0.19.md`. | None |
| v0.23 | 2026-12-15 | Owner: "How are they related?" between any two people, named in English and Marathi (6.8); relation words now follow the language too (8.3). No ACs added or changed. v0.22 kept as `vision-doc-family-tree.v0.22.md`. | None |
| v0.22 | 2026-12-15 | Owner: three tree views, Surname Family (default), Extended Family and Relationship (6.3.9); Expand all and Collapse all are two buttons and follow the view (6.3.7). No ACs added or changed. v0.21 kept as `vision-doc-family-tree.v0.21.md`. | None |
| v0.21 | 2026-12-15 | Owner: names can be shown in Marathi (8.3); deleting a person asks a security question (5.2.3). No ACs added or changed. v0.20 kept as `vision-doc-family-tree.v0.20.md`. | None |
| v0.18 | 2026-12-13 | **Gate: GO** (owner as PM and Tech Lead; Stage 5 refinement waived). Citation fixes from story generation: AC-ft-96/97 now also cite 6.3.4 (Req column only; content unchanged); §14 not-drafted list now names §7.4 and §7.4.1. §9.2: one Worker serves screens and API (owner, as Dev). v0.17b kept as `vision-doc-family-tree.v0.17b.md`. | None (no AC content changed) |
