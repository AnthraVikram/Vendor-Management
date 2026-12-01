# Requirement and historical-functionality traceability

> **Superseded where misleading (2026-11-30).** Historical reference only. Its requirement numbers and counts for VM-001 to VM-003, and its totals, come from the 2026-11-24 drafts and no longer match the approved specifications (349 requirements today). The approved PRD v1.1, Constitution v2.1.0, the ten specifications and [decisions.md](decisions.md) govern.

**Generated** from the requirement tags in the specifications, `docs/prd.md` and the historical specifications. Edit those, not this file.

## Summary

- Historical requirements: **264**, each with exactly one owner.
- New requirements: **240** (Preserved 152, Improved 6, Superseded 5, New 31, Deferred 31, Owner approval 15).
- PRD requirements covered: **17 of 17**.

| Historical disposition | Count |
|---|---|
| Preserved | 244 |
| Improved | 11 |
| Superseded | 8 |
| Owner approval | 1 |

No historical requirement is marked dropped. Capabilities of the previous PRD that were never built are in [decisions.md](decisions.md) as DEC-17.

"Tests citing it" lists test files that name the feature and the requirement together. Most tests cite only the number, so a blank cell does not mean the behaviour is untested. Existing tests are listed by module at the end. Each module's first tasks record the exact scenario-to-test mapping.

## PRD to new requirements

| PRD | Title | Owned by | Requirements |
|---|---|---|---|
| FR-01 | Vendor management | 001, 003 | 001-FR-013, 001-FR-015, 001-FR-016, 001-FR-022, 001-FR-028, 001-FR-029, 001-FR-031, 003-FR-011 |
| FR-02 | Vendor information | 001 | 001-FR-014, 001-FR-017, 001-FR-018, 001-FR-019, 001-FR-020, 001-FR-021, 001-FR-023 |
| FR-03 | Project management | 001 | 001-FR-024, 001-FR-025, 001-FR-026, 001-FR-027, 001-FR-028, 001-FR-029, 001-FR-031 |
| FR-04 | Vendor-project relationships | 004 | 004-FR-001, 004-FR-002, 004-FR-003, 004-FR-004, 004-FR-005, 004-FR-006, 004-FR-007 |
| FR-05 | Project sections and assignments | 004, 006 | 004-FR-008, 004-FR-009, 004-FR-010, 004-FR-011, 004-FR-012, 004-FR-013, 004-FR-014, 004-FR-015, 006-FR-046 |
| FR-06 | Timeline management | 002 | 002-FR-001, 002-FR-002, 002-FR-003, 002-FR-004, 002-FR-005, 002-FR-006, 002-FR-007, 002-FR-014 |
| FR-07 | Delay and coordination tracking | 002 | 002-FR-008, 002-FR-009, 002-FR-010, 002-FR-011, 002-FR-012, 002-FR-013 |
| FR-08 | Work scheduling and task pricing | 002 | 002-FR-015, 002-FR-016, 002-FR-017, 002-FR-018, 002-FR-019, 002-FR-020 |
| FR-09 | Vendor import | 003 | 003-FR-001, 003-FR-002, 003-FR-003, 003-FR-004, 003-FR-005, 003-FR-006, 003-FR-007, 003-FR-008, 003-FR-009, 003-FR-010, 003-FR-011 |
| FR-10 | Document management | 003, 006 | 003-FR-012, 003-FR-013, 003-FR-014, 003-FR-015, 006-FR-038, 006-FR-040 |
| FR-11 | Client advances | 003, 004, 006 | 003-FR-016, 003-FR-017, 003-FR-018, 003-FR-019, 004-FR-025, 006-FR-001, 006-FR-009, 006-FR-010, 006-FR-011, 006-FR-012, 006-FR-048 |
| FR-12 | Client financial management | 006 | 006-FR-001, 006-FR-004, 006-FR-005, 006-FR-006, 006-FR-007, 006-FR-011, 006-FR-013, 006-FR-014, 006-FR-015, 006-FR-016, 006-FR-017, 006-FR-018, 006-FR-019, 006-FR-020, 006-FR-021, 006-FR-022, 006-FR-023, 006-FR-024, 006-FR-025, 006-FR-026, 006-FR-027, 006-FR-028, 006-FR-029, 006-FR-030, 006-FR-031, 006-FR-033, 006-FR-034, 006-FR-035, 006-FR-036, 006-FR-038, 006-FR-039, 006-FR-040, 006-FR-041, 006-FR-042, 006-FR-043, 006-FR-044, 006-FR-045, 006-FR-046 |
| FR-13 | Access control | 001, 004, 006 | 001-FR-001, 001-FR-002, 001-FR-003, 001-FR-004, 001-FR-005, 001-FR-007, 001-FR-008, 001-FR-009, 001-FR-010, 001-FR-011, 001-FR-012, 004-FR-015, 006-FR-001, 006-FR-002 |
| FR-14 | Audit history | 001, 002, 003, 004, 006 | 001-FR-033, 001-FR-034, 002-FR-014, 003-FR-009, 004-FR-005, 004-FR-014, 006-FR-037 |
| FR-15 | Dashboard and search | 001, 004 | 001-FR-032, 004-FR-016, 004-FR-017, 004-FR-018, 004-FR-019, 004-FR-020, 004-FR-021, 004-FR-022, 004-FR-023, 004-FR-024, 004-FR-025, 004-FR-026, 004-FR-027, 004-FR-029 |
| FR-16 | Usability and visual consistency | 005 | 005-FR-001, 005-FR-002, 005-FR-003, 005-FR-007, 005-FR-008, 005-FR-022 |
| FR-17 | Pilot safety | PILOT | PILOT-FR-001, PILOT-FR-002, PILOT-FR-003, PILOT-FR-004, PILOT-FR-005 |

## Historical to new requirements

### Historical 001

| Historical | What it required | New owner | Disposition | Phase | Tests citing it |
|---|---|---|---|---|---|
| 001/FR-001 | A person MUST be able to sign in with an email address and a password, and MUST be able to sign out. | VM-001-FR-001 | Preserved | Pilot |  |
| 001/FR-002 | The system MUST refuse sign-in for an unknown email, a wrong password, or a revoked account, and MUST use… | VM-001-FR-001 | Preserved | Pilot |  |
| 001/FR-003 | An administrator MUST be able to create a staff account with a name, a unique email, one role, and a… | VM-001-FR-007 | Preserved | Pilot |  |
| 001/FR-004 | Each staff account MUST have exactly one role: Administrator, Office Team, or Accountant. | VM-001-FR-007 | Preserved | Pilot |  |
| 001/FR-005 | An administrator MUST be able to revoke an account, restore a revoked account, change another person's… | VM-001-FR-008 | Preserved | Pilot |  |
| 001/FR-006 | A revoked person MUST be refused on the next attempt to view or change any record, and earlier records… | VM-001-FR-010 | Preserved | Pilot |  |
| 001/FR-007 | The system MUST refuse any change that would leave the firm with no active administrator. | VM-001-FR-011 | Preserved | Pilot |  |
| 001/FR-008 | A person who is not an administrator MUST be refused when they create, revoke, restore, or change a staff… | VM-001-FR-012 | Preserved | Pilot |  |
| 001/FR-009 | A signed-in person MUST be able to change their own password. A person, including an administrator, MUST… | VM-001-FR-004 | Improved | Pilot |  |
| 001/FR-010 | Every active administrator, office team member, and accountant MUST be able to view, create, edit,… | VM-001-FR-012 | Preserved | Pilot |  |
| 001/FR-011 | A person allowed to edit vendors MUST be able to create, view, edit, search, filter, archive, and restore… | VM-001-FR-013 | Preserved | Pilot |  |
| 001/FR-012 | A vendor MUST be stored once and MUST be able to hold contact details, one or more categories, locations… | VM-001-FR-014 | Preserved | Pilot |  |
| 001/FR-013 | Saving a vendor MUST require a name, one phone number, and at least one category. The system MUST explain… | VM-001-FR-014 | Preserved | Pilot |  |
| 001/FR-014 | Vendor search MUST match name, phone number, contact person, services, and materials. Filters MUST include… | VM-001-FR-015 | Preserved | Pilot | vendors.test.ts |
| 001/FR-015 | An archived vendor MUST remain openable, MUST keep its notes, rating history, and project links, and MUST… | VM-001-FR-013 | Preserved | Pilot | assignments.test.ts |
| 001/FR-016 | Categories MUST come from one shared list. A category name MUST be matched without regard to letter case.… | VM-001-FR-017 | Preserved | Pilot |  |
| 001/FR-017 | A vendor rating MUST be a whole number from 1 to 5, or empty when the vendor has not been rated. Each… | VM-001-FR-018 | Preserved | Pilot |  |
| 001/FR-018 | Notes MUST be one of past work, reliability, coordination, or general. Each note MUST keep its text, date,… | VM-001-FR-018 | Preserved | Pilot |  |
| 001/FR-019 | Vendor manpower MUST record an approximate team size, an availability status, and an optional short note.… | VM-001-FR-019 | Preserved | Pilot |  |
| 001/FR-020 | An indicative rate MUST be a label, an amount in Indian rupees with at most two decimal places, zero or… | VM-001-FR-020 | Preserved | Pilot |  |
| 001/FR-021 | A GST-registered vendor MUST have a GSTIN. A vendor who is not GST registered MUST be saved without a… | VM-001-FR-021 | Preserved | Pilot |  |
| 001/FR-022 | When a phone number already belongs to another vendor, the system MUST warn the person and MUST save the… | VM-001-FR-022 | Preserved | Pilot |  |
| 001/FR-023 | A person allowed to edit projects MUST be able to create, view, edit, archive, and restore projects. A… | VM-001-FR-024 | Preserved | Pilot |  |
| 001/FR-024 | An archived project MUST leave the default project list, MUST remain openable with its vendor links, and… | VM-001-FR-024 | Preserved | Pilot |  |
| 001/FR-025 | A person allowed to edit links MUST be able to associate an existing vendor with an existing project… | VM-004-FR-001 | Preserved | Pilot |  |
| 001/FR-026 | The system MUST refuse a second link for the same vendor and project, and MUST refuse a new link when the… | VM-004-FR-001 | Preserved | Pilot |  |
| 001/FR-027 | Each vendor-project link MUST store only the vendor's role on the project, the scope of work, and a note.… | VM-004-FR-002 | Preserved | Pilot |  |
| 001/FR-028 | Removing a link MUST leave the vendor record in place and MUST remove that association from the project.… | VM-004-FR-003 | Preserved | Pilot |  |
| 001/FR-029 | A staff member MUST be able to schedule work for a vendor on a project by entering a task, a date, a start… | VM-002-FR-015 | Preserved | Pilot |  |
| 001/FR-030 | The system MUST flag a schedule when the same vendor has another schedule on the same date whose start and… | VM-002-FR-016 | Preserved | Pilot |  |
| 001/FR-031 | A schedule MUST be refused when the task or date is missing, the end time is not later than the start… | VM-002-FR-017 | Preserved | Pilot |  |
| 001/FR-032 | Pricing MUST belong to each scheduled task. Two tasks for the same vendor on the same project MUST be able… | VM-002-FR-018 | Preserved | Pilot |  |
| 001/FR-033 | A scheduled task MAY have no price. When it is priced, it MUST use either one fixed agreed price or one… | VM-002-FR-019 | Preserved | Pilot |  |
| 001/FR-034 | Changing a fixed agreed price MUST keep the previous amount, the date, and the staff member who changed it… | VM-002-FR-019 | Preserved | Pilot |  |
| 001/FR-035 | This feature MUST NOT include quotation comparison, purchase orders, invoices, vendor payments, or client… | 001 scope | Superseded | Pilot |  |

### Historical 002

| Historical | What it required | New owner | Disposition | Phase | Tests citing it |
|---|---|---|---|---|---|
| 002/FR-001 | A signed-in, active staff member MUST be able to create, view, edit, archive, and restore timeline items… | VM-002-FR-001 | Preserved | Pilot |  |
| 002/FR-002 | A timeline item MUST belong to one project and MUST have a type (Milestone or Activity), a name, and a… | VM-002-FR-001 | Preserved | Pilot |  |
| 002/FR-003 | When a planned date is given, it MUST NOT be later than the deadline. An item MUST have no other dates;… | VM-002-FR-002 | Preserved | Pilot |  |
| 002/FR-004 | The responsible party MUST be one of: a vendor, the firm's own team (one option, shown as "Firm team", not… | VM-002-FR-003 | Preserved | Pilot |  |
| 002/FR-005 | An item whose responsible vendor is later archived MUST keep that vendor and MUST show that the vendor is… | VM-002-FR-003 | Preserved | Pilot |  |
| 002/FR-006 | Changing a deadline or a planned date MUST keep the earlier value readable with the date and the staff… | VM-002-FR-004 | Preserved | Pilot |  |
| 002/FR-007 | A project's timeline MUST list its non-archived items by deadline, earliest first, then by name. Archived… | VM-002-FR-005 | Preserved | Pilot |  |
| 002/FR-008 | A new item MUST start with status Not started. | VM-002-FR-007 | Preserved | Pilot |  |
| 002/FR-009 | A staff member MUST be able to record a progress update on an item. An update MUST have a status of Not… | VM-002-FR-007 | Preserved | Pilot |  |
| 002/FR-010 | Progress updates MUST NOT be edited or deleted. A correction is a new update. | VM-002-FR-007 | Preserved | Pilot |  |
| 002/FR-011 | An item is Done from the date of the update that set Done, until a later update sets another status. | VM-002-FR-007 | Preserved | Pilot |  |
| 002/FR-012 | An item MUST be flagged Overdue when it is not Done, not archived, and its deadline is before today. The… | VM-002-FR-008 | Preserved | Pilot |  |
| 002/FR-013 | An item MUST be flagged Due soon when it is not Done, not archived, and its deadline is today or within… | VM-002-FR-009 | Preserved | Pilot |  |
| 002/FR-014 | An item MUST be flagged Missing update when its status is In progress, it is not archived, and its last… | VM-002-FR-010 | Preserved | Pilot |  |
| 002/FR-015 | Flags MUST be worked out from the recorded dates and updates whenever the timeline or dashboard is shown.… | VM-002-FR-011 | Preserved | Pilot |  |
| 002/FR-016 | A staff member MUST be able to record a delay on a project, with a reason as text. A delay MUST NOT have a… | VM-002-FR-012 | Preserved | Pilot |  |
| 002/FR-017 | A staff member MUST be able to record a coordination issue on a project, with a description. The issue MAY… | VM-002-FR-013 | Preserved | Pilot |  |
| 002/FR-018 | Delays and coordination issues MUST keep their text, date, and author. They MUST NOT be edited or deleted.… | VM-002-FR-012 | Preserved | Pilot |  |
| 002/FR-019 | A coordination issue MUST NOT add a note to the vendor record. Feature 001 vendor coordination notes stay… | VM-002-FR-013 | Preserved | Pilot |  |
| 002/FR-020 | A signed-in staff member MUST be able to open one firm-wide dashboard with four lists: Overdue, Due soon,… | VM-004-FR-021 | Preserved | Pilot | dashboard-tiles.test.tsx |
| 002/FR-021 | Each list MUST cover only active projects and non-archived items. An item MUST appear in every list that… | VM-004-FR-019 | Preserved | Pilot |  |
| 002/FR-022 | Overdue MUST be sorted most days overdue first. Due soon MUST be sorted earliest deadline first. Missing… | VM-004-FR-021 | Preserved | Pilot |  |
| 002/FR-023 | An empty list MUST say it is empty. The dashboard MUST show only timeline and delay information. Vendor… | VM-004-FR-029 | Superseded | Pilot | dashboard-summary.test.ts, dashboard.test.ts |
| 002/FR-024 | Every timeline action MUST require a signed-in, active staff member, checked on the server for every… | VM-002-FR-001 | Preserved | Pilot |  |
| 002/FR-025 | On an archived project, timeline items, progress updates, delays, and coordination issues MUST be… | VM-002-FR-014 | Preserved | Pilot |  |
| 002/FR-026 | Every item, date change, progress update, delay, and coordination issue MUST record when it was made and… | VM-002-FR-014 | Preserved | Pilot |  |
| 002/FR-027 | Timeline items MUST be archived, not deleted. | VM-002-FR-005 | Preserved | Pilot |  |
| 002/FR-028 | This feature MUST NOT change any vendor, vendor-project link, work schedule, task price, or costing sheet.… | VM-002-FR-020 | Preserved | Pilot |  |
| 002/FR-029 | This feature MUST NOT include dependencies between items, closing or resolving delays and issues,… | 002 scope | Preserved | Pilot |  |

### Historical 003

| Historical | What it required | New owner | Disposition | Phase | Tests citing it |
|---|---|---|---|---|---|
| 003/FR-001 | Every active Administrator, Accountant, and Office Team member, being allowed to create vendors under spec… | VM-003-FR-001 | Preserved | Pilot |  |
| 003/FR-002 | The import MUST use one published set of column headings taken from the Feature 001 vendor form. The… | VM-003-FR-001 | Preserved | Pilot |  |
| 003/FR-003 | A file MUST be no larger than 25 MB and MUST hold no more than 1,000 data rows. A file over either limit,… | VM-003-FR-002 | Preserved | Pilot |  |
| 003/FR-004 | Before saving anything, the system MUST show a preview listing every non-blank row with its row number and… | VM-003-FR-003 | Preserved | Pilot |  |
| 003/FR-005 | A row MUST be rejected, with each reason listed, when it would be refused by the vendor form. That… | VM-003-FR-003 | Preserved | Pilot |  |
| 003/FR-006 | A row MUST be rejected when its GSTIN already belongs to a vendor or appears on an earlier row of the same… | VM-003-FR-003 | Preserved | Pilot |  |
| 003/FR-007 | A row MUST be marked a possible duplicate when its phone or alternate phone matches, under the rule in… | VM-003-FR-004 | Preserved | Pilot |  |
| 003/FR-008 | Confirming the preview MUST create one vendor for each ready row and each approved possible duplicate,… | VM-003-FR-005 | Preserved | Pilot |  |
| 003/FR-008a | All vendors from one confirmation, its new categories, and its import history entry MUST be saved together… | VM-003-FR-005 | Preserved | Pilot |  |
| 003/FR-008b | A preview MUST be confirmed at most once. Repeating the confirmation, by a retry or a double-click, MUST… | VM-003-FR-006 | Preserved | Pilot |  |
| 003/FR-008c | A preview MUST expire 30 minutes after it is created. Viewing, confirming, or cancelling an expired… | VM-003-FR-006 | Preserved | Pilot |  |
| 003/FR-008d | Only the staff member who uploaded the file MUST be able to view, confirm, or cancel its preview. Any… | VM-003-FR-007 | Preserved | Pilot |  |
| 003/FR-008e | The cell values held for a preview MUST be removed when it is confirmed or cancelled. For an expired… | VM-003-FR-007 | Preserved | Pilot |  |
| 003/FR-009 | After confirmation the system MUST show a summary with the number of rows imported, skipped, and rejected,… | VM-003-FR-008 | Preserved | Pilot |  |
| 003/FR-010 | Each confirmed import MUST be kept in an import history with the person, the time, the file name, and its… | VM-003-FR-009 | Preserved | Pilot |  |
| 003/FR-011 | An import MUST only create vendors. It MUST NOT change, merge, or archive an existing vendor. | VM-003-FR-010 | Preserved | Pilot |  |
| 003/FR-030 | Two phone numbers MUST be treated as matching when they are equal after removing spaces and dashes. The… | VM-003-FR-011 | Preserved | Pilot |  |
| 003/FR-012 | A staff member MUST be able to upload a document to an active vendor or an active project with a title, a… | VM-003-FR-012 | Preserved | Pilot |  |
| 003/FR-013 | The system MUST accept only PDF, JPG, PNG, Word (.doc, .docx), and Excel (.xls, .xlsx) files of at most 25… | VM-003-FR-013 | Preserved | Pilot |  |
| 003/FR-014 | A document MUST be opened or downloaded only by a signed-in person with active access. No document MUST be… | VM-003-FR-014 | Preserved | Pilot |  |
| 003/FR-015 | A document MUST be archived and restored, never permanently deleted, by any person. Archived documents… | VM-003-FR-015 | Preserved | Pilot |  |
| 003/FR-016 | Every stored document MUST remain retrievable for at least seven years from upload. This feature MUST NOT… | VM-003-FR-020 | Superseded | Pilot |  |
| 003/FR-017 | Only an Administrator or an Accountant MUST be able to record or reverse a client advance. Administrators,… | VM-003-FR-017 | Superseded | Pilot | dashboard-overview.test.ts, client-finance-receipts.test.tsx |
| 003/FR-018 | A person allowed to record advances MUST be able to record a client advance on an active project with an… | VM-006-FR-010 | Preserved | Pilot |  |
| 003/FR-019 | A recorded advance MUST NOT be edited or deleted by anyone. A correction MUST be made by reversing it. | VM-006-FR-010 | Preserved | Pilot |  |
| 003/FR-020 | A person allowed to record advances MUST be able to reverse an advance by giving a reason. The reversal… | VM-006-FR-011 | Preserved | Pilot |  |
| 003/FR-021 | Each project MUST show its advances and reversals in date order, each with its author and time recorded,… | VM-003-FR-016 | Preserved | Pilot | client-finance-advance-figures.test.ts |
| 003/FR-022 | Client advances MUST be recorded against a project and MUST NOT be linked to a vendor or treated as a… | VM-003-FR-018 | Preserved | Pilot |  |
| 003/FR-023 | The dashboard MUST show the number of vendors that are not archived, and the number of non-archived… | VM-004-FR-024 | Preserved | Pilot |  |
| 003/FR-024 | For people allowed to view advance amounts, the dashboard MUST show two money tiles covering all projects,… | VM-004-FR-025 | Preserved | Pilot |  |
| 003/FR-025 | The system MUST NOT send the money tiles or any advance amount to a person who is signed out, whose access… | VM-004-FR-025 | Preserved | Pilot |  |
| 003/FR-026 | The dashboard MUST reflect every saved change at the time it is opened. Selecting a tile MUST open the… | VM-004-FR-025 | Preserved | Pilot |  |
| 003/FR-027 | The system MUST keep a history entry for each creation, edit, archive, and restore of a vendor or project,… | VM-001-FR-033 | Preserved | Pilot | archive-preserves.test.ts |
| 003/FR-028 | Every active Administrator, Accountant, and Office Team member MUST be able to read the history of any… | VM-001-FR-034 | Preserved | Pilot |  |
| 003/FR-029 | This feature MUST NOT include vendor payments, invoices, allocation of advances to costs, client records… | 003 scope | Preserved | Pilot |  |

### Historical 004

| Historical | What it required | New owner | Disposition | Phase | Tests citing it |
|---|---|---|---|---|---|
| 004/FR-001 | The vendor profile MUST list every current assignment of the vendor with the project name, the project's… | VM-004-FR-006 | Preserved | Pilot |  |
| 004/FR-002 | The vendor profile MUST show the number of the vendor's current assignments on projects that are not… | VM-004-FR-006 | Preserved | Pilot |  |
| 004/FR-003 | The vendor profile MUST group the existing vendor information into clearly headed sections: contact… | VM-001-FR-023 | Preserved | Pilot |  |
| 004/FR-004 | Each vendor in the directory list MUST show name, contact person, phone number, categories, locations… | VM-001-FR-016 | Preserved | Pilot |  |
| 004/FR-005 | Vendor search and filters MUST behave exactly as Feature 001 FR-014 and FR-030 (Feature 003) define,… | VM-001-FR-015 | Preserved | Pilot |  |
| 004/FR-006 | The project page MUST list every current assignment with the vendor's name, phone number, contact person,… | VM-004-FR-007 | Preserved | Pilot |  |
| 004/FR-007 | Vendor details shown on the project page and in the vendor directory MUST be read from the vendor record… | VM-004-FR-002 | Preserved | Pilot |  |
| 004/FR-008 | Each project in the project directory MUST show name, client name, status as text with a matching visual… | VM-001-FR-027 | Preserved | Pilot |  |
| 004/FR-009 | The project directory MUST offer a text search that matches the project name, client name or site… | VM-001-FR-027 | Preserved | Pilot |  |
| 004/FR-009a | The project page MUST start with an overview showing name, status, client name, site location, start date,… | VM-004-FR-018 | Preserved | Pilot |  |
| 004/FR-010 | Each current assignment MUST show exactly one assignment status, the same on the vendor profile and the… | VM-004-FR-011 | Preserved | Pilot |  |
| 004/FR-011 | The rule in FR-010 MUST give the status listed in the assignment-status situations table for each… | VM-004-FR-011 | Preserved | Pilot |  |
| 004/FR-012 | The assignment status MUST be worked out each time it is shown and MUST NOT be stored or set by staff, as… | VM-004-FR-011 | Preserved | Pilot |  |
| 004/FR-013 | Removing a vendor from a project MUST NOT delete the assignment. It MUST become a past assignment that… | VM-004-FR-004 | Preserved | Pilot | append-only.test.ts |
| 004/FR-013a | The project page MUST list past assignments under "Past vendors", and the vendor profile under "Past… | VM-004-FR-004 | Preserved | Pilot |  |
| 004/FR-013b | Only one current assignment MAY exist for the same vendor and project, as Feature 001 FR-026 requires.… | VM-004-FR-004 | Preserved | Pilot |  |
| 004/FR-013c | Removing an assignment MUST keep every existing effect: the vendor record stays, the vendor's schedules on… | VM-004-FR-003 | Preserved | Pilot |  |
| 004/FR-013d | Creating an assignment, editing its role, scope or note, and removing it MUST each be recorded in the… | VM-004-FR-005 | Preserved | Pilot |  |
| 004/FR-013e | A removed assignment MUST NOT count toward any project count, vendor count, or assignment status on the… | VM-004-FR-005 | Preserved | Pilot |  |
| 004/FR-014 | A project MUST have an optional start date and an optional expected completion date, entered by staff who… | VM-001-FR-025 | Preserved | Pilot |  |
| 004/FR-014a | No actual completion date MUST be stored. When a project's status is Completed, the overview MUST show the… | VM-001-FR-026 | Improved | Pilot |  |
| 004/FR-015 | The project's expected completion date and the deadlines of its milestones and activities MUST be shown as… | VM-001-FR-025 | Preserved | Pilot |  |
| 004/FR-015b | When a project has an expected completion date, each open item whose deadline is later than that date MUST… | VM-002-FR-006 | Preserved | Pilot |  |
| 004/FR-015a | Project dates MUST be calendar dates in India Standard Time with no time of day, as Feature 002 FR-003… | VM-001-FR-025 | Preserved | Pilot |  |
| 004/FR-016 | Each project MUST show its progress as the number of its Done items out of all its non-archived timeline… | VM-004-FR-016 | Preserved | Pilot |  |
| 004/FR-016a | A project with no non-archived items MUST show "No activities yet" and no number or bar. Archived items… | VM-004-FR-016 | Preserved | Pilot |  |
| 004/FR-017 | Each project MUST show one health label, decided by the first rule that matches: | VM-004-FR-017 | Preserved | Pilot |  |
| 004/FR-017a | The interface MUST distinguish a project that is delayed overall (label Delayed) from a project that has… | VM-004-FR-017 | Preserved | Pilot |  |
| 004/FR-018 | The dashboard MUST show open items on active projects in five deadline groups, chosen one at a time:… | VM-004-FR-019 | Preserved | Pilot |  |
| 004/FR-019 | Each deadline group MUST show, per item, the item name and type, project name, responsible party (vendor… | VM-004-FR-019 | Preserved | Pilot |  |
| 004/FR-020 | The dashboard MUST offer filters by project, by responsible party (a vendor, "Firm team", or "None"), and… | VM-004-FR-020 | Preserved | Pilot |  |
| 004/FR-021 | The dashboard MUST offer sorting by deadline (the default: earliest first, which for Overdue is most days… | VM-004-FR-020 | Preserved | Pilot |  |
| 004/FR-022 | The Missing update list (Feature 002 FR-014 rule) and the 10 most recent delays and coordination issues… | VM-004-FR-021 | Preserved | Pilot |  |
| 004/FR-023 | Every dashboard item MUST open the item on its project's timeline. Every project name MUST open the… | VM-004-FR-027 | Preserved | Pilot |  |
| 004/FR-023a | The dashboard MUST show a project-level section listing active projects that need attention, kept separate… | VM-004-FR-022 | Preserved | Pilot |  |
| 004/FR-023b | This feature MUST NOT include a Gantt-style view or any chart other than the per-project progress bar… | 002 scope | Owner approval | Pilot |  |
| 004/FR-024 | Every signed-in page MUST have a profile menu at the top right showing the person's name, role and email,… | VM-005-FR-007 | Preserved | Pilot |  |
| 004/FR-025 | The main navigation MUST keep one level, with clear section labels, and MUST mark the current section.… | VM-005-FR-006 | Superseded | Pilot |  |
| 004/FR-026 | After a successful create, update, archive, restore, assignment or removal, the interface MUST show a… | VM-005-FR-016 | Preserved | Pilot |  |
| 004/FR-027 | A refused save MUST name each field and its problem in plain language. A refusal because of role MUST say… | VM-005-FR-017 | Preserved | Pilot |  |
| 004/FR-028 | Status, overdue and archived information MUST be shown as text as well as colour or icon, so it can be… | VM-005-FR-025 | Preserved | Pilot |  |
| 004/FR-029 | The same icons, colours and wording MUST be used for the same meaning on every page, for example one… | VM-005-FR-003 | Improved | Pilot |  |
| 004/FR-030 | Every page MUST be usable at a phone width of 375 pixels and a computer width of 1280 pixels without… | VM-005-FR-026 | Improved | Pilot |  |
| 004/FR-031 | Each of these lists MUST show the stated empty message and, where the person is allowed, the next action: | VM-005-FR-018 | Preserved | Pilot |  |
| 004/FR-032 | The seed data MUST provide between 9 and 12 fictional vendors across at least 6 categories, and 3 or 4… | VM-PILOT-FR-002 | Improved | Pilot |  |
| 004/FR-033 | Relative to the day the seed runs, the seed MUST create open items in each of Overdue, Due today, Coming… | VM-PILOT-FR-002 | Improved | Pilot |  |
| 004/FR-034 | Every seeded person, vendor and project MUST be fictional. Emails MUST use the reserved `example.com`… | VM-PILOT-FR-002 | Improved | Pilot |  |
| 004/FR-035 | Running the seed again MUST NOT create duplicates and MUST NOT change or delete any existing record,… | VM-PILOT-FR-002 | Improved | Pilot |  |
| 004/FR-036 | Every new view and action MUST require a signed-in, active staff member, checked on the server for every… | VM-004-FR-015 | Preserved | Pilot |  |
| 004/FR-037 | Removing an assignment and entering or changing project dates MUST be allowed to exactly the roles that… | VM-004-FR-015 | Preserved | Pilot |  |
| 004/FR-038 | Every new stored record or field MUST follow constitution Principle III: audit columns on every table,… | VM-004-FR-028 | Preserved | Pilot |  |
| 004/FR-039 | This feature MUST NOT include branding, a logo, a favicon or a product name (Feature 005); project area,… | 004 scope | Preserved | Pilot |  |
| 004/FR-040 | This feature MUST NOT change the behaviour of Features 001, 002 or 003 except where the Backward… | 004 scope | Superseded | Pilot |  |

### Historical 005

| Historical | What it required | New owner | Disposition | Phase | Tests citing it |
|---|---|---|---|---|---|
| 005/FR-001 | The Vendors and Projects pages MUST show the record list, with its search, sort and filters, before the… | VM-005-FR-010 | Preserved | Pilot |  |
| 005/FR-002 | The add form MUST be closed by default, opened by an Add vendor or Add project button above the list, and… | VM-005-FR-010 | Preserved | Pilot |  |
| 005/FR-003 | Add and edit forms MUST group their fields under headed sections. No existing field, rule or message MUST… | VM-005-FR-011 | Preserved | Pilot |  |
| 005/FR-004 | Vendors MUST be sortable by name, category, availability and project count; Projects by name, status,… | VM-001-FR-028 | Preserved | Pilot |  |
| 005/FR-005 | On Vendors and Projects, the chosen sort and the Active or Archived view MUST be remembered on that… | VM-001-FR-028 | Preserved | Pilot |  |
| 005/FR-006 | Lists MUST show 50 records at a time with Show more. Counts MUST state the total that match. | VM-001-FR-029 | Preserved | Pilot |  |
| 005/FR-007 | Leaving a form with unsaved changes (closing it, navigating, signing out, switching user or closing the… | VM-005-FR-012 | Preserved | Pilot |  |
| 005/FR-008 | Each project MAY have any number of sections. A section has a name (1 to 80 characters), a position, an… | VM-004-FR-008 | Preserved | Pilot |  |
| 005/FR-009 | Staff MUST be able to add, rename, reorder and remove a project's sections, and edit their description and… | VM-004-FR-008 | Preserved | Pilot |  |
| 005/FR-010 | Removing a section MUST keep it as a removed section, with who removed it and when, readable in history,… | VM-004-FR-009 | Preserved | Pilot | append-only.test.ts |
| 005/FR-010a | The project page MUST list removed sections under "Removed sections" (read-only, with who removed them and… | VM-004-FR-009 | Preserved | Pilot |  |
| 005/FR-011 | Section names MUST be unique among a project's current sections, compared without regard to case. | VM-004-FR-008 | Preserved | Pilot |  |
| 005/FR-012 | The default blueprint is this ordered list, the same for every new project: Project Overview, Client… | VM-004-FR-010 | Preserved | Pilot | blueprint.test.ts |
| 005/FR-013 | Creating a project MUST give it its own copy of the default blueprint. The project's existing `CREATED`… | VM-004-FR-010 | Preserved | Pilot |  |
| 005/FR-014 | The default blueprint itself is fixed in this feature and is not editable by staff. | VM-004-FR-010 | Preserved | Pilot |  |
| 005/FR-015 | A section MAY have any number of section assignments. Each links one vendor to one section, with an… | VM-004-FR-012 | Preserved | Pilot |  |
| 005/FR-015a | Assigning a vendor to a section of a project where the vendor has no current project assignment MUST, in… | VM-004-FR-013 | Preserved | Pilot |  |
| 005/FR-015b | Removing a vendor from the project (Feature 004 FR-013c) MUST end every current section assignment of that… | VM-004-FR-013 | Preserved | Pilot |  |
| 005/FR-016 | A vendor MUST have at most one current assignment per section, and MAY be assigned to many sections and… | VM-004-FR-012 | Preserved | Pilot |  |
| 005/FR-017 | Removing a section assignment, or ending it because its project assignment or section was removed, MUST… | VM-004-FR-014 | Preserved | Pilot |  |
| 005/FR-018 | The project page MUST show each current section with its description, notes and current section… | VM-004-FR-014 | Preserved | Pilot |  |
| 005/FR-019 | Every change to sections and section assignments MUST be recorded in the project's history, and… | VM-004-FR-014 | Preserved | Pilot |  |
| 005/FR-020 | The dashboard's Business overview MUST show exactly these four counts, each with its label as written:… | VM-004-FR-023 | Preserved | Pilot |  |
| 005/FR-021 | Each count MUST open the list it counts, with the matching view and filters applied: vendors all → Vendors… | VM-004-FR-023 | Preserved | Pilot |  |
| 005/FR-022 | Project progress MUST be done items over non-archived items (Feature 004 FR-016), shown as a bar and a… | VM-004-FR-026 | Preserved | Pilot |  |
| 005/FR-023 | "Recently updated projects" MUST list up to 5 non-archived projects by their most recent change (project,… | VM-004-FR-026 | Preserved | Pilot |  |
| 005/FR-024 | The dashboard MUST offer Add vendor and Add project quick actions that open the matching page with its add… | VM-004-FR-027 | Preserved | Pilot |  |
| 005/FR-025 | The Feature 004 dashboard (deadline groups, attention section, Missing update, recent delays and issues)… | VM-004-FR-024 | Preserved | Pilot |  |
| 005/FR-026 | Vendors and Projects MUST each offer an Active view (default) and an Archived view, showing each view's… | VM-001-FR-031 | Preserved | Pilot |  |
| 005/FR-027 | Archived records MUST carry the shared Archived badge and muted styling on every page, and MUST state… | VM-005-FR-021 | Preserved | Pilot |  |
| 005/FR-028 | Archiving a vendor or project MUST ask for confirmation that explains nothing is deleted. Restoring MUST… | VM-005-FR-020 | Preserved | Pilot |  |
| 005/FR-029 | Archiving and restoring MUST NOT change assignments, section assignments, documents, schedules or history. | VM-001-FR-031 | Preserved | Pilot |  |
| 005/FR-030 | Every signed-in page MUST show a profile icon at the top right with the person's initials (first letters… | VM-005-FR-007 | Preserved | Pilot |  |
| 005/FR-031 | The profile menu MUST contain name, role and email, account information (the date the account was… | VM-005-FR-007 | Preserved | Pilot |  |
| 005/FR-032 | Switch user MUST ask for confirmation, then end the current session exactly as Sign out does, then show… | VM-001-FR-005 | Preserved | Pilot |  |
| 005/FR-033 | The application MUST use one set of named colour tokens: white and near-white surfaces, black and… | VM-005-FR-001 | Superseded | Pilot |  |
| 005/FR-034 | Buttons (primary, secondary, danger, link), inputs, selects, checkboxes, cards, tables, badges, menus,… | VM-005-FR-002 | Preserved | Pilot |  |
| 005/FR-035 | Typography, spacing and corner radii MUST each follow one scale used on every page. | VM-005-FR-002 | Preserved | Pilot |  |
| 005/FR-036 | The Feature 004 status, health, assignment-status and archived markers MUST keep their text and get one… | VM-005-FR-003 | Improved | Pilot |  |
| 005/FR-037 | The header MUST offer a global search over vendor names and phones and project names and client names,… | VM-001-FR-032 | Preserved | Pilot |  |
| 005/FR-038 | Vendor, project and import pages MUST show breadcrumbs. | VM-005-FR-008 | Preserved | Pilot |  |
| 005/FR-039 | Loading lists and pages MUST show placeholders in the shape of the content. | VM-005-FR-019 | Preserved | Pilot | dashboard.test.tsx, loading-placeholders.test.tsx |
| 005/FR-040 | Icon-only controls MUST have a tooltip and an accessible name. Hover details MUST NOT hide information… | VM-005-FR-025 | Preserved | Pilot |  |
| 005/FR-041 | Body text MUST have a contrast ratio of at least 4.5:1 and large text, icons and control borders at least… | VM-005-FR-024 | Improved | Pilot | contrast.test.ts |
| 005/FR-042 | Dates MUST be shown as day, short month and year (for example "9 Nov 2026"), and date-times also with… | VM-005-FR-022 | Preserved | Pilot | advances-section.test.tsx, dashboard-tiles.test.tsx, dashboard.test.tsx |
| 005/FR-043 | Confirmation dialogs MUST be used for archiving, removing a vendor from a project, removing a section,… | VM-005-FR-020 | Preserved | Pilot | project-sections.test.tsx, project-vendors.test.tsx |
| 005/FR-044 | Successful actions MUST show the Feature 004 FR-026 confirmation message, styled as a toast in the new… | VM-005-FR-016 | Preserved | Pilot |  |
| 005/FR-045 | Every page MUST be usable at 375 px, 768 px and 1280 px without sideways page scrolling (Feature 004… | VM-005-FR-026 | Improved | Pilot |  |
| 005/FR-046 | Every new view and action MUST require a signed-in, active staff member, checked on the server. All three… | VM-004-FR-015 | Preserved | Pilot |  |
| 005/FR-047 | New stored records MUST follow Constitution Principle III: audit columns, kept rather than deleted, and… | VM-004-FR-028 | Preserved | Pilot |  |
| 005/FR-048 | This feature MUST NOT include a logo, favicon or product name change, budget or cost amounts, quotations,… | 005 scope | Superseded | Pilot |  |

### Historical 006

| Historical | What it required | New owner | Disposition | Phase | Tests citing it |
|---|---|---|---|---|---|
| 006/FR-001 | The server MUST allow each client financial action to exactly these roles and MUST refuse every other… | VM-006-FR-001 | Preserved | Pilot |  |
| 006/FR-002 | Office Team MUST NOT approve, verify, reject or reverse any record, and MUST NOT change any verified or… | VM-006-FR-001 | Preserved | Pilot |  |
| 006/FR-003 | This feature MUST NOT change any other permission of Features 001 to 005. The only superseded permission… | VM-006-FR-002 | Preserved | Pilot |  |
| 006/FR-004 | Every amount MUST be Indian rupees with at most two decimal places, stored and compared exactly, greater… | VM-006-FR-003 | Preserved | Pilot |  |
| 006/FR-005 | Client financial records MUST be append-only: no receipt, reversal, quotation revision, status change,… | VM-006-FR-004 | Preserved | Pilot |  |
| 006/FR-006 | Each entry MUST record who made it and when, from the signed-in session. | VM-006-FR-005 | Preserved | Pilot |  |
| 006/FR-007 | An action that depends on current state (a revision, a status change, an approval, a verification, a… | VM-006-FR-005 | Preserved | Pilot |  |
| 006/FR-008 | An action that writes more than one record (for example an approval and its status change) MUST save all… | VM-006-FR-005 | Preserved | Pilot |  |
| 006/FR-009 | Every client financial amount — quotation revision, approved client amount, PO, receipt and outstanding… | VM-006-FR-006 | Preserved | Pilot |  |
| 006/FR-010 | Archiving or restoring a project MUST NOT change, hide or delete any client financial record. While a… | VM-006-FR-007 | Preserved | Pilot |  |
| 006/FR-011 | Nothing in this feature MUST create, alter or remove a vendor payment, vendor record or vendor-project… | VM-006-FR-008 | Preserved | Pilot |  |
| 006/FR-012 | Every client advance, advance reversal and client-advance history entry existing when this feature is… | VM-006-FR-009 | Preserved | Pilot |  |
| 006/FR-013 | Each existing advance MUST be presented as a client receipt of type "Advance" in the state it already has:… | VM-006-FR-009 | Preserved | Pilot |  |
| 006/FR-014 | Feature 003 rules for advances MUST continue to hold for every receipt of type Advance: amount greater… | VM-006-FR-010 | Preserved | Pilot |  |
| 006/FR-015 | The project's net client advances received (Feature 003 FR-021), the dashboard total and month tiles… | VM-006-FR-012 | Preserved | Pilot |  |
| 006/FR-016 | Any staff member MUST be able to enter a client receipt on an active project with a type, amount, date… | VM-006-FR-013 | Preserved | Pilot |  |
| 006/FR-017 | A receipt entered by Office Team MUST be saved as Submitted. A receipt entered by an Administrator or… | VM-006-FR-014 | Preserved | Pilot |  |
| 006/FR-018 | A reviewer MUST be able to verify a Submitted receipt, or reject it with a reason. Each is a new entry… | VM-006-FR-015 | Preserved | Pilot |  |
| 006/FR-019 | Only receipts that are verified and not reversed MUST count as money received anywhere in this feature. | VM-006-FR-016 | Preserved | Pilot |  |
| 006/FR-020 | A reviewer MUST be able to reverse a verified receipt of any type with a mandatory reason, under the… | VM-006-FR-011 | Preserved | Pilot |  |
| 006/FR-021 | A receipt MAY be linked to a verified PO or an approved quotation of the same project (P-4, accepted). The… | VM-006-FR-017 | Preserved | Pilot |  |
| 006/FR-022 | Each project MUST have at most one client quotation (OQ-7); a request to create a second MUST be refused,… | VM-006-FR-018 | Preserved | Pilot |  |
| 006/FR-023 | Any staff member MUST be able to add a revision with an amount, a quotation date, a required reason and an… | VM-006-FR-019 | Preserved | Pilot |  |
| 006/FR-023a | Revisions of a quotation MUST be strictly sequential (sequential revision rule, 2026-11-17). Draft,… | VM-006-FR-019 | Preserved | Pilot |  |
| 006/FR-024 | Every revision MUST stay readable for the life of the record with its number, amount, date, reason, note,… | VM-006-FR-020 | Preserved | Pilot |  |
| 006/FR-025 | Each revision MUST have exactly one current status — Draft, Submitted, Under review, Approved, Rejected or… | VM-006-FR-021 | Preserved | Pilot |  |
| 006/FR-025a | The quotation MUST show every revision with its number, amount and own status, and separately its… | VM-006-FR-021 | Preserved | Pilot |  |
| 006/FR-026 | Approving MUST be the Under review → Approved change of one revision by a reviewer; that revision is the… | VM-006-FR-022 | Preserved | Pilot |  |
| 006/FR-027 | An Approved revision MUST NOT be edited or reopened, and its approval record MUST NOT be changed, replaced… | VM-006-FR-023 | Preserved | Pilot |  |
| 006/FR-028 | The quotation's authoritative approved revision MUST be its latest successfully approved revision; under… | VM-006-FR-024 | Preserved | Pilot |  |
| 006/FR-029 | Any staff member MUST be able to enter a client PO on an active project, referencing one approved client… | VM-006-FR-025 | Preserved | Pilot |  |
| 006/FR-029a | When a PO is saved with a PO number already recorded on a PO of the same project, or of any project whose… | VM-006-FR-026 | Preserved | Pilot |  |
| 006/FR-030 | A PO MUST NOT be verified, and a PO entered by an Administrator or Accountant (verified on entry) MUST NOT… | VM-006-FR-027 | Preserved | Pilot |  |
| 006/FR-031 | A PO's number, date, amount and referenced approval MUST NOT change once saved. At most one current PO —… | VM-006-FR-028 | Preserved | Pilot |  |
| 006/FR-032 | A client PO MUST reference an approved revision (an approval record, FR-026) of a quotation on the same… | VM-006-FR-029 | Preserved | Pilot |  |
| 006/FR-032a | A PO MAY be recorded against the authoritative approved revision (FR-028) while a newer revision of that… | VM-006-FR-030 | Preserved | Pilot |  |
| 006/FR-032b | When a newer revision is approved, every PO matched to an earlier approval MUST stay exactly as recorded… | VM-006-FR-031 | Preserved | Pilot |  |
| 006/FR-033 | A client PO MUST NOT be treated as a vendor purchase or work order (PRD FR-10) or as an invoice. | VM-006-FR-032 | Preserved | Pilot |  |
| 006/FR-034 | Each project MUST show its outstanding client balance as the authoritative approved client amount (FR-028)… | VM-006-FR-033 | Preserved | Pilot |  |
| 006/FR-035 | When no basis exists, the balance MUST read "Not available" with the reason, never ₹0.00. | VM-006-FR-034 | Preserved | Pilot |  |
| 006/FR-036 | Before a receipt is saved as verified, or a Submitted receipt is verified, the system MUST check whether… | VM-006-FR-035 | Preserved | Pilot |  |
| 006/FR-037 | The only financial figures this feature shows are the approved client amount, the verified receipts total,… | VM-006-FR-036 | Preserved | Pilot |  |
| 006/FR-038 | Each project MUST show one client financial history listing every receipt, verification, rejection,… | VM-006-FR-037 | Preserved | Pilot |  |
| 006/FR-039 | Every action MUST add a history entry with the action, the person, the time and previous and new values… | VM-006-FR-037 | Preserved | Pilot |  |
| 006/FR-040 | Existing client-advance history entries MUST stay attached to their advances and readable as today. | VM-006-FR-037 | Preserved | Pilot |  |
| 006/FR-041 | Documents MUST use the existing Feature 003 documents (types, PDF/JPG/PNG/Word/Excel, 25 MB, content… | VM-006-FR-038 | Preserved | Pilot | client-finance-document-types.test.ts, client-finance-document-types.test.tsx |
| 006/FR-042 | Attaching MUST NOT copy or change the document; archiving a document MUST NOT detach it; attached… | VM-006-FR-038 | Preserved | Pilot |  |
| 006/FR-042a | Attaching a supporting document to a Draft revision (or any other record FR-001 allows) MUST be a separate… | VM-006-FR-039 | Preserved | Pilot |  |
| 006/FR-042b | Who may attach a document depends on the status of the financial record (OQ-37, decided), for quotation… | VM-006-FR-039 | Preserved | Pilot |  |
| 006/FR-042c | Feature 003 documents are reused under these existing rules, which this feature MUST NOT change (Feature… | VM-006-FR-040 | Preserved | Pilot |  |
| 006/FR-042d | An attachment link MAY be removed only as a recorded removal (OQ-36 D1), and only while the financial… | VM-006-FR-041 | Preserved | Pilot |  |
| 006/FR-042e | A corrected document MUST be uploaded as a new project document and attached under FR-042b (FR-042c F2).… | VM-006-FR-042 | Preserved | Pilot |  |
| 006/FR-042f | One project document MAY be attached to several financial records of the same project (D7); each link is… | VM-006-FR-043 | Preserved | Pilot |  |
| 006/FR-043 | The project page MUST show a Client finance area within the existing page and navigation, incorporating… | VM-006-FR-044 | Preserved | Pilot |  |
| 006/FR-044 | Controls MUST be offered only to roles allowed by FR-001; the server check still applies. | VM-006-FR-044 | Preserved | Pilot |  |
| 006/FR-045 | Every amount MUST be shown exactly to the paisa with Indian digit grouping. In the Client finance area,… | VM-006-FR-044 | Preserved | Pilot |  |
| 006/FR-046 | Each project MUST list its records awaiting verification so reviewers can find them (P-8, accepted; OQ-2).… | VM-006-FR-045 | Preserved | Pilot |  |
| 006/FR-047 | Every client financial record MUST carry its project, type, business date (date received, quotation date,… | VM-006-FR-045 | Preserved | Pilot |  |
| 006/FR-048 | Withdrawn (OQ-1, decided 2026-11-17). Client budget and internal costing estimate are not part of this… | 006 scope | Preserved | Pilot |  |
| 006/FR-049 | Every Feature 001 to 005 screen, route, permission and automated test MUST behave as before, apart from… | VM-006-FR-002 | Preserved | Pilot |  |
| 006/FR-050 | The Feature 005 "Budget & Costing" and "Procurement" sections MUST stay text-only; client finance MUST NOT… | VM-006-FR-046 | Preserved | Pilot |  |

## Requirements with no historical source

| Requirement | Disposition | PRD | Phase |
|---|---|---|---|
| VM-001-FR-002 | New | FR-13, 9.1 | Pilot |
| VM-001-FR-003 | New | FR-13, 9.1 | Pilot |
| VM-001-FR-006 | New | 9.1 | Pilot |
| VM-001-FR-009 | Owner approval | FR-13 | Pilot |
| VM-001-FR-030 | New | 9.3 | Pilot |
| VM-003-FR-019 | New | FR-11 | Pilot |
| VM-003-FR-021 | New | 9.6 | Pilot |
| VM-003-FR-022 | New | 9.6 | Pilot |
| VM-003-FR-023 | New | 9.6 | Pilot |
| VM-003-FR-024 | New | 9.6 | Pilot |
| VM-003-FR-025 | Owner approval | 9.6 | Pilot |
| VM-005-FR-004 | New | 7.2 | Pilot |
| VM-005-FR-005 | New | 7.3 | Pilot |
| VM-005-FR-009 | New | 3.1, 9.4 | Pilot |
| VM-005-FR-013 | New | 7.4 | Pilot |
| VM-005-FR-014 | New | 7.4 | Pilot |
| VM-005-FR-015 | New | 7.4 | Pilot |
| VM-005-FR-023 | New | 7.4 | Pilot |
| VM-005-FR-027 | New | 9.4 | Pilot |
| VM-005-FR-028 | New | 7.5 | Pilot |
| VM-005-FR-029 | New | 7.5 | Pilot |
| VM-005-FR-030 | New | 7.5 | Pilot |
| VM-005-FR-031 | New | 3.1 | Pilot |
| VM-006-FR-047 | New | 9.2 | Pilot |
| VM-006-FR-048 | New | FR-11, 9.2 | Pilot |
| VM-007-FR-001 | Deferred | 6.2, 9.2 | Deferred |
| VM-007-FR-002 | Deferred | 9.2 | Deferred |
| VM-007-FR-003 | Deferred | 9.2 | Deferred |
| VM-007-FR-004 | Deferred | FR-13 | Deferred |
| VM-007-FR-005 | Deferred | FR-04 | Deferred |
| VM-007-FR-006 | Deferred | FR-08 | Deferred |
| VM-007-FR-007 | Deferred | 6.2 | Deferred |
| VM-007-FR-008 | Deferred | 9.6 | Deferred |
| VM-007-FR-009 | Deferred | FR-14 | Deferred |
| VM-007-FR-010 | Owner approval | 6.2 | Deferred |
| VM-007-FR-011 | Owner approval | 6.2 | Deferred |
| VM-007-FR-012 | Owner approval | 6.2 | Deferred |
| VM-007-FR-013 | Owner approval | 6.2 | Deferred |
| VM-008-FR-001 | Deferred | 6.2 | Deferred |
| VM-008-FR-002 | Deferred | 6.2 | Deferred |
| VM-008-FR-003 | Deferred | 9.2 | Deferred |
| VM-008-FR-004 | Deferred | FR-04, FR-05 | Deferred |
| VM-008-FR-005 | Deferred | FR-10 | Deferred |
| VM-008-FR-006 | Deferred | 9.2 | Deferred |
| VM-008-FR-007 | Deferred | FR-13, FR-14 | Deferred |
| VM-008-FR-008 | Deferred | 6.2 | Deferred |
| VM-008-FR-009 | Owner approval | 6.2 | Deferred |
| VM-008-FR-010 | Owner approval | 6.2 | Deferred |
| VM-008-FR-011 | Owner approval | 6.2 | Deferred |
| VM-008-FR-012 | Owner approval | 6.2 | Deferred |
| VM-009-FR-001 | Deferred | FR-12 | Deferred |
| VM-009-FR-002 | Deferred | FR-02 | Deferred |
| VM-009-FR-003 | Deferred | 8 | Deferred |
| VM-009-FR-004 | Deferred | 8 | Deferred |
| VM-009-FR-005 | Deferred | 8 | Deferred |
| VM-009-FR-006 | Deferred | FR-13, FR-14 | Deferred |
| VM-009-FR-007 | Owner approval | 8 | Deferred |
| VM-009-FR-008 | Owner approval | 8 | Deferred |
| VM-010-FR-001 | Deferred | FR-15 | Deferred |
| VM-010-FR-002 | Deferred | FR-15 | Deferred |
| VM-010-FR-003 | Deferred | FR-15 | Deferred |
| VM-010-FR-004 | Deferred | 9.2 | Deferred |
| VM-010-FR-005 | Deferred | FR-13 | Deferred |
| VM-010-FR-006 | Deferred | 9.4 | Deferred |
| VM-010-FR-007 | Deferred | FR-15 | Deferred |
| VM-010-FR-008 | Deferred | FR-12 | Deferred |
| VM-010-FR-009 | Owner approval | FR-15 | Deferred |
| VM-010-FR-010 | Owner approval | FR-15 | Deferred |
| VM-PILOT-FR-001 | New | FR-17, 10.1 | Pilot |
| VM-PILOT-FR-003 | New | FR-17, 10.1 | Pilot |
| VM-PILOT-FR-004 | New | FR-17, 9.3 | Pilot |
| VM-PILOT-FR-005 | New | FR-17, 9.1 | Pilot |
| VM-PILOT-FR-006 | New | 9.2 | Pilot |
| VM-PILOT-FR-007 | New | 9.5 | Pilot |
| VM-PILOT-FR-008 | New | 10.2 | Pilot |
| VM-PILOT-FR-009 | New | 10.3 | Pilot |
| VM-PILOT-FR-010 | Owner approval | 10.1 | Pilot |

## Historical user stories

| Story | New owner |
|---|---|
| 001/US1 Sign in and manage who has access | 001 |
| 001/US2 Keep a searchable vendor directory | 001 |
| 001/US3 Keep a project list | 001 |
| 001/US4 Link a vendor to projects without copying the vendor | 004 |
| 001/US5 Schedule vendor work on a project | 002 |
| 001/US6 Price a job without changing the vendor | 002 |
| 002/US1 Build a project timeline | 002 |
| 002/US2 Record progress | 002 |
| 002/US3 See what is overdue, due soon, or missing updates | 002 |
| 002/US4 Record delays and coordination issues | 002 |
| 002/US5 See deadlines and delays on the dashboard | 004 |
| 003/US1 Record client advances and correct them by reversal | 003 (journey), 006 (rules) |
| 003/US2 Import vendors from a spreadsheet | 003 |
| 003/US3 Keep documents on vendors and projects | 003 |
| 003/US4 See counts and money on the dashboard | 004 |
| 003/US5 Trace who changed important records | 001 |
| 004/US1 See a vendor's projects and a project's vendors | 004 |
| 004/US2 Find and recognise vendors quickly in the directory | 001 |
| 004/US3 Know the status of each assignment | 004 |
| 004/US4 Keep a record of past assignments | 004 |
| 004/US5 See project dates, progress and what needs attention | 004 (001 for dates) |
| 004/US6 See what needs attention across the firm | 004 |
| 004/US7 Move around the application easily | 005 |
| 004/US8 Demonstrate the system with realistic fictional data | Pilot (roadmap) |
| 005/US1 See existing records first, and add new ones without losing my place | 005 (001 for sorting and paging) |
| 005/US2 Organise each project into sections and see who does what | 004 |
| 005/US3 Know at a glance how the business is doing | 004 |
| 005/US4 Tell archived records apart and bring them back | 001 (005 for presentation) |
| 005/US5 Switch to another account from the profile menu | 001 |
| 005/US6 A clean, consistent look that is easy to read | 005 |
| 005/US7 Find anything and always know where I am | 001 (search), 005 (navigation) |
| 006/US1 Keep recording client advances exactly as today | 006 |
| 006/US2 Enter receipts and have them verified | 006 |
| 006/US3 Prepare, submit and revise client quotations | 006 |
| 006/US4 Review and approve quotations to fix the approved client amount | 006 |
| 006/US5 Record the client's purchase order | 006 |
| 006/US6 See the outstanding client balance and the project's client financial history | 006 |

## Existing tests by module

| Module | Files | Test files |
|---|---|---|
| 001 | 29 | archive-preserves.test.ts, auth.test.ts, history.test.ts, lists.test.ts, performance.test.ts, projects.test.ts, search.test.ts, staff-concurrency.test.ts, vendor-lookup-timing.test.ts, vendors.test.ts, append-only.test.ts, history-diff.test.ts, last-admin.test.ts, own-role.test.ts, sign-in-message.test.ts, vendor-rules.test.ts, app.test.tsx, client-errors.test.tsx, history-panel.test.tsx, list-first.test.tsx, profile-menu.test.tsx, projects-list.test.tsx, sign-in.test.tsx, staff-nav.test.tsx, staff.test.tsx, vendor-detail.test.tsx, vendor-filters.test.tsx, vendor-form.test.tsx, vendors-list.test.tsx |
| 002 | 19 | delays-issues.test.ts, flags.test.ts, pricing.test.ts, progress.test.ts, schedules.test.ts, timeline-items.test.ts, deadline-groups.test.ts, india-date.test.ts, overlap.test.ts, price.test.ts, timeline-flags.test.ts, timeline-rules.test.ts, ist-times.test.tsx, pricing-controls.test.tsx, progress-form.test.tsx, project-timeline-focus.test.tsx, schedule-form.test.tsx, time.test.ts, timeline-form.test.tsx |
| 003 | 18 | client-advances.test.ts, documents.test.ts, excluded-routes.test.ts, vendor-import-regression.test.ts, vendor-import.test.ts, csv.test.ts, document-content.test.ts, exceljs-smoke.test.ts, import-duplicates.test.ts, import-headings.test.ts, import-rows.test.ts, phone.test.ts, xlsx-read.test.ts, advances-section.test.tsx, documents-section.test.tsx, import-routes.test.tsx, vendor-import.test.tsx, vendor-imports.test.tsx |
| 004 | 18 | assignments.test.ts, dashboard-overview.test.ts, dashboard-summary.test.ts, dashboard.test.ts, links.test.ts, section-assignments.test.ts, sections.test.ts, assignment-status.test.ts, blueprint.test.ts, dashboard-sort.test.ts, dashboard-summary.test.ts, project-health.test.ts, dashboard-overview.test.tsx, dashboard-tiles.test.tsx, dashboard.test.tsx, project-overview.test.tsx, project-sections.test.tsx, project-vendors.test.tsx |
| 005 | 7 | archived-state.test.tsx, contrast.test.ts, loading-placeholders.test.tsx, navigation-aids.test.tsx, phone-layout.test.tsx, ui-components.test.tsx, visual-system.test.tsx |
| 006 | 32 | client-finance-advance-figures.test.ts, client-finance-approvals.test.ts, client-finance-archived.test.ts, client-finance-attachments.test.ts, client-finance-document-types.test.ts, client-finance-history.test.ts, client-finance-legacy-advances.test.ts, client-finance-migration-rehearsal.test.ts, client-finance-no-edit.test.ts, client-finance-overpayment.test.ts, client-finance-purchase-orders.test.ts, client-finance-quotations.test.ts, client-finance-receipt-repeat.test.ts, client-finance-receipts.test.ts, client-finance-revision-attachments.test.ts, client-finance-roles.test.ts, client-finance-summary.test.ts, client-finance-migration.test.ts, client-name.test.ts, finance-state.test.ts, money.test.ts, client-finance-approval.test.tsx, client-finance-document-types.test.tsx, client-finance-entry-documents.test.tsx, client-finance-history-labels.test.tsx, client-finance-layout.test.tsx, client-finance-optional-fields.test.tsx, client-finance-purchase-orders.test.tsx, client-finance-quotation.test.tsx, client-finance-receipts.test.tsx, client-finance-recent-activity.test.tsx, client-finance-summary.test.tsx |
| PILOT | 3 | reset-guard.test.ts, seed.test.ts, test-db-guard.test.ts |
