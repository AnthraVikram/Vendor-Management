# Feature Specification: 004 Dashboard & Vendor/Project Visibility

**Module**: VM-004 | **Phase**: Pilot | **Version**: 1.0 | **Created**: 2026-11-24 | **Revised**: 2026-11-29 | **Status**: APPROVED — PRODUCT OWNER

**Approval authority**: Product Owner, ICON Design Consultants. Aligned with approved VM-001, VM-002 and VM-003.

**Feature directory**: `specs/004-dashboard-vendor-project-visibility`

**PRD coverage**: FR-03 (project directory figures), FR-04, FR-05, FR-15 (dashboard part)

## Purpose and scope

Staff see which vendors work on which projects and sections, which milestones each vendor is responsible for, how each project is doing, and which milestones need attention across the firm.

**In scope**: vendor-project links, past assignments, project sections and section assignments, vendor assignment status, the project overview, project health, the figures VM-001 shows in the project directory, and the operational dashboard.

**Owned elsewhere**:

| Area | Owner |
|---|---|
| Milestones, tasks, task status, milestone status, target dates, overdue rule, milestone and project progress, milestone vendor responsibility, schedules, pricing, delays and coordination issues | VM-002 |
| Vendor and project records, project dates, completion date, history storage, search | VM-001 |
| Client advance entry journey | VM-003 |
| Every client money figure, rule and visibility | VM-006 |
| Presentation, layout and empty-state styling | VM-005 |
| New cross-project analytics | VM-010 |

VM-004 reads these records and shows them. It does not recalculate or redefine them.

## Clarifications

### Session 2026-11-29

Alignment with approved VM-001, VM-002 and VM-003. Every point below follows from those approved specifications; no owner question was needed.

- Q: What do the dashboard deadline groups list, now that tasks have no dates? → A: Open milestones, by their target date. Overdue means VM-002-FR-033. Tasks are reached by opening the milestone.
- Q: How is a vendor's assignment status worked out? → A: From the non-archived milestones on that project for which the vendor is one of the responsible vendors (VM-002-FR-004), using VM-002 milestone status and overdue rules.
- Q: Does the Missing update list stay? → A: No. VM-002-FR-036 excludes missing-update indicators. The recent delays and coordination issues list stays.
- Q: How is project progress calculated? → A: As VM-002-FR-030: Done tasks divided by all project tasks, standalone tasks included, each equal; 0% with no tasks. VM-004 shows that figure and does not calculate its own.
- Q: How do project links and section assignments relate to milestone responsibility? → A: A project link is required before a vendor can be made responsible for a milestone or assigned to a section. Section assignments are organisational only. Neither creates milestone or task responsibility, and milestone responsibility creates no section assignment.
- Q: Which projects does the dashboard cover? → A: Active projects, meaning not archived, whatever their status, as built.
- Q: What do the VM-001 directory figures "overdue count" and "earliest open deadline" mean? → A: The number of overdue milestones, and the earliest target date among open milestones that have one.

### Session 2026-12-02

- Q: Must the screens of this module look like the uploaded POC screenshots? → A: Yes, exactly. Every screen this module adds or changes follows VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043: it matches its screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) at the screenshot's width, has no dead space and fits the screen, and a screen without a screenshot is approved by the Product Owner as a mock-up before it is built.

## Roles and permissions

| Action | Administrator | Office Team | Accountant |
|---|---|---|---|
| View and change project links, sections and section assignments | Yes | Yes | Yes |
| Edit, restore or delete a past assignment | No | No | No |
| View the dashboard and project overview | Yes | Yes | Yes |
| View advance money tiles | As VM-006 allows | As VM-006 allows | As VM-006 allows |

Milestone vendor responsibility is changed in VM-002 under VM-002's permissions.

## User Scenarios & Testing

### User Story 1 - See and manage who works on a project (Priority: P1)

Staff link vendors to projects and see, from both sides, the projects and milestones each vendor is involved in.

**Why this priority**: coordination depends on it.

**Independent Test**: link, edit and remove a vendor, and check both pages and the project's milestones.

**Acceptance Scenarios**:

1. **Given** an active vendor and project, **When** the vendor is linked, **Then** both pages show the link and both histories record it.
2. **Given** an existing current link, or an archived vendor or project, **When** linking, **Then** it is refused.
3. **Given** a vendor responsible for two milestones on a project, **When** the project page or vendor profile is opened, **Then** the link shows those two milestones.
4. **Given** a milestone with two responsible vendors, **When** one vendor's project link is removed, **Then** that vendor is removed from the milestone, the other remains, and the change is in history.
5. **Given** a removed link, **When** either page opens, **Then** it is listed as past and read-only with who removed it and when; the vendor's schedules on that project are archived and stay readable with their prices and costing sheets; the vendor's section assignments on that project have ended.
6. **Given** a vendor with only past links on a project, **When** linked again, **Then** a new link is created, the past ones are unchanged, and no earlier milestone responsibility is restored.

### User Story 2 - Organise a project into sections (Priority: P1)

Staff divide a project into sections and record which vendors work in which part.

**Why this priority**: an organisational view of who does what.

**Independent Test**: add, rename, reorder, remove and restore sections, and assign vendors.

**Acceptance Scenarios**:

1. **Given** a new project, **When** it is created, **Then** it has its own copy of the 15 standard sections.
2. **Given** a vendor not linked to the project, **When** assigned to a section, **Then** the project link and the section assignment are created together, or neither is.
3. **Given** a section name already in use, ignoring case, **When** saving or restoring, **Then** it is refused.
4. **Given** a removed section, **When** it is restored, **Then** it returns last with its text, and its past assignments stay past.
5. **Given** a vendor assigned to a section, **When** the project's milestones are viewed, **Then** the vendor is not responsible for any milestone because of that assignment.
6. **Given** a vendor responsible for a milestone, **When** sections are viewed, **Then** no section assignment was created because of it.

### User Story 3 - Understand a project at a glance (Priority: P1)

Staff open a project and see its state.

**Why this priority**: the most frequent question.

**Independent Test**: compare the overview with known data.

**Acceptance Scenarios**:

1. **Given** 9 of 20 project tasks Done, standalone tasks included, **When** the overview opens, **Then** it shows "9 of 20 tasks done" and 45%, as VM-002 calculates.
2. **Given** a project with no tasks, **When** it opens, **Then** progress shows 0%.
3. **Given** today is after the expected completion date and the project is not Completed, **When** it opens, **Then** health is Delayed.
4. **Given** overdue milestones and an expected completion date not yet passed, **When** it opens, **Then** health is Ongoing and the overdue milestone count is shown.
5. **Given** a Completed project, reopened and completed again, **When** it opens, **Then** it shows the completion date VM-001 gives.
6. **Given** a vendor responsible for milestones, **When** its link is shown, **Then** its assignment status follows VM-004-FR-011 on both pages.

### User Story 4 - See what needs attention across the firm (Priority: P1)

Staff start their day from one dashboard of milestones.

**Why this priority**: prevents missed checkpoints.

**Independent Test**: compare each group, count and tile with known data.

**Acceptance Scenarios**:

1. **Given** open milestones on active projects, **When** a deadline group is chosen, **Then** it lists exactly its milestones and states how many.
2. **Given** an overdue milestone, **When** it is selected, **Then** the project board opens at that milestone, expanded, showing its incomplete tasks.
3. **Given** filters and a sort, **When** combined, **Then** the chosen group respects all of them.
4. **Given** a milestone with two vendors, **When** filtered by either vendor, **Then** it appears.
5. **Given** a Delayed project, or an Ongoing one with an overdue milestone, **When** the dashboard opens, **Then** it appears once in the attention list with each reason.
6. **Given** delays and coordination issues at project, milestone and task level, **When** the dashboard opens, **Then** the 10 most recent appear, each naming what it concerns and opening it.
7. **Given** any count, tile, project, vendor or milestone, **When** selected, **Then** it opens the list or record behind it.
8. **Given** a Submitted advance, or a reversal this month of an older advance, **When** the money tiles show, **Then** neither changes the tiles, as VM-006 defines.
9. **Given** any dashboard view, **When** it is shown, **Then** no task-level date, overdue flag or missing-update list appears.

### Edge Cases

- Two people link the same vendor at once: one succeeds.
- A Completed project has overdue milestones: it is not in the attention list, and its milestones still follow VM-002 on its own board.
- A milestone has no target date: it is never overdue and appears only in the All group, after dated milestones.
- A milestone has no tasks: it is Not Started, and counts toward assignment status as Not Started.
- A milestone's only responsible party is Firm team or none: it counts toward no vendor's assignment status.
- An archived milestone: excluded from groups, counts and assignment status.
- A vendor responsible for a milestone is archived: the milestone and assignment status still show the vendor, marked archived.
- A section with many assignments is removed: each becomes past with who and when.

## Requirements

### Functional Requirements

#### Project links and past links

- **VM-004-FR-001** [Preserved | PRD FR-04 | H 001/FR-025, 001/FR-026]: Staff MUST be able to link an existing vendor to a project without duplicating it, many to many. A second current link for the same pair, or one with an archived vendor or project, MUST be refused.
- **VM-004-FR-002** [Preserved | PRD FR-04 | H 001/FR-027, 004/FR-007]: A link MUST hold only role, scope and note. Vendor details MUST be read from the vendor when shown and never copied.
- **VM-004-FR-003** [Improved | PRD FR-04 | H 001/FR-028, 004/FR-013c]: Removing a link MUST keep the vendor record; remove that vendor from the project's milestone responsibility as VM-002-FR-007 defines, leaving other vendors; archive that vendor's schedules on the project with their prices and costing sheets kept readable (VM-002-FR-050); end its section assignments on the project (VM-004-FR-013); and record each change in history. It MUST NOT delete any milestone, task, schedule, price, costing sheet or history.
- **VM-004-FR-004** [Preserved | PRD FR-04 | H 004/FR-013, 004/FR-013a, 004/FR-013b]: A removed link MUST become a read-only past link with who and when, listed newest first on both pages. Linking again MUST create a new link and MUST NOT restore earlier milestone responsibility or section assignments.
- **VM-004-FR-005** [Preserved | PRD FR-04, FR-14 | H 004/FR-013d, 004/FR-013e]: Creating, editing and removing a link MUST be in both histories. Past links MUST NOT count anywhere.
- **VM-004-FR-006** [Improved | PRD FR-04 | H 004/FR-001, 004/FR-002]: The vendor profile MUST list current links with project, project status, role, scope, note, assignment status and the milestones the vendor is responsible for on that project, and count links on non-archived projects.
- **VM-004-FR-007** [Improved | PRD FR-04 | H 004/FR-006]: The project page MUST list current links with vendor contact details, categories, archived marker, role, scope, note, assignment status and the milestones each vendor is responsible for, each opening the vendor.
- **VM-004-FR-030** [New | PRD FR-04, FR-05]: A current project link MUST be required before a vendor can be made responsible for a milestone (VM-002-FR-005) or assigned to a section. Section assignments MUST NOT create milestone or task responsibility, and milestone responsibility MUST NOT create section assignments. No vendor may be assigned directly to a task.

#### Sections

- **VM-004-FR-008** [Preserved | PRD FR-05 | H 005/FR-008, 005/FR-009, 005/FR-011]: A project MAY have any number of sections with a name (1 to 80 characters, unique ignoring case among current ones), position, and optional description and notes (5,000 characters each). Staff MUST be able to add, rename, reorder, edit and remove them, affecting only that project.
- **VM-004-FR-009** [Preserved | PRD FR-05 | H 005/FR-010, 005/FR-010a]: A removed section MUST be kept read-only with who and when. Restoring MUST place it last with its text; its assignments stay past; a name clash MUST be refused.
- **VM-004-FR-010** [Preserved | PRD FR-05 | H 005/FR-012, 005/FR-013, 005/FR-014]: Each new project MUST receive its own copy of the fixed 15-section blueprint, recorded in its creation entry. Older projects MUST NOT receive it automatically and MUST offer it once.
- **VM-004-FR-012** [Preserved | PRD FR-05 | H 005/FR-015, 005/FR-016]: A section MAY have section assignments, each one vendor with an optional role (120 characters). A vendor MUST have at most one current assignment per section. Section assignments are organisational information about which vendors work in which part of the project.
- **VM-004-FR-013** [Preserved | PRD FR-05 | H 005/FR-015a, 005/FR-015b]: Assigning a vendor to a section MUST also create a missing project link in the same save. Removing a vendor's project link MUST end its section assignments on that project; ending the last section assignment MUST NOT remove the project link.
- **VM-004-FR-014** [Preserved | PRD FR-05, FR-14 | H 005/FR-017, 005/FR-018, 005/FR-019]: Ended section assignments MUST be kept. The project page MUST show sections with text and vendors, and the vendor profile MUST name its sections. Every change MUST be in history.
- **VM-004-FR-015** [Preserved | PRD FR-05, FR-13 | H 005/FR-046, 004/FR-036, 004/FR-037]: All three roles MUST be able to view and change links, sections and section assignments, checked on the server. No new permission is introduced.

#### Assignment status

- **VM-004-FR-011** [Superseded | PRD FR-04, FR-15 | H 004/FR-010, 004/FR-011, 004/FR-012]: Each current link MUST show one assignment status, the same on both pages, worked out from the non-archived milestones on that project for which the vendor is one of the responsible vendors ("its milestones"). Milestone status (Not Started, In Progress or Completed) follows VM-002-FR-025. Overdue is a separate flag under VM-002-FR-033, not a milestone status. The first rule that matches decides: (1) it has no such milestones: **No milestones**; (2) at least one of its milestones is flagged overdue under VM-002-FR-033: **Delayed**; (3) all its milestones have status Completed: **Completed**; (4) at least one of its milestones has status In Progress or Completed: **In Progress**; (5) otherwise, all its milestones have status Not Started: **Not Started**. It MUST NOT be stored or set by staff. Firm team and unassigned milestones count for no vendor.

#### Progress, health and overview

- **VM-004-FR-016** [Superseded | PRD FR-15 | H 004/FR-016, 004/FR-016a]: Project progress MUST be the figure VM-002-FR-030 defines, shown as "N of M tasks done" with its percentage and bar, and 0% when the project has no tasks. VM-004 MUST NOT calculate progress another way, and MUST NOT label progress as health.
- **VM-004-FR-017** [Preserved | PRD FR-15 | H 004/FR-017, 004/FR-017a]: Health MUST be Completed when the status is Completed, else Delayed when the project has an expected completion date and today's date in India Standard Time is after it, else Ongoing. Overdue milestones and task statuses MUST NOT change it. It MUST NOT be set by staff.
- **VM-004-FR-018** [Superseded | PRD FR-15 | H 004/FR-009a]: The project overview MUST show name, status, client, site, start and expected completion dates, the completion date from VM-001-FR-055, health, progress, milestones completed out of total (both counting non-archived milestones only), overdue milestone count, and up to 5 open milestones with the nearest target dates, each opening that milestone on the board.
- **VM-004-FR-031** [New | PRD FR-03, FR-15]: For the VM-001-FR-056 project directory, VM-004 MUST supply: vendor count (current links), progress (VM-004-FR-016), health (VM-004-FR-017), overdue count as the number of overdue milestones, and earliest open deadline as the earliest target date among open milestones that have one, or none.

#### Dashboard

An **active project** is one that is not archived, whatever its status. An **open milestone** is a non-archived milestone whose status is not Completed.

- **VM-004-FR-019** [Superseded | PRD FR-15 | H 004/FR-018, 004/FR-019, 002/FR-021]: The dashboard MUST show open milestones on active projects in groups chosen one at a time: **Overdue** (target date before today), **Due today**, **Coming soon** (1 to 7 days after today), **Upcoming** (8 to 30 days after today) and **All** (every open milestone, dated ones by target date then undated ones). The first four MUST NOT overlap. Each row MUST show milestone name, project, responsible party (each vendor, "Firm team" or "None"), target date, milestone status, "N of M tasks done", and for Overdue the days overdue. Each group MUST state its count. Today is the date in India Standard Time.
- **VM-004-FR-020** [Superseded | PRD FR-15 | H 004/FR-020, 004/FR-021]: Filters by project, responsible party (a vendor, "Firm team" or "None") and milestone status (Not Started or In Progress) MUST combine. A milestone matches a vendor filter when that vendor is one of its responsible vendors. Sorting MUST offer target date (default; Overdue most days first), project name, and most recent task status change in the milestone (newest first, none last).
- **VM-004-FR-021** [Superseded | PRD FR-15 | H 002/FR-020, 002/FR-022, 004/FR-022]: The dashboard MUST show the 10 most recent delays and coordination issues on active projects, newest first, at any level (VM-002-FR-054, FR-057), each naming its project and, where relevant, milestone or task, and opening it. The Missing update list is removed. Every staff member MUST see the same dashboard apart from VM-006 money visibility.
- **VM-004-FR-032** [New | PRD FR-15]: VM-004 MUST NOT show task-level dates, task-level overdue flags, missing-update indicators or reminders anywhere (VM-002-FR-036).
- **VM-004-FR-022** [Superseded | PRD FR-15 | H 004/FR-023a]: Active projects needing attention MUST be listed once each: Delayed projects, and Ongoing projects with at least one overdue milestone. Each shows name, health, progress and each reason that applies ("Past expected completion date", "N overdue milestones"). Delayed first, then most overdue milestones. Completed projects MUST NOT appear.
- **VM-004-FR-023** [Improved | PRD FR-15 | H 005/FR-020, 005/FR-021]: The business overview MUST show exactly "Vendors, all", "Vendors, archived", "Projects, not archived" and "Projects in progress", each opening the list it counts. "In progress" means a non-archived, not Completed project whose VM-002 progress is above 0% and below 100%.
- **VM-004-FR-024** [Preserved | PRD FR-15 | H 003/FR-023, 005/FR-025]: Six count tiles MUST show: Vendors (not archived); Planned, Active, On hold and Completed projects, each counting non-archived projects with that VM-001-FR-053 status; and Archived projects, counting archived projects of any status. Every project MUST be counted in exactly one of these five project tiles. No other project status is introduced, and no count may appear twice.
- **VM-004-FR-025** [Improved | PRD FR-11, FR-15 | H 003/FR-024, 003/FR-025, 003/FR-026]: Two money tiles MUST show standing client advances in total and for the current month by date received, each described in words and opening its list (VM-003). Their figures, what counts (verified, unreversed advances only; a reversal counts against the original advance's month) and who may see them MUST come from VM-006 (VM-006-FR-001, VM-006-FR-012). VM-004 MUST NOT calculate them or apply its own visibility rule, and the server MUST withhold them from anyone VM-006 does not allow.
- **VM-004-FR-026** [Improved | PRD FR-15 | H 005/FR-022, 005/FR-023]: The dashboard MUST show project progress for non-archived, not Completed projects (lowest first, up to 10), recently updated projects (up to 5, by the latest project, section, link, milestone or task change) and the recent-changes feed (10 entries; PRD FR-15). Financial entries in the recent-changes feed MUST follow VM-006-FR-037.
- **VM-004-FR-027** [Preserved | PRD FR-15 | H 004/FR-023, 005/FR-024]: Every selectable dashboard element MUST open its record or list. Add vendor and Add project MUST open their forms.
- **VM-004-FR-028** [Preserved | PRD 9.2 | H 004/FR-038, 005/FR-047]: Records in this module MUST keep audit fields, be kept rather than deleted, and change schema only through reviewed migrations that lose nothing.
- **VM-004-FR-029** [Superseded | PRD FR-15 | H 002/FR-023]: Empty lists MUST say so: "No overdue milestones", "No milestones due today", "No milestones due in the next 7 days", "No upcoming milestones", "No open milestones", and "No delays or coordination issues yet".
- **VM-004-FR-033** [Clarified 2026-12-02 | PRD FR-16, 7.3]: Every screen this module adds or changes MUST look like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`), as VM-005-FR-005 and VM-005-FR-041 to VM-005-FR-043 define: an exact match at the screenshot's width where a screenshot exists, no dead space, and Product Owner approval of a mock-up before any screen without a screenshot is built. A screen is not complete until its side-by-side comparison is signed off by the Product Owner.

### Key Entities

- **Vendor-project link** (current or past), **project section**, **section assignment**: owned here.
- **Milestone**, **task**, **milestone vendor responsibility**, **schedule**, **delay**, **coordination issue**: owned by VM-002, read here.
- Assignment status, health, attention and directory figures are derived. Progress is VM-002's figure.

### Error and exceptional states

| Situation | Result |
|---|---|
| Duplicate or archived link | Refused with the reason |
| Section or project changed meanwhile | Refused with the current state |
| Dashboard part fails to load | That part says so; the rest works |
| Milestone without a target date | Never overdue; in All only |
| Link removed on an archived project | Clearing and section ending still happen; everything stays readable |

### Security, privacy and accessibility

Every view requires an active session, checked on the server. Money amounts are withheld by the server under VM-006 rules, not hidden on screen. Statuses are text as well as colour. Accessibility follows VM-005.

## Success Criteria

- **SC-001**: Every dashboard number equals the number of records it opens.
- **SC-002**: Staff identify all overdue milestones within 30 seconds of signing in.
- **SC-003**: No link, past link, section or section assignment is ever lost.
- **SC-004**: Assignment status, progress and overdue counts always match the VM-002 data they come from.
- **SC-005**: Existing automated tests for preserved behaviour pass. Tests for superseded behaviour (item deadlines, Missing update, item-based progress and assignment status) are replaced with tests of the requirements that supersede them, named beside each change.

## Test scenarios

Beyond the acceptance scenarios: concurrent linking; every assignment-status case (no milestones, empty milestone, overdue, all completed, mixed, Firm team only, archived milestone, multiple vendors); each deadline group at IST midnight; undated milestones; filters with multi-vendor milestones; progress with standalone tasks and with no tasks; money tiles with Submitted, Rejected, Withdrawn, reversed and verified advances; link removal on an active and an archived project; blueprint on new and older projects; absence of task-level dates and missing-update anywhere.

## Dependencies

- VM-001 (records, completion date, history), VM-002 (milestones, tasks, progress, overdue, responsibility, schedules, delays), VM-006 (money figures and visibility), VM-003 (advance list behind the tiles), VM-005 (presentation).
- Provides links and sections to VM-002, directory figures to VM-001, and operational views to VM-010.
- VM-002's migration of existing timeline items into milestones and tasks must complete before this module's milestone views can be verified on existing data.

## Out of scope

- [Preserved | PRD 6.2 | H 004/FR-039] Costing, quotations, orders, payments, item dependencies, reminders and a client approval workflow in this module. Client finance is in VM-006.
- [Superseded | PRD 3.1 | H 004/FR-040] The historical rule freezing Features 001 to 003 is replaced by the preservation rule in the PRD and constitution Principle VIII.
- Task-level dates, task-level overdue flags, missing-update lists and reminders, and direct vendor assignment to tasks (VM-002).
- A Gantt-style view (VM-002 out of scope).
- POC dashboard figures that depend on unapproved features: vendor pending, cost versus plan, quotes waiting, Tally upload, contract value.

## Assumptions and unresolved decisions

- None open. Visual layouts follow VM-005 review.
