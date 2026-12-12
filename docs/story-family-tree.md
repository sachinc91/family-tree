# Story record — Family Tree Website (draft)

> **Stage 4, Story Generation.** Generated 2026-12-13 from `vision-doc-family-tree.md` **v0.17b**. The Stage 3c re-review verdict is READY, and all 211 ACs are signed off by the owner as QA.
> **Local file only.** Nothing has been created or changed in Jira or any other system, and nothing will be: the owner declined Jira changes (2026-12-13).
> **Epic:** none. This is a standalone story for a personal project with no Jira (Vision Doc §3: N/A). _Owner, 2026-12-13._
> **Gate (2026-12-13): GO.** Recorded by the owner as PM and Tech Lead. Stage 5 Story Refinement was **waived** by the owner (one-person project). Inputs: `vision-doc-family-tree.md` v0.18 and this story. Open at GO: OQ-55 only (non-blocking setup checks).
> **Next:** `units-of-work-generator` → `units-of-work-family-tree.md`.

## Story

**As** the family's record-keeper, and the only user of the site (the admin),
**I want** a private website where I can record each relative's details, photos and story, and exactly how everyone is related,
**so that** the family's history is kept in one place instead of being lost from memory, phones and papers, and I can browse it as an interactive tree centered on me.

### Description

Family knowledge (who is related to whom, dates, contact details, photos and stories) is scattered and disappears as older relatives pass away. This story delivers a private, single-admin website that holds **one family tree**. In it, the admin can:

- **Add, edit and delete people.** Name and gender are required. The optional fields are dates, status, contact numbers, home address, a pasted map link, up to 20 photos and a plain-text story of up to 2,000 characters.
- **Link people as father, mother or spouse.** Siblings, grandparents and children are worked out from those links, and impossible links and invalid dates are blocked.
- **Browse the tree.** It opens centered on the admin's own record. Each node has expand/collapse and "View details" buttons, and the full record lists labeled relatives.
- **Search by name.**
- **Sign in** with a username and password that are managed outside the site.

The site runs on desktop and phone browsers on Cloudflare's free plan, with weekly automatic backups.

Not in this story (Vision Doc §12): map integration, invitations, any import or export, restoring deleted people, other users or roles, in-site account management, public sharing, change history, adoption/step/guardian relationships, notifications, and multiple trees.

### Success measures (Vision Doc §13)

- **SM-ft-1:** within three months of launch, the tree holds at least three generations on both the owner's father's and mother's sides.
- **SM-ft-2:** the owner can answer "how is X related to me?" for anyone in the tree from the site alone.

The behavior-level success criteria are SC-1 to SC-41 in the Vision Doc. Each AC below names its SC.

## Acceptance criteria

These are all 211 ACs from Vision Doc §14, **with their IDs unchanged**, grouped by the Solution area of their first cited requirement. The Given / When / Then text is copied verbatim. **Vision Doc §14 is the source of truth:** if a row here ever differs from §14, §14 wins, and this file is regenerated.

Shared test data (fictional people Ravi, Sita, Arun, Meera, Kiran, Gopal, Kamala, Neha and Priya Mehta/Shah; "today" = 13/12/2026) is defined in the §14 note of the Vision Doc.


### Solution 1 — Add a person record (63 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-1 | 1.1, 6.7.1 | SC-1 | happy | The admin is on the "Add person" form | They enter full name "Asha Rao", choose gender Female, leave every other field blank, and save | Asha Rao is saved, and the view centers on her node. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ |
| AC-ft-2 | 1.1.1 | SC-1 | negative | The "Add person" form has gender Male chosen and the full name blank | The admin saves | Nothing is saved and "Enter a full name." is shown |
| AC-ft-3 | 1.1.1 | SC-1 | negative | The "Add person" form has full name "Asha Rao" and no gender chosen | The admin saves | Nothing is saved and "Choose a gender." is shown |
| AC-ft-4 | 1.1.1 | SC-1 | negative | The "Add person" form has no full name and no gender | The admin saves | Nothing is saved, and both "Enter a full name." and "Choose a gender." are shown |
| AC-ft-5 | 1.3 | SC-4 | happy | The admin is on the "Add person" form | They open the gender control | It offers exactly two options, Male and Female, and nothing else |
| AC-ft-6 | 1.4 | SC-2 | happy | The admin is adding "Asha Rao" (Female) | They enter the full birth date 15/06/1950 and save | The record saves and "View details" shows birth date 15/06/1950 |
| AC-ft-7 | 1.4 | SC-2 | happy | The admin is adding "Asha Rao" (Female) | They enter the year-only birth date 1950 and save | The record saves and "View details" shows birth date 1950 with no day or month |
| AC-ft-8 | 1.4 | SC-2 | happy | The admin is adding "Asha Rao" (Female) | They leave the birth date unknown and save | The record saves with no birth date |
| AC-ft-9 | 1.5.2, 1.5.4 | SC-22 | happy | Arun's record is open for editing | The admin pastes "https://maps.app.goo.gl/abc123" into Map location link, saves, and opens "View details" | The link is shown as a clickable link that opens https://maps.app.goo.gl/abc123 |
| AC-ft-10 | 1.5.3 | SC-22 | happy | Arun's record is open for editing | The admin pastes "http://maps.google.com/?q=Pune" into Map location link and saves | The link is accepted and saved |
| AC-ft-11 | 1.5.3 | SC-22 | negative | Arun's record is open for editing with no map link saved | The admin types "near the old temple" into Map location link and saves | The value is not saved as the map link, and "Enter a valid web link starting with http:// or https://." is shown |
| AC-ft-12 | 1.6 | SC-3 | happy | The admin is adding "Asha Rao" (Female) and doesn't touch the status control | They save | Asha Rao's status is alive |
| AC-ft-13 | 1.6.1 | SC-3 | happy | The admin is adding "Asha Rao" (Female) | They set status to deceased, leave the death date empty, and save | The record saves as deceased with no death date |
| AC-ft-14 | 1.6.1 | SC-3 | edge | The admin is adding "Asha Rao" (Female, born 15/06/1932) | They set status to deceased, enter death date 02/03/1998, and save | The record saves and "View details" shows death date 02/03/1998 |
| AC-ft-15 | 1.6.2 | SC-3 | negative | Arun's record (alive) is open for editing | The admin looks for a way to enter a death date | No death date can be entered while status is alive |
| AC-ft-16 | 1.6.2 | SC-3 | negative | "Asha Rao" is deceased with death date 02/03/1998 | The admin changes her status to alive and saves | The record saves as alive with no death date |
| AC-ft-17 | 1.6.4 | — | negative | "Asha Rao" is saved with birth year 1880 and status alive | The admin signs out, signs back in, and opens her record without editing it | Her status is still alive; the site hasn't changed it |
| AC-ft-18 | 1.7, 1.11.3 | SC-4 | happy | Arun's record is open for editing | The admin uploads three JPG photos | All three photos are saved at once, without pressing Save, and are shown on Arun's record. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ |
| AC-ft-19 | 1.7.2 | SC-4 | happy | Arun has two photos | The admin marks the second as the profile photo | Arun's tree node shows the second photo. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ |
| AC-ft-20 | 1.7.3 | SC-4 | happy | Arun (Male) has no photos | The admin views the tree | Arun's node shows the default Male avatar |
| AC-ft-21 | 1.7.3 | SC-4 | happy | Meera (Female) has no photos | The admin views the tree | Meera's node shows the default Female avatar, which is different from the Male avatar |
| AC-ft-22 | 1.7.3 | SC-4 | edge | Arun (Male) has two photos and neither is marked as the profile photo | The admin views the tree | Arun's node shows the default Male avatar, not either photo |
| AC-ft-23 | 1.7.4 | — | negative | Arun's record is open for editing | The admin uploads the file "notes.txt" | "notes.txt" isn't attached, and "notes.txt isn't a JPG, PNG or HEIC image." is shown |
| AC-ft-24 | 1.7.4 | — | negative | Arun's record is open for editing, his contact number has been changed to "9800000001", and an upload of "notes.txt" has just been rejected | The admin saves | The new contact number "9800000001" is saved |
| AC-ft-25 | 1.8 | SC-29 | happy | Arun's record is open for editing | The admin enters the story "Grew up in Nashik and moved to Pune in 2001." and saves | "View details" shows exactly that story |
| AC-ft-26 | 1.8.1 | SC-29 | edge | Arun's record is open for editing | The admin enters a story of exactly 2,000 characters and saves | All 2,000 characters are saved and shown |
| AC-ft-27 | 1.8.2 | SC-29 | edge | Arun's record is open for editing | The admin enters a story of 2,001 characters and saves | The save succeeds, and the saved story is exactly the first 2,000 characters |
| AC-ft-28 | 1.9 | SC-34 | security | The admin is adding a person | They enter full name `<b>Asha</b> Rao`, choose Female, and save | The node and "View details" show the text `<b>Asha</b> Rao` exactly as typed, with nothing in bold |
| AC-ft-29 | 1.9, 1.1.4 | SC-34 | security | Arun's record is open for editing | The admin enters contact number `<script>alert(1)</script>` and saves | Nothing is saved, "Enter a contact number using digits, spaces and + - ( ) only." is shown, and no script runs. _Changed 2026-12-13: 1.1.4 now rejects this value; the plain-text display of markup is still tested by AC-ft-28, 31 and 32._ |
| AC-ft-30 | 1.9, 1.1.4 | SC-34 | security | Arun's record is open for editing | The admin enters alternate contact number `<script>alert(1)</script>` and saves | Nothing is saved, "Enter a contact number using digits, spaces and + - ( ) only." is shown, and no script runs. _Changed 2026-12-13: 1.1.4 now rejects this value; the plain-text display of markup is still tested by AC-ft-28, 31 and 32._ |
| AC-ft-31 | 1.9 | SC-34 | security | Arun's record is open for editing | The admin enters home address `<img src=x onerror=alert(1)>`, saves, and opens "View details" | The text is shown exactly as typed; no image loads and no script runs |
| AC-ft-32 | 1.9, 1.8.3 | SC-34 | security | Arun's record is open for editing | The admin enters the story `<script>alert('x')</script> **bold**`, saves, and opens "View details" | The story is shown exactly as typed, with no script run and no formatting applied |
| AC-ft-119 | 1.1.2 | SC-35 | negative | The "Add person" form has gender Male chosen | The admin enters a full name of three spaces and saves | Nothing is saved and "Enter a full name." is shown |
| AC-ft-120 | 1.1.2 | SC-35 | edge | The "Add person" form is open | The admin enters full name "  Asha Rao  " with gender Female and saves | Asha Rao is saved with the full name "Asha Rao", without the leading or trailing spaces |
| AC-ft-121 | 1.1.3 | SC-35 | edge | The "Add person" form has gender Female chosen | The admin enters a full name of exactly 100 characters and saves | The person is saved with all 100 characters |
| AC-ft-122 | 1.1.3 | SC-35 | negative | The "Add person" form has gender Female chosen | The admin enters a full name of 101 characters and saves | Nothing is saved and "Full name can be up to 100 characters." is shown |
| AC-ft-123 | 1.1.3 | SC-35 | negative | Arun's record is open for editing | The admin enters a home address of 501 characters and saves | Nothing is saved and "Home address can be up to 500 characters." is shown |
| AC-ft-124 | 1.1.4 | SC-35 | negative | Arun's record is open for editing | The admin enters contact number "98abc12345" and saves | Nothing is saved and "Enter a contact number using digits, spaces and + - ( ) only." is shown |
| AC-ft-125 | 1.1.4 | SC-35 | happy | Arun's record is open for editing | The admin enters contact number "+91 (22) 555-0101" and saves | The contact number is saved exactly as "+91 (22) 555-0101" |
| AC-ft-126 | 1.1.3 | SC-35 | negative | Arun's record is open for editing | The admin enters a contact number of 21 digits and saves | Nothing is saved and "Contact number can be up to 20 characters." is shown |
| AC-ft-127 | 1.1.4 | SC-35 | negative | Arun's record is open for editing | The admin enters alternate contact number "call me" and saves | Nothing is saved and "Enter a contact number using digits, spaces and + - ( ) only." is shown |
| AC-ft-128 | 1.1.3 | SC-35 | negative | Arun's record is open for editing | The admin enters a map location link starting with "https://" that is 2,001 characters long and saves | Nothing is saved and "Map location link can be up to 2,000 characters." is shown |
| AC-ft-129 | 1.1.5, 1.5.3 | SC-22 | negative | Arun's record is open for editing | The admin changes the contact number to "9800000002", enters map location link "my village" and saves | Nothing is saved, including the contact number, and "9800000002" and "my village" are still on the form |
| AC-ft-130 | 1.7.1, 1.7.4 | SC-4 | negative | Arun's record is open for editing | The admin uploads "wedding.jpg", which is 11 MB | "wedding.jpg" isn't attached and "wedding.jpg is larger than 10 MB." is shown |
| AC-ft-131 | 1.7.1 | SC-4 | edge | Arun's record is open for editing | The admin uploads "wedding.jpg", which is exactly 10 MB | The photo is saved and shown on Arun's record. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ |
| AC-ft-132 | 1.7.1, 1.7.4 | SC-4 | negative | Arun has 20 photos | The admin uploads one more JPG | The photo isn't attached and "A person can have up to 20 photos." is shown |
| AC-ft-133 | 1.7.1 | SC-4 | happy | Arun has a HEIC photo, taken on an iPhone | The admin opens Arun's record in current Chrome on a desktop | The HEIC photo is displayed |
| AC-ft-134 | 1.7.3 | SC-4 | happy | Arun (Male) has a profile photo | The admin deletes that photo and confirms (1.7.7) | Arun's node shows the default Male avatar. _Changed v0.17 (1.11.3, 1.7.7); re-signed by the owner, 2026-12-13._ |
| AC-ft-135 | 1.8.2 | SC-29 | edge | Arun's record is open for editing | The admin enters a story of 2,001 characters and saves | "Story was shortened to 2,000 characters." is shown |
| AC-ft-136 | 1.8.2 | SC-29 | negative | Arun's record is open for editing | The admin enters a story of exactly 2,000 characters and saves | No "shortened" notice is shown |
| AC-ft-160 | 1.7.5 | SC-4 | happy | Arun's record is open for editing | The admin uploads a 4,000 × 3,000 pixel JPG | The photo is shown on Arun's record at 2,048 × 1,536 pixels. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ |
| AC-ft-161 | 1.7.5 | SC-4 | edge | Arun's record is open for editing | The admin uploads a 1,200 × 800 pixel PNG | The photo is shown at 1,200 × 800 pixels, not enlarged. _Changed v0.17 (1.11.3 / 6.7.1); re-signed by the owner, 2026-12-13._ |
| AC-ft-162 | 1.7.6 | SC-4 | negative | The site's photo storage is full, and Arun's record is open for editing | The admin uploads a JPG | The photo isn't attached and "Photo storage is full. Delete some photos to add more." is shown |
| AC-ft-163 | 1.7.6 | SC-4 | negative | The site's photo storage is full, Arun's contact number has been changed to "9800000004", and an upload has just been rejected for full storage | The admin saves | The new contact number "9800000004" is saved |
| AC-ft-177 | 1.11.1 | SC-40 | negative | Arun's record is open for editing; his contact number has been changed to "9800000005", and Priya is being added as his spouse with marriage date 14/12/2026 | The admin saves | Nothing is saved: Arun's contact number is unchanged and Priya isn't his spouse. "Marriage date can't be in the future." is shown, and "9800000005" and the spouse entry are still on the form |
| AC-ft-178 | 1.11.2 | SC-40 | negative | Arun (born 10/01/1980) has no father, no one named "Suresh Mehta" exists, and on Arun's form a new father "Suresh Mehta" (Male, born 01/01/1990) is being created | The admin saves | It's rejected with "A parent must be born before their child.", Arun still has no father, and a search for "Suresh Mehta" finds no one |
| AC-ft-179 | 1.11.4 | SC-40 | negative | Arun's record is open for editing, and his home address has been changed to "12 MG Road, Pune" without saving | The admin chooses "Cancel" | Arun's saved home address is unchanged |
| AC-ft-180 | 1.11.3 | SC-40 | edge | The admin is on the "Add person" form | They look for a way to add photos before the first Save; then they save "Asha Rao" (Female) and choose "Edit" | No photo upload is offered before the first Save; after it, Edit offers photo upload |
| AC-ft-181 | 1.11.3, 1.11.4 | SC-40 | edge | Arun's record is open for editing | The admin uploads a JPG, then chooses "Cancel" | The photo is still on Arun's record |
| AC-ft-182 | 1.7.5 | SC-4 | edge | Arun's record is open for editing | The admin uploads an 8 MB, 4,000 × 3,000 pixel JPG, and a tester checks the stored photo file | The stored file is a JPG of at most 500 KB, 2,048 pixels on its longest side |
| AC-ft-183 | 1.7.7 | SC-4 | happy | Arun has one photo | The admin chooses "Delete" on that photo | "Delete this photo? This can't be undone." is shown with "Delete" and "Cancel", and the photo is still there |
| AC-ft-184 | 1.7.7 | SC-4 | negative | The photo delete message for Arun's photo is showing | The admin chooses "Cancel" | The photo is not deleted and is still shown on Arun's record |
| AC-ft-208 | 1.5.1 | SC-22 | happy | Arun's record is open for editing | The admin enters home address "Flat 4, Shanti Niwas, Pune 411001" and map location link "https://maps.app.goo.gl/abc123", saves, and opens "View details" | Both the address and the link are shown |

### Solution 2 — Relationships (44 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-33 | 2.1 | SC-5 | happy | Arun has no father or mother set | The admin sets Ravi as Arun's father and Sita as his mother, and saves | Expanding Arun shows Ravi and Sita as his parents |
| AC-ft-34 | 2.2 | SC-5 | happy | Arun and Meera both have father Ravi and mother Sita, and no sibling has been entered by hand | The admin expands Arun | Meera is shown as Arun's sibling |
| AC-ft-35 | 2.2 | SC-5 | edge | Arun has father Ravi and mother Sita; Kiran has father Ravi and no mother | The admin expands Arun | Kiran is shown as Arun's sibling |
| AC-ft-36 | 2.3, 6.6.1 | — | happy | Arun's father is Ravi, and Ravi's parents are Gopal (Male) and Kamala (Female) | The admin opens "View details" for Arun | It lists "Paternal Grandfather: Gopal Mehta" and "Paternal Grandmother: Kamala Mehta" |
| AC-ft-37 | 2.3, 6.6.1 | — | happy | Arun's mother is Sita, and Sita's parents are "Hari Joshi" (Male) and "Lata Joshi" (Female) | The admin opens "View details" for Arun | It lists "Maternal Grandfather: Hari Joshi" and "Maternal Grandmother: Lata Joshi" |
| AC-ft-38 | 2.4 | SC-5 | happy | Arun's father is Ravi, and no child has been entered on Ravi's record by hand | The admin expands Ravi | Arun is shown as Ravi's child |
| AC-ft-39 | 2.5 | SC-5 | negative | Arun has mother Sita and no father | The admin expands Arun | No father node and no placeholder person appear on Arun's father's side |
| AC-ft-40 | 2.6 | SC-6 | happy | Arun has spouse Priya with status divorced and spouse Neha with status current | The admin opens "View details" for Arun | Both spouses are shown, Priya as divorced and Neha as current |
| AC-ft-41 | 2.6 | SC-6 | edge | Arun has no spouse | The admin adds Neha as Arun's spouse with status current and no marriage date, and saves | The spouse link saves with no marriage date |
| AC-ft-42 | 2.6.1 | SC-6 | edge | Arun has Neha as a current spouse | The admin adds Priya as a second spouse with status current and saves | The save succeeds and both Neha and Priya are Arun's current spouses |
| AC-ft-43 | 2.7.1 | SC-7 | negative | Arun has no father, and for this row no birth date (so only the ancestor rule applies) | The admin tries to set Arun as his own father | It's rejected with "This would make Arun Mehta their own ancestor." and Arun still has no father |
| AC-ft-44 | 2.7.1 | SC-7 | negative | Arun is the father of "Rohan Mehta" (Male, no birth date recorded), and Arun has no father | The admin tries to set Rohan as Arun's father | It's rejected with "This would make Arun Mehta their own ancestor." and Arun still has no father |
| AC-ft-45 | 2.7.3 | SC-7 | negative | Ravi is Arun's father | The admin tries to add Ravi as Arun's spouse | It's rejected with "Arun Mehta can't be the spouse of their own parent." and no spouse link is saved |
| AC-ft-46 | 2.7.3 | SC-7 | negative | Ravi is Meera's father | The admin tries to add Meera as Ravi's spouse | It's rejected with "Ravi Mehta can't be the spouse of their own child." and no spouse link is saved |
| AC-ft-47 | 2.7.3 | SC-7 | negative | Arun and Meera are siblings (both children of Ravi) | The admin tries to add Meera as Arun's spouse | It's rejected with "Arun Mehta can't be the spouse of their own sibling." and no spouse link is saved |
| AC-ft-48 | 2.7.3 | SC-7 | negative | Neha is Arun's spouse and, for this row, has no birth date recorded; Arun has no mother set | The admin tries to set Neha as Arun's mother | It's rejected with "Neha Mehta is already Arun Mehta's spouse and can't also be their mother." and Arun still has no mother |
| AC-ft-49 | 2.7.4 | SC-7 | negative | Arun has no father | The admin tries to set Sita (Female) as Arun's father | It's rejected with "A father must be Male." and Arun still has no father |
| AC-ft-50 | 2.7.4 | SC-7 | negative | Arun has no mother | The admin tries to set Ravi (Male) as Arun's mother | It's rejected with "A mother must be Female." and Arun still has no mother |
| AC-ft-51 | 2.8 | SC-8 | negative | Arun (born 10/01/1980) has no father; "Vikram Rao" is Male, born 05/05/1990 | The admin tries to set Vikram as Arun's father | It's rejected with "A parent must be born before their child." and Arun still has no father |
| AC-ft-52 | 2.8 | SC-8 | negative | Ravi (born 05/05/1950) is the father of Arun (born 10/01/1980) | The admin changes Ravi's birth date to 05/05/1990 and saves | It's rejected with "A parent must be born before their child." and Ravi's birth date stays 05/05/1950 |
| AC-ft-53 | 2.8 | SC-8 | edge | Arun (born 10/01/1980) has no father; "Vikram Rao" is Male, born 10/01/1980 | The admin tries to set Vikram as Arun's father | It's rejected with "A parent must be born before their child." and Arun still has no father |
| AC-ft-54 | 2.9.1 | SC-24 | negative | "Asha Rao" (Female, born 10/01/1980) is open for editing with status deceased | The admin enters death date 01/01/1979 and saves | It's rejected with "Death date can't be before the birth date." and no death date is saved |
| AC-ft-55 | 2.9.1 | SC-24 | edge | "Asha Rao" (Female, born 10/01/1980) is open for editing with status deceased | The admin enters death date 10/01/1980, the same day as her birth, and saves | The death date saves |
| AC-ft-56 | 2.9.2 | SC-24 | negative | Arun (born 10/01/1980) has no spouse | The admin adds Neha (born 1982) as his spouse with marriage date 05/05/1979 | It's rejected with "Marriage date must be within both spouses' lifetimes." and no spouse link is saved |
| AC-ft-57 | 2.9.2 | SC-24 | negative | Priya (born 1981) is deceased with death date 01/06/2015, and Arun has no spouse | The admin adds Priya as Arun's spouse with marriage date 01/01/2016 | It's rejected with "Marriage date must be within both spouses' lifetimes." and no spouse link is saved |
| AC-ft-58 | 2.9.3 | SC-24 | negative | Today is 13/12/2026, and the admin is adding "Asha Rao" (Female) | They enter birth date 14/12/2026 and save | It's rejected with "Birth date can't be in the future." and nothing is saved |
| AC-ft-59 | 2.9.3 | SC-24 | negative | Today is 13/12/2026, and Gopal (deceased, born 1925) is open for editing | The admin enters death date 14/12/2026 and saves | It's rejected with "Death date can't be in the future." and the death date is unchanged |
| AC-ft-60 | 2.9.3 | SC-24 | negative | Today is 13/12/2026, and Arun has no spouse | The admin adds Neha as his spouse with marriage date 14/12/2026 | It's rejected with "Marriage date can't be in the future." and no spouse link is saved |
| AC-ft-61 | 2.9.3 | SC-24 | edge | Today is 13/12/2026, and the admin is adding "Asha Rao" (Female) | They enter birth date 13/12/2026 and save | The record saves |
| AC-ft-62 | 2.9.4.1 | SC-24 | negative | "Asha Rao" has year-only birth date 1950 and status deceased | The admin enters death date 02/03/1950 and saves | It's rejected with "Birth and death can't be in the same year when only the year is known." and no death date is saved |
| AC-ft-63 | 2.9.4.2 | SC-24 | negative | "Asha Rao" (Female) has year-only birth date 1950; "Dev Rao" (Male) has birth date 20/08/1950 and no mother | The admin tries to set Asha as Dev's mother | It's rejected with "A parent must be born in an earlier year than their child when only the year is known." and Dev still has no mother |
| AC-ft-64 | 2.9.4.3 | SC-24 | edge | Priya (born 1981) is deceased with year-only death date 2015, and Arun has no spouse | The admin adds Priya as Arun's spouse with year-only marriage date 2015 and status widowed | The spouse link saves |
| AC-ft-137 | 2.6.2 | SC-6 | happy | Arun and Priya have no spouse link | The admin adds Priya as Arun's spouse with status current and marriage date 01/03/2005, from Arun's record, and saves | Priya's record shows Arun as her spouse, status current, marriage date 01/03/2005 |
| AC-ft-138 | 2.6.2 | SC-6 | happy | Arun and Neha are spouses with status current | The admin changes the status to divorced from Neha's record and saves | Arun's record shows Neha with status divorced |
| AC-ft-139 | 2.6.2 | SC-6 | edge | Arun and Neha are spouses, and both are alive | The admin sets the spouse status to widowed and saves | The status saves as widowed; neither spouse's alive/deceased status is changed or checked |
| AC-ft-140 | 2.9.4.3 | SC-24 | negative | Meera is born "1983" (year only), and "Vikram Rao" (Male) is born 1980 | The admin links them as spouses with marriage date "1983" and saves | Nothing is saved and "Marriage date must be within both spouses' lifetimes." is shown |
| AC-ft-141 | 2.10 | SC-35 | negative | Arun is born 10/01/1980 and "Rohan Mehta" (Female) is born 01/01/2010 | The admin sets Rohan as Arun's father and saves | Nothing is saved, and both "A parent must be born before their child." and "A father must be Male." are shown |
| AC-ft-186 | 2.7.5 | SC-7 | negative | Arun has no spouse | The admin tries to add Arun as his own spouse | It's rejected with "Arun Mehta can't be their own spouse." and no spouse link is saved |
| AC-ft-187 | 2.7.6, 2.6.3 | SC-7 | negative | Arun and Priya have a spouse link with status divorced | The admin tries to add Priya as Arun's spouse again | It's rejected with "Arun Mehta is already Priya Shah's spouse." and Arun still has one link to Priya, divorced |
| AC-ft-188 | 2.6.3 | SC-6 | happy | Arun and Priya have a spouse link with status divorced | The admin changes its status to current and saves | The save succeeds, and Arun and Priya have one spouse link, with status current |
| AC-ft-189 | 2.6.4, 6.6.2 | SC-6 | edge | "Vikram Rao" (Male) and "Dev Rao" (Male), both alive, have no spouse | The admin adds Dev as Vikram's spouse with status current, saves, and opens "View details" for Vikram | The link saves, and Vikram's record lists "Husband (current): Dev Rao" |
| AC-ft-203 | 2.9.4.4 | SC-24 | negative | Meera is born "1983" (year only), and "Vikram Rao" (Male, born 1980) is not her spouse | The admin adds Vikram as Meera's spouse with marriage date 05/05/1983 and saves | Nothing is saved, and "Marriage date must be within both spouses' lifetimes." is shown |
| AC-ft-204 | 2.9.4.4 | SC-24 | edge | Priya (born 1981) is deceased with year-only death date 2015, and Arun has no spouse | The admin adds Priya as Arun's spouse with marriage date 01/06/2015 and status widowed, and saves | The spouse link saves |
| AC-ft-205 | 2.9.5 | SC-24 | edge | The admin's device shows 13/12/2026 00:30 India time (still 12/12/2026 by UTC) | The admin adds "Asha Rao" (Female) with birth date 13/12/2026 and saves | The record saves; the birth date isn't treated as in the future |

### Solution 3 — Link an existing person (14 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-65 | 3.1 | SC-9 | happy | Arun has no father, and Ravi exists in the tree | The admin sets Arun's father by picking Ravi from the list of existing people | Ravi is saved as Arun's father |
| AC-ft-66 | 3.1 | SC-9 | happy | Arun has no father | The admin chooses to create a new person as the father, enters "Suresh Mehta" with gender Male, and saves | A new person, Suresh Mehta, is created and saved as Arun's father |
| AC-ft-67 | 3.1, 5.3 | SC-11 | negative | Kiran has been deleted, and Arun has no father | The admin opens the existing-person picker to set Arun's father | Kiran isn't offered |
| AC-ft-68 | 3.2 | SC-9 | end-to-end | Arun has mother Sita and no father; Ravi and his parents Gopal and Kamala exist but aren't linked to Arun | The admin sets Ravi as Arun's father and expands Ravi from Arun's view | Gopal and Kamala are shown as Ravi's parents, so both groups appear as one connected tree |
| AC-ft-69 | 3.2 | SC-9 | end-to-end | The tree has a known number of people, N, including Ravi, and Arun has no father | The admin picks the existing Ravi as Arun's father and saves | The tree still has N people, and search for "Ravi Mehta" returns exactly one person |
| AC-ft-70 | 3.3 | — | happy | Ravi is Arun's father; "Suresh Mehta" is Male, born 1948 | The admin replaces Arun's father with Suresh and saves | Arun's father is Suresh, and Ravi is no longer Arun's father |
| AC-ft-71 | 3.5 | SC-25 | happy | Ravi is Arun's father | The admin removes Arun's father link and saves | Arun's father is unknown, and Ravi is still in the tree (found by search) |
| AC-ft-72 | 3.5 | SC-25 | happy | Sita is Arun's mother | The admin removes Arun's mother link and saves | Arun's mother is unknown, and Sita is still in the tree (found by search) |
| AC-ft-73 | 3.5 | SC-25 | happy | Neha is Arun's spouse | The admin removes the spouse link and saves | Neha is no longer listed as Arun's spouse, and is still in the tree (found by search) |
| AC-ft-74 | 3.5, 2.5 | SC-25 | end-to-end | Arun and Kiran are siblings only through their father Ravi (Kiran has no mother) | The admin removes Arun's father link, saves, and expands Arun | Kiran is no longer shown as Arun's sibling |
| AC-ft-142 | 3.3 | SC-9 | happy | Arun's father is Ravi, and "Suresh Rao" (Male, born 1945) exists | The admin replaces Arun's father with Suresh and saves | No confirmation is asked, and Arun's father is Suresh |
| AC-ft-200 | 3.6 | SC-9 | happy | "Ravi Mehta" (Male, born 05/05/1950) exists | The admin adds a new person "Ravi Mehta" (Male, born 2015) and saves | The save succeeds with no warning, and a search for "Ravi Mehta" lists two people |
| AC-ft-201 | 3.7 | SC-9 | happy | Two people named "Ravi Mehta" exist: one alive, born 05/05/1950; one deceased, born 1902, died 1970 | The admin opens the existing-person picker to set a father and types "Ravi" | Both are listed, one showing "Age 76" and the other "1902 – 1970", each with its photo or avatar |
| AC-ft-202 | 3.7, 8.2 | SC-9 | edge | Kiran has been deleted, and Ravi exists | The admin types "  RAV " into the existing-person picker | Ravi Mehta is offered; Kiran is never offered |

### Solution 4 — Edit a person record (4 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-75 | 4.1 | — | end-to-end | Arun's node shows "Arun Mehta" | The admin changes his full name to "Arun K. Mehta" and saves | Arun's node shows "Arun K. Mehta" |
| AC-ft-143 | 4.2 | SC-10 | negative | Arun's record is open in Chrome on a desktop; afterwards, in Safari on a phone, the admin changes Arun's contact number to "9800000003" and saves | In Chrome, the admin changes Arun's home address and saves | "This person was changed somewhere else after you opened them." is shown with the newer version, the buttons "Overwrite with my changes" and "Discard my changes", and nothing is saved yet |
| AC-ft-144 | 4.2 | SC-10 | happy | The concurrent-edit message from AC-ft-143 is shown in Chrome | The admin chooses "Overwrite with my changes" | Arun's saved record is the Chrome version: the new home address and the contact number as it was before "9800000003" |
| AC-ft-145 | 4.2 | SC-10 | happy | The concurrent-edit message from AC-ft-143 is shown in Chrome | The admin chooses "Discard my changes" | Arun's saved record is the Safari version, with contact number "9800000003", and the Chrome address change isn't saved |

### Solution 5 — Delete a person record (11 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-76 | 5.2.1 | SC-11 | happy | Kiran exists in the tree | The admin chooses delete on Kiran | A confirmation shows exactly "Delete Kiran Mehta? This can't be undone. Kiran Mehta and all of their family links will be removed from the tree." with buttons "Delete" and "Cancel" |
| AC-ft-77 | 5.2.1 | SC-11 | negative | The delete confirmation for Kiran is showing | The admin chooses "Cancel" | Nothing is deleted, and Kiran and his links are still in the tree |
| AC-ft-78 | 5.2.1 | SC-11 | negative | The delete confirmation for Kiran is showing | The admin closes it without choosing a button | Nothing is deleted, and Kiran and his links are still in the tree |
| AC-ft-79 | 5.3 | SC-11 | negative | The admin has confirmed deleting Kiran | They view the tree and expand Ravi | Kiran doesn't appear anywhere in the tree |
| AC-ft-80 | 5.3, 8.1 | SC-11 | negative | The admin has confirmed deleting Kiran | They search for "Kiran Mehta" | No result is returned |
| AC-ft-81 | 5.3, 7.1 | SC-11 | negative | Kiran has been deleted, and the admin has no own record yet | The admin is asked to pick their own record | Kiran isn't offered |
| AC-ft-82 | 5.2 | SC-11 | negative | The admin has confirmed deleting Kiran | They look for a way to restore or undo the delete, on every screen | No screen offers a restore or undo for Kiran |
| AC-ft-83 | 5.2.2 | — | happy | The admin has confirmed deleting Kiran | A tester with database access looks up Kiran's record and his links | Kiran's record and links are still present in the database |
| AC-ft-84 | 5.4 | SC-11 | end-to-end | Kiran is the father of "Rohan Mehta" (Male, born 2012) | The admin deletes Kiran, confirms, and opens "View details" for Rohan | Rohan's father is unknown |
| AC-ft-85 | 5.4, 2.5 | SC-11 | end-to-end | Rohan and "Tara Mehta" are siblings only through their father Kiran | The admin deletes Kiran, confirms, and expands Rohan | Tara is no longer shown as Rohan's sibling |
| AC-ft-146 | 5.5 | SC-13 | edge | Arun is the admin's own record, and Ravi exists | The admin deletes Arun and confirms | The admin is immediately asked to pick or create their own record |

### Solution 6 — View the tree (33 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-86 | 6.1 | SC-13 | happy | Arun is the admin's own record, with parents, a spouse, siblings and a child | The admin signs in | The tree opens centered on Arun, showing his parents, spouse, siblings and child |
| AC-ft-87 | 6.2.1 | SC-2 | happy | Today is 13/12/2026; "Asha Rao" is alive, born 15/06/1950 | The admin views her node | It shows "Age 76" |
| AC-ft-88 | 6.2.1 | SC-2 | edge | Today is 13/12/2026; "Asha Rao" is alive, born 14/12/1950 (her birthday is tomorrow) | The admin views her node | It shows "Age 75" |
| AC-ft-89 | 6.2.1 | SC-2 | edge | Today is 13/12/2026; Meera is alive with year-only birth date 1983 | The admin views her node | It shows "Age 43", with no "c." or other marker |
| AC-ft-90 | 6.2.2 | SC-2 | happy | "Asha Rao" is deceased, born 15/06/1932, died 02/03/1998 | The admin views her node | It shows "1932 – 1998" |
| AC-ft-91 | 6.2.4 | SC-2 | edge | "Asha Rao" is deceased with no birth date and death date 1998 | The admin views her node | It shows "? – 1998" |
| AC-ft-92 | 6.2.4 | SC-2 | edge | "Asha Rao" is deceased with birth date 1932 and no death date | The admin views her node | It shows "1932 – ?" |
| AC-ft-93 | 6.2.5 | SC-2 | edge | "Asha Rao" is deceased with no birth date and no death date | The admin views her node | It shows "Deceased" |
| AC-ft-94 | 6.2.3 | SC-2 | edge | "Asha Rao" is alive with no birth date | The admin views her node | It shows "Age unknown" |
| AC-ft-95 | 6.3.1 | SC-14 | happy | The tree is centered on Arun; Ravi has parents (Gopal, Kamala), a spouse (Sita) and children (Arun, Meera, Kiran) | The admin presses the expand button on Ravi's node | Ravi's parents, spouse and children are shown |
| AC-ft-96 | 6.3.2, 6.3.4 | SC-14 | happy | Ravi's node has been expanded | The admin presses its collapse button | Ravi's parents Gopal and Kamala are hidden again; Arun, Meera, Kiran and Sita stay, because Arun's expanded center node still shows them. _Changed v0.17 (6.3.4); re-signed by the owner, 2026-12-13._ |
| AC-ft-97 | 6.3.2, 6.3.4 | SC-14 | edge | Ravi's node has been expanded, and then Gopal's node (shown by that expansion) has been expanded | The admin presses the collapse button on Ravi's node | Gopal, Kamala and everything Gopal's expansion showed are hidden; the people Arun's expanded center node shows stay. _Changed v0.17 (6.3.4); re-signed by the owner, 2026-12-13._ |
| AC-ft-98 | 6.4 | SC-33 | happy | Arun's node is visible in the tree | The admin presses the "View details" button on Arun's node | Arun's full record opens |
| AC-ft-99 | 6.5 | SC-33 | happy | Arun is alive and every field is filled: name, gender, birth date, contact number, alternate contact number, home address, map location link, photos, story | The admin opens "View details" for Arun | Every one of those fields is shown |
| AC-ft-100 | 6.5 | SC-33 | happy | Gopal is deceased and every field is filled, including contact number, alternate contact number, home address and death date | The admin opens "View details" for Gopal | Every field is shown, including both contact numbers and the home address |
| AC-ft-101 | 6.6.1 | SC-33 | happy | Arun's father is Ravi and his mother is Sita | The admin opens "View details" for Arun | It lists "Father: Ravi Mehta" and "Mother: Sita Mehta" |
| AC-ft-102 | 6.6.1, 6.6.3, 2.2 | SC-33 | happy | Arun and Kiran (Male) share father Ravi; Kiran's mother is unknown, so he is a half-sibling | The admin opens "View details" for Arun | It lists "Brother: Kiran Mehta" |
| AC-ft-103 | 6.6.1, 6.6.3 | SC-33 | happy | Arun and Meera (Female) share parents Ravi and Sita | The admin opens "View details" for Arun | It lists "Sister: Meera Mehta" |
| AC-ft-104 | 6.6.4 | SC-33 | negative | Arun has no father set | The admin opens "View details" for Arun | No "Father" entry is listed |
| AC-ft-105 | 6.6.4, 5.4 | SC-33 | negative | Kiran was Arun's brother and has been deleted | The admin opens "View details" for Arun | Kiran isn't listed |
| AC-ft-147 | 6.4 | SC-33 | negative | The tree is showing Ravi's node | The admin clicks Ravi's photo and name, outside the expand/collapse and "View details" buttons | Nothing happens: no record opens and nothing expands |
| AC-ft-148 | 6.6.2 | SC-33 | happy | Ravi's children are Arun (Male) and Meera (Female) | The admin opens "View details" for Ravi | It lists "Son: Arun Mehta" and "Daughter: Meera Mehta" |
| AC-ft-149 | 6.6.2 | SC-33 | happy | Arun has spouse Neha (current) and spouse Priya (divorced) | The admin opens "View details" for Arun, then for Neha | Arun's record lists "Wife (current): Neha Mehta" and "Wife (divorced): Priya Shah"; Neha's lists "Husband (current): Arun Mehta" |
| AC-ft-175 | 6.7.2 | SC-41 | edge | Arun is the admin's own record, and the view is centered on Kiran (selected from search) | The admin deletes Kiran and confirms | The view centers on Arun |
| AC-ft-176 | 6.7.3 | SC-41 | happy | The tree is centered on Arun | The admin searches "Ravi Mehta" and selects the result | The view centers on Ravi and shows his parents Gopal and Kamala, his spouse Sita, and his children Arun, Meera and Kiran |
| AC-ft-197 | 6.3.3 | SC-14 | edge | The tree is centered on Arun, with his father Ravi shown | The admin expands Ravi | Arun's node appears once in the tree, joined to Ravi by a parent line; no second "Arun Mehta" node is drawn |
| AC-ft-198 | 6.3.3 | SC-14 | edge | "Vikram Rao" (Male, born 1980) is Meera's spouse and also her cousin: his mother "Uma Joshi" is Sita's sister (both children of Hari and Lata Joshi). The tree is centered on Meera, with Vikram shown as her spouse | The admin expands Vikram, then expands Uma | Vikram's node appears once, with a spouse line to Meera and a child line to Uma; Sita, shown again as Uma's sister, also appears once |
| AC-ft-199 | 6.3.5 | SC-14 | happy | Arun is the admin's own record | The admin signs in | The tree opens centered on Arun, and Arun's expand/collapse button shows "−" |
| AC-ft-206 | 6.3.1 | SC-14 | happy | The tree is centered on Arun; Kiran is shown as Arun's brother | The admin expands Kiran | Kiran's father Ravi and his siblings Arun and Meera are shown, each drawn once |
| AC-ft-207 | 6.2.2 | SC-2 | edge | "Asha Rao" is deceased with year-only birth 1932 and year-only death 1998 | The admin views her node | It shows "1932 – 1998", with no "c." or other marker |
| AC-ft-209 | 6.6.5 | SC-33 | happy | Arun's father is Ravi, his mother Sita, his current spouse Neha; his siblings are Meera (born 1983) and Kiran (born 1985); Ravi's parents are Gopal and Kamala; Arun has no children | The admin opens "View details" for Arun | Relatives are listed in exactly this order: Father: Ravi Mehta; Mother: Sita Mehta; Wife (current): Neha Mehta; Sister: Meera Mehta; Brother: Kiran Mehta; Paternal Grandfather: Gopal Mehta; Paternal Grandmother: Kamala Mehta |
| AC-ft-210 | 6.6.5 | SC-14 | happy | Ravi's children are Arun (born 10/01/1980), Meera (born 1983) and Kiran (born 1985) | The admin expands Ravi in the tree | His children are drawn left to right as Arun, Meera, Kiran |
| AC-ft-211 | 6.6.5 | SC-33 | edge | Arun has spouse Priya (divorced, married 01/03/2005), spouse Neha (current, married 2010) and spouse "Lata Rao" (Female, current, no marriage date) | The admin opens "View details" for Arun | The spouses are listed as Priya Shah, then Neha Mehta, then Lata Rao |

### Solution 7 — First login and own record (5 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-106 | 7.1 | SC-13 | happy | The admin signs in for the first time and has no own record; Arun exists in the tree | They are asked to pick their own record, pick Arun, then sign out and back in | The tree opens centered on Arun |
| AC-ft-107 | 7.1 | SC-13 | happy | The admin signs in for the first time and has no own record | When asked to pick their own record, they choose to create one, enter "Asha Rao" with gender Female, and save | Asha Rao is created and the tree opens centered on her |
| AC-ft-150 | 7.1 | SC-13 | negative | The admin signs in for the first time with no own record, and Arun exists | They try to close or skip the own-record prompt | The prompt stays, and the tree isn't shown |
| AC-ft-151 | 7.2 | SC-13 | edge | The tree has no people | The admin signs in for the first time | Only the "create" option is offered, with "Your family tree is empty. Add yourself as the first person." |
| AC-ft-152 | 7.1, 7.2 | SC-13 | happy | The tree has no people and the empty-tree prompt is shown | The admin creates "Asha Rao" (Female) and saves | The tree opens, centered on Asha Rao |

### Solution 8 — Search (5 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-108 | 8.1 | SC-15 | happy | The tree is centered on Arun, and Meera exists | The admin searches for "Meera Mehta" and selects the result | The view centers on Meera |
| AC-ft-156 | 8.2 | SC-36 | happy | Ravi, Sita, Arun, Meera and Kiran Mehta exist | The admin searches "MEHT" | All five are listed |
| AC-ft-157 | 8.2 | SC-36 | negative | No one named "Zubin" exists | The admin searches "Zubin" | "No people found." is shown |
| AC-ft-158 | 8.2 | SC-36 | happy | Ravi, Sita, Arun, Meera and Kiran Mehta exist | The admin searches "Mehta" | Results are listed in this order: Arun Mehta, Kiran Mehta, Meera Mehta, Ravi Mehta, Sita Mehta |
| AC-ft-159 | 8.2 | SC-36 | edge | Arun Mehta exists | The admin searches "  arun  " | Arun Mehta is listed |

### Solution 9 — Access and sign-in (20 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-109 | 9.1 | SC-16 | security | Nobody is signed in | A visitor opens the site's tree page address directly | The sign-in screen is shown, and no person's name, photo or details appear |
| AC-ft-111 | 9.1 | SC-16 | security | Nobody is signed in | A tester replays, without a signed-in session, the request the tree page makes to load people | No person data is returned |
| AC-ft-112 | 9.2.1 | SC-27 | happy | The admin's username and password are set in the database | The admin enters them on the sign-in screen | They are signed in and the tree opens |
| AC-ft-113 | 9.2.1 | SC-27 | negative | The admin's username and password are set in the database | Someone enters a wrong username with the correct password | They aren't signed in, and "Username or password is incorrect." is shown |
| AC-ft-114 | 9.2.1 | SC-27 | negative | The admin's username and password are set in the database | Someone enters the correct username with a wrong password | They aren't signed in, and "Username or password is incorrect." is shown |
| AC-ft-115 | 9.2.2, 9.2.7 | SC-27 | end-to-end | The admin can sign in with password "old-pass-1" | The owner makes a hash of "new-pass-2" with the hash command, puts it in the database in place of the old hash, and the admin then signs in with "new-pass-2" | The sign-in succeeds. _Changed 2026-12-13 for hashing (9.2.4); re-signed by the owner._ |
| AC-ft-116 | 9.2.3 | SC-27 | negative | The admin is on the sign-in screen, and separately is signed in | They look for a way to recover a forgotten password, change the password, or create an account | No screen or action for any of these exists |
| AC-ft-164 | 9.2.5 | SC-38 | happy | The admin is signed in and viewing the tree | They choose "Sign out", then open the tree page address again | The sign-in screen is shown, and no person's details appear |
| AC-ft-165 | 9.2.5 | SC-38 | happy | The admin signed in on this browser 29 days ago and hasn't signed out | They open the site | The tree opens without asking them to sign in |
| AC-ft-166 | 9.2.5 | SC-38 | edge | The admin signed in on this browser 31 days ago and hasn't signed out | They open the site | The sign-in screen is shown |
| AC-ft-167 | 9.2.6 | SC-38 | negative | Someone has entered a wrong password 5 times in the last 10 minutes | They enter the correct username and password | They aren't signed in, and "Too many attempts. Try again in 15 minutes." is shown |
| AC-ft-168 | 9.2.6 | SC-38 | happy | Sign-in was locked by 5 wrong attempts, and 16 minutes have passed since the lock started | The admin enters the correct username and password | They are signed in |
| AC-ft-172 | 9.2.4 | SC-27 | security | The owner has set the admin password "family-tree-77" using the hash command | A tester reads the admin row in the database | The stored value doesn't contain "family-tree-77" anywhere |
| AC-ft-173 | 9.2.4 | SC-27 | security | A tester has copied the stored hash from the database | They enter the correct username and the copied hash as the password | They aren't signed in, and "Username or password is incorrect." is shown |
| AC-ft-174 | 9.2.7 | SC-27 | edge | The hash command is available | The owner hashes "family-tree-77" twice, and puts each hash in the database in turn | The two hashes are different, and "family-tree-77" signs in with each of them |
| AC-ft-190 | 9.2.6.1 | SC-38 | edge | Someone has entered a wrong password 4 times in the last 5 minutes | They sign in correctly, sign out, and then enter a wrong password 4 more times | None of those 4 attempts shows "Too many attempts. Try again in 15 minutes."; each shows "Username or password is incorrect." |
| AC-ft-191 | 9.2.6.2 | SC-38 | edge | Sign-in was locked by 5 wrong attempts, and 10 minutes into the lock a wrong password was entered again | 16 minutes after the lock started, the admin enters the correct username and password | They are signed in |
| AC-ft-192 | 9.2.8 | SC-38 | security | The admin is signed in on a phone and on a desktop | The owner replaces the password hash in the database, then the admin opens the tree on each device | Both devices show the sign-in screen |
| AC-ft-193 | 9.2.1 | SC-27 | edge | The admin's username is set as "admin" | The admin signs in with username "  ADMIN " and the correct password | They are signed in |
| AC-ft-194 | 9.2.1 | SC-27 | negative | The admin's password is set as "family-tree-77" | The admin signs in with the correct username and "FAMILY-TREE-77" | They aren't signed in, and "Username or password is incorrect." is shown |

### §7 — Additional requirements: privacy, devices, backups (12 ACs)

| AC ID | Vision Doc req | SC | Class | Given | When | Then |
|---|---|---|---|---|---|---|
| AC-ft-110 | §7.1 | SC-16 | security | The admin, while signed in, has copied the web address of one of Arun's photos | A visitor opens that address in a browser where nobody is signed in | The photo isn't shown |
| AC-ft-117 | §7.3.1 | SC-31 | end-to-end | The admin is using current Safari on a phone | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed on the phone |
| AC-ft-118 | §7.3.1 | SC-31 | end-to-end | The admin is using current Chrome on a phone | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed on the phone |
| AC-ft-153 | §7.3.2 | SC-37 | end-to-end | The admin is using current Chrome on a desktop | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed |
| AC-ft-154 | §7.3.2 | SC-37 | end-to-end | The admin is using current Edge on a desktop | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed |
| AC-ft-155 | §7.3.2 | SC-37 | end-to-end | The admin is using current Safari on a desktop | They sign in; add "Asha Rao" (Female); set Ravi as her father using the picker; expand Ravi; open "View details" for Asha; then delete Asha and confirm | Every step can be completed |
| AC-ft-169 | §7.6.1 | SC-39 | happy | The site has been running for 8 days | The owner looks in the backup storage area | A database copy made within the last 7 days is there |
| AC-ft-170 | §7.6.1 | SC-39 | edge | The site has been running for 6 weeks | The owner looks in the backup storage area | Exactly 4 weekly database copies are there, the newest made within the last 7 days |
| AC-ft-171 | §7.6.4 | SC-39 | end-to-end | The tree holds Ravi, Sita, Arun, Meera and Kiran, with their links, stories and photos, and a weekly backup has just been made | A tester loads that backup into an empty database and an empty photo storage area, and signs in | The same people, links, stories and photos are shown. _Changed v0.17 (photos backed up weekly, §7.6.1); re-signed by the owner, 2026-12-13._ |
| AC-ft-185 | §7.6.1 | SC-39 | happy | A photo was added to Arun's record 8 days ago | The owner looks in the backup storage area | A copy of that photo is there |
| AC-ft-195 | §7.1.1 | SC-16 | security | The admin is signed in, and Kiran exists | A page on another website, opened in the same browser, sends a request to delete Kiran | The request is refused, and Kiran is still in the tree |
| AC-ft-196 | §7.1.1 | SC-16 | security | The admin is signed in | A tester runs `document.cookie` in the browser console on the site | The session cookie isn't listed |

## Traceability notes

**Every AC traces to a requirement.** All 211 rows cite a Solution clause or a §7 item that exists and isn't removed. No story AC was added beyond §14.

**Clauses with no AC citing them directly.** None of these needs a new AC to be invented here.

| Clause | Status |
|---|---|
| 1.2 Optional fields | Covered indirectly: AC-ft-1 saves with only name and gender; AC-ft-99/100 show every optional field |
| 1.10 Message authorship | A note, not behavior; listed in §14 as not drafted |
| 3.4 Linking follows 2.7–2.9 | Covered by the link-time rule rows AC-ft-43–53, 63, 141, 186, 187, 203, which cite 2.7–2.10 |
| 5.1 Only the admin deletes | There is only one user (9.2), so there's nothing else to test |
| 6.3.4 Collapse keeps shared people | **Fixed in Vision Doc v0.18:** AC-ft-96/97 now cite 6.3.2, 6.3.4 |
| §7.2, §7.5, §7.6.2, §7.6.3 | Listed in §14 as not drafted (not tested behavior) |
| §7.4, §7.4.1, §7.4.2 Scale and speed | A design target, not tested (owner). **Fixed in Vision Doc v0.18:** the §14 not-drafted list now names §7.4 and §7.4.1 |

The two flagged gaps are citation and list fixes in the Vision Doc, not missing requirements. They belong to the Vision Doc's owner (QA hat), and this file doesn't change them.

**Not in this story, by design:** units of work, endpoints, components, file-level changes and build order. Those come from `units-of-work-generator` after the Gate. Its inputs are this story, Vision Doc §9–§11 and `parked-implementation-detail.md`.
