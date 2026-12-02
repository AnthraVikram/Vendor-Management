# Feature Specification: 005 UI/UX Overhaul

**Module**: VM-005 | **Phase**: Pilot | **Version**: 1.0 | **Created**: 2026-11-24 | **Revised**: 2026-11-29 | **Status**: APPROVED — PRODUCT OWNER

**Approval authority**: Product Owner, ICON Design Consultants. Aligned with approved VM-001, VM-002, VM-003 and VM-004.

**Feature directory**: `specs/005-ui-ux-overhaul`

**PRD coverage**: FR-16, sections 7, 9.4 and 9.5

## Purpose and scope

The whole application gets one polished, consistent interface that looks like the uploaded POC screenshots in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) on desktop, tablet and phone, without changing any business rule.

**In scope**: visual language, status treatments, application shell and top navigation, the project page layout and Kanban board presentation, page patterns, tables, forms, dialogs, feedback states, the profile control, responsive layouts, accessibility and progress cues.

**Owned elsewhere**: what data exists, how it is calculated and who may act. Identity, profiles, sessions and directories (VM-001); milestones, tasks, statuses, progress, overdue, schedules and delays (VM-002); imports, documents and advance entry (VM-003); links, sections, assignment status, health and dashboard content (VM-004); client finance (VM-006). VM-005 presents these and changes none of them.

## Clarifications

### Session 2026-11-29

Alignment with approved VM-001 to VM-004. Every point follows from those specifications; no owner question was needed.

- Q: What terms describe project work? → A: Milestone and Task, as VM-002. "Activity", "item" and task "deadline" are not used for project work.
- Q: How is a milestone completed? → A: Automatically, when all its tasks are Done (VM-002-FR-025, FR-026). The interface offers no control to mark a milestone Done or Completed.
- Q: When does "All tasks done" show? → A: When VM-002 project progress is 100%, meaning every project task, standalone tasks included, is Done and at least one task exists. It changes no status.
- Q: What positive message may the dashboard show? → A: That there are no overdue milestones. Missing-update messages are removed (VM-002-FR-036).
- Q: Does Switch user stay? → A: Yes, exactly as approved in VM-001-FR-023: confirm, end the session as sign-out does, return to sign-in. No impersonation and no stored passwords.
- Q: What does the profile control show? → A: The staff member's profile picture, or the default avatar when there is none (VM-001-FR-032), replacing initials.
- Q: What does a project open to? → A: The milestone Kanban board (VM-002-FR-018), as the first and default tab, under a summary header.
- Q: Does a screenshot approve the feature it shows? → A: No. Screenshots give visual treatment only; for example the client progress report preview does not approve client reporting or sharing.

### Session 2026-12-02

- Q: When a page has one of the uploaded screenshots, how strictly must it match? → A: Exactly: layout, proportions, spacing, density, header, tile and table arrangement, typeface, colour and components at the screenshot's width. Only unapproved features are left out (the layout closes up) and real data differs. Any other difference needs the Product Owner's written approval before it is built (FR-005).
- Q: What do "no dead space" and "fits the screen" mean? → A: Screenshot density on every page: content fills the window with about 20 px side margins up to 1440 px, no centred column with empty side bands, a compact page header, panels sized to their content, empty lists collapsed to one line, and at 1280×800 the dashboard figures and the top of its main table visible without scrolling (FR-041).
- Q: What happens to DEV-10 to DEV-15? → A: All six are withdrawn. The pages are built as the screenshots show: the ICON wordmark, filter chips (approved filters only), the project header and tab layout (approved fields and tabs only), the name beside the profile picture, the screenshots' typeface, and the two-panel sign-in (the unapproved tagline copy left out).
- Q: How is a match proven, and how are pages without a screenshot handled? → A: A side-by-side image of screenshot and built page at the screenshot's width, signed off by the Product Owner before the module is complete. Pages without a screenshot are shown as mock-ups built from the nearest screenshot's layout and approved before they are built; this decides DEC-04 (FR-042, FR-043).
- Q: Which specifications carry this rule? → A: All ten, VM-001 to VM-010. VM-005 holds it; every other specification has one requirement pointing here.

## Roles and permissions

Presentation only. Controls show only to roles the owning module allows, and the server still decides. Staff management and invitations show only to Administrators (VM-001). Client finance controls and amounts follow VM-006.

## User Scenarios & Testing

### User Story 1 - Move around easily (Priority: P1)

Staff always know where they are and reach any area from the top bar.

**Why this priority**: every other journey uses it.

**Independent Test**: visit every page by mouse and by keyboard at 1280 and 390 pixels, as each role.

**Acceptance Scenarios**:

1. **Given** any signed-in page at desktop width, **When** it opens, **Then** a near-black top bar shows the product mark, Dashboard, Projects and Vendors (and Staff for Administrators), the current one marked in yellow, global search and the profile control.
2. **Given** an Office Team member or Accountant, **When** any page opens, **Then** no staff-management or invitation control is shown.
3. **Given** phone width, **When** the menu control is used, **Then** the same destinations open in a panel usable by touch and keyboard.
4. **Given** a vendor, project or import page, **When** it opens, **Then** breadcrumbs lead back.
5. **Given** unsaved typed changes, **When** leaving, **Then** confirmation is asked.
6. **Given** a staff member with no profile picture, **When** the profile control shows, **Then** it shows the default avatar.

### User Story 2 - Work a project from its Kanban board (Priority: P1)

Staff open a project and land on its milestone board.

**Why this priority**: the main work view approved in VM-002.

**Independent Test**: open a project with milestones and standalone tasks on desktop and phone, and move a task by drag and by menu.

**Acceptance Scenarios**:

1. **Given** a project, **When** it is opened, **Then** a summary header shows progress, health, milestones completed and overdue milestones, and the Board tab is selected.
2. **Given** the board, **When** shown, **Then** each milestone is a horizontal section with Not Started, In Progress and Done columns, followed by a Standalone Tasks section.
3. **Given** a collapsed milestone, **When** shown, **Then** its name, status, target date, overdue days if overdue, responsible vendors, progress and task count stay visible.
4. **Given** a task, **When** moved by drag-and-drop or by its action menu, **Then** its status changes; **When** the save fails, **Then** the card returns to its column with a clear message.
5. **Given** a milestone, **When** viewed, **Then** there is no control to mark it Done or Completed, and no task shows a date or overdue flag.
6. **Given** phone width, **When** the board is used, **Then** every status group of a milestone is reachable without sideways page scrolling, and tasks move through the action menu.
7. **Given** a dashboard link to a milestone, **When** followed, **Then** the board opens at that milestone, expanded.
8. **Given** another tab, **When** chosen and the page reloaded, **Then** the same tab shows.

### User Story 3 - Read pages quickly (Priority: P1)

Staff scan lists, details and statuses without effort.

**Why this priority**: the main usability problem to solve.

**Independent Test**: compare each referenced page side by side with its screenshot at the screenshot's width, and each other page with its mock-up approved before build.

**Acceptance Scenarios**:

1. **Given** a page with a POC screenshot, **When** compared at the same width, **Then** layout, proportions, spacing, density, hierarchy, typeface, colour and components match exactly; the only differences are unapproved features left out (the layout closing up), real data, and formats another approved specification requires.
2. **Given** a list page, **When** it opens, **Then** records come before the add form, which opens on request with focus on its first field.
3. **Given** a milestone status, project status, health, assignment status or financial state, **When** shown on any page, **Then** it has its own text and the treatment in the status table, and is never shown where another kind is expected.
4. **Given** loading, empty, error or success, **When** it occurs, **Then** the shared pattern for that state shows.
5. **Given** any page at 1280 by 800 pixels, **When** it opens, **Then** content fills the width with about 20 pixel side margins, no empty side band or empty panel area shows, and on the dashboard the figure tiles and the top of the main table are visible without scrolling.

### User Story 4 - Complete actions with confidence (Priority: P1)

Staff know what an action will do and whether it worked.

**Why this priority**: prevents mistakes with important records.

**Independent Test**: save, fail, archive, restore and remove on each record type.

**Acceptance Scenarios**:

1. **Given** a refused save, **When** it returns, **Then** each field and problem is named in plain language and typed values stay.
2. **Given** removing a vendor from a project, **When** the confirmation shows, **Then** it says the vendor leaves its milestones, its schedules on the project are archived, its section assignments end, and nothing is deleted.
3. **Given** archiving, **When** the confirmation shows, **Then** it names the record and says it is kept and can be restored.
4. **Given** a successful action, **When** it finishes, **Then** a short message names the record and action.

### User Story 5 - Use it on any device and with any ability (Priority: P1)

Everyone can use every page.

**Why this priority**: staff work on phones; accessibility is a PRD requirement.

**Independent Test**: complete each core journey at 390 pixels and by keyboard only.

**Acceptance Scenarios**:

1. **Given** widths of 375, 390, 768 and 1280 pixels, **When** any page opens, **Then** it does not scroll sideways and every action is reachable.
2. **Given** keyboard only, **When** any journey is completed, including moving a task, **Then** focus is always visible and in order.
3. **Given** an automated accessibility check, **When** each page is checked, **Then** no WCAG 2.2 A or AA violation is reported.

### User Story 6 - See progress and completion (Priority: P3)

Staff get a small, useful sense of progress.

**Why this priority**: motivating, but not essential.

**Independent Test**: move the last open task to Done.

**Acceptance Scenarios**:

1. **Given** a task is moved to Done, **When** it saves, **Then** the message names the task and shows the project progress VM-002 supplies.
2. **Given** the last task that is not Done becomes Done, **When** it saves, **Then** the project shows "All tasks done" with a subtle mark and its status is unchanged.
3. **Given** a project with no tasks, **When** it opens, **Then** no completion cue shows.
4. **Given** no overdue milestones on active projects, **When** the dashboard opens, **Then** it says so positively.

### Edge Cases

- Very long milestone, task, vendor or project names wrap without breaking the layout.
- A milestone with many tasks: columns scroll within the section, not the page.
- A task is reopened after "All tasks done": the cue disappears.
- A drag is dropped outside any column: nothing changes.
- Reduced-motion preference: no animation, including drag effects.
- 200% zoom: no loss of content or actions.
- A screenshot shows an unapproved feature: only its visual treatment is used; the feature is left out and the rest of the layout closes up, leaving no empty space where it was.

## Requirements

### Functional Requirements

#### Visual language

- **VM-005-FR-001** [Superseded | PRD FR-16, 7.2 | H 005/FR-033]: One set of named colour tokens MUST be used: near-black navigation and prominent headers, warm off-white page backgrounds, white cards with subtle grey borders and restrained rounding, and yellow for active navigation, highlights, progress and selected actions. Primary buttons MUST be near-black with white text; a yellow button MAY mark one attention action per page. Yellow MUST NOT be a page or large-panel background, or text on a light background.
- **VM-005-FR-002** [Preserved | PRD FR-16 | H 005/FR-034, 005/FR-035]: Buttons, inputs, cards, tables, badges, menus, dialogs and messages MUST each have one style with hover, active, focus and disabled states. Type, spacing and radii MUST each follow one scale.
- **VM-005-FR-003** [Improved | PRD FR-16, 9.4 | H 005/FR-036, 004/FR-029]: Every status MUST show its own text in a pill with the treatment below. Each kind of status MUST appear only where that kind is meant: milestone status on milestones, task status on tasks, project status and health as two separate pills on projects, assignment status on vendor links, financial states on financial records.

  | Treatment | Colour | Statuses from VM-001, VM-002 and VM-004 |
  |---|---|---|
  | Neutral | Grey | Not Started (task, milestone, assignment), Planned, On hold, No milestones, Archived |
  | Under way | Soft yellow | In Progress (task, milestone, assignment), Active, Ongoing |
  | Complete | Green | Done, Completed (milestone, project, assignment, health) |
  | Late | Amber | Overdue (with days), Delayed |
  | Refused | Red | Error messages |

  Staff account and invitation statuses MUST show exactly the statuses and marks VM-001 defines, only where VM-001 shows them (staff management, Administrators only, VM-005-FR-032). VM-005 MUST NOT add, rename or merge any of them. Treatments:

  | Treatment | VM-001 account and invitation statuses | VM-001 source |
  |---|---|---|
  | Neutral | Pending invitation; Replaced (an invitation superseded by a fresh one, an invitation status rather than an account state); Revoked | VM-001-FR-008, FR-036, FR-037 |
  | Under way | Active (invitation accepted, account active); Awaiting verification (contact OTP not yet completed) | VM-001-FR-036; Section 15.1, AUD-15.2 and AUD-15.7 |
  | Late | Expired invitation; Requires contact correction; Password change required | VM-001-FR-003, FR-036; Section 15.1, AUD-15.5 and AUD-15.7; VM-001-FR-072 |

  "Awaiting verification", "Requires contact correction" and "Password change required" are marks on an account, not separate account states; each shows beside the account's own status. If VM-001 adds or renames a status, this table follows VM-001.

  Financial records MUST show exactly the states and labels VM-006 supplies. VM-005 MUST NOT add, rename, merge or redefine any financial state. Treatments for the VM-006 states:

  | Treatment | VM-006 states and labels |
  |---|---|
  | Neutral | Draft, Withdrawn, Cancelled, Reversed, the "superseded" label on an earlier approval, and the label "Matches superseded approval (revision n)" shown beside a purchase order's own state pill (VM-006-FR-031; SET-12) |
  | Under way | Submitted, Under review. A Submitted record also carries the text "Awaiting verification" (VM-006-FR-044); this is a label, not a separate state |
  | Complete | Verified, Approved |
  | Refused | Rejected |

  "Needs closing: approval superseded" is a plain list heading with no status pill or colour (VM-006-FR-031; SET-12). If VM-006 adds or renames a state, this table follows VM-006.

- **VM-005-FR-004** [New | PRD 7.2]: Headings MUST be bold and compact and figures aligned so columns compare easily, following the screenshots.
- **VM-005-FR-005** [Clarified 2026-12-02 | PRD 7.3]: Each page with a screenshot in `docs/images/` (`Screenshot 2026-11-19 122618.png` to `Screenshot 2026-11-19 123224.png`) MUST match that screenshot exactly at the screenshot's width: layout and arrangement, proportions, spacing, density, page header, tile, table and panel arrangement, typeface, colour and components. The only permitted differences are (a) features the PRD has not approved, which are left out with the layout closing up, (b) real data, such as names, counts and which approved figures exist, and (c) formats another approved specification requires, such as dates (FR-022) and exact amounts (VM-006). Any other difference MUST be approved in writing by the Product Owner before it is built; recording a deviation afterwards does not approve it.
- **VM-005-FR-041** [Clarified 2026-12-02 | PRD 7.3, 9.4]: Every page MUST have the screenshots' density, with no dead space. Content MUST fill the window width with about 20 pixel side margins up to 1440 pixels, with no centred column leaving empty side bands. The page header MUST be compact: title, one line of facts, actions on the right, and no label above the title. Panels MUST size to their content and sit side by side to fill the row; no panel may be stretched to match a taller neighbour, and an empty list MUST collapse to its one-line message. At 1280 by 800 pixels the dashboard's figure tiles and the top of its main table MUST be visible without scrolling.
- **VM-005-FR-042** [Clarified 2026-12-02 | PRD 7.3]: A page without a screenshot (vendor detail, Kanban board, profile, phone layouts, dialogs, loading, empty and error states) MUST be shown to the Product Owner as a mock-up built from the nearest screenshot's layout and approved before it is built. Phone layouts at 390 pixels MUST be the same layout stacked, with the same density.
- **VM-005-FR-043** [Clarified 2026-12-02 | PRD 7.3]: Each page with a screenshot MUST have a side-by-side image of the screenshot and the built page at the screenshot's width in the module's `verification.md`. A module is not complete until the Product Owner signs these off.

#### Shell and navigation

- **VM-005-FR-006** [Superseded | PRD 7.3 | H 004/FR-025]: Navigation MUST be one level in a top bar, replacing the sidebar, marking the current section. It MUST show only existing areas: Dashboard, Projects, Vendors and, for Administrators, Staff. Every page reachable today MUST stay reachable.
- **VM-005-FR-007** [Improved | PRD FR-16 | H 004/FR-024, 005/FR-030, 005/FR-031]: A profile control at the top right MUST show the staff member's profile picture, or the default avatar when there is none (VM-001-FR-032), with the staff member's name beside it as in the screenshots, and an accessible name of their name and role. It MUST open a keyboard-usable menu with name, role, verified contact details, account date, Profile, Change password, Switch user (VM-001-FR-023) and Sign out.
- **VM-005-FR-008** [Preserved | PRD FR-16 | H 005/FR-038]: Vendor, project and import pages MUST show breadcrumbs.
- **VM-005-FR-009** [New | PRD 3.1, 9.4]: At phone width the top bar MUST collapse to a menu control that opens the same destinations, closes on selection and Escape, and returns focus.
- **VM-005-FR-032** [New | PRD FR-13, FR-16]: Staff-management, invitation and role controls MUST show only to Administrators. Switch user MUST only end the session and return to sign-in; no control may let one staff member act as another.

#### Project page and Kanban board

- **VM-005-FR-013** [Improved | PRD 7.4]: A project MUST open to its Kanban board (VM-002-FR-018) as the first and default tab, below a summary header showing progress, health, milestones completed and overdue milestones (VM-004-FR-018). The header and tabs MUST use the layout of `Screenshot 2026-11-19 123028.png`, showing only approved fields and tabs. Other existing project areas MUST be in further labelled tabs. Every area, its links from other pages and its place on reload MUST be kept. The List/Timeline view (VM-002-FR-032) MUST be a view switch within the Board tab.
- **VM-005-FR-033** [New | PRD FR-06, FR-16]: The board MUST show each milestone as a horizontal section with Not Started, In Progress and Done columns, then a Standalone Tasks section. Sections MUST collapse and expand; a collapsed section MUST still show name, status, target date, overdue days when overdue, responsible vendors, progress and task count (VM-002-FR-024). Completed milestones MAY start collapsed.
- **VM-005-FR-034** [New | PRD FR-06, 9.4]: Task cards MUST move by drag-and-drop and by an action menu offering the other two statuses, operable by keyboard and touch (VM-002-FR-022, FR-023). A failed save MUST return the card to its column with a plain message.
- **VM-005-FR-035** [New | PRD FR-06]: Milestone status and progress MUST be shown read-only. No control may mark a milestone Done or Completed, or set a progress percentage (VM-002-FR-026, FR-031).
- **VM-005-FR-036** [New | PRD FR-06]: Task cards MUST show no date and no overdue flag. Tasks in a milestone MUST show the milestone's responsible vendors; standalone tasks MUST show Firm team (VM-002-FR-015).
- *VM-005-FR-033 and FR-037 are amended for the VM-002 board by SET-29 (2026-12-02): milestone cards in Not Started, In Progress and Completed columns by derived status, tasks expanding within the card, and a visual board on phones (columns with horizontal scrolling or another clearly visual arrangement), never a data table.*
- *Superseded for the VM-002 board by SET-30 (2026-12-02), recorded as an explicit amendment; the wording of FR-033, FR-034 and FR-037 above and below is kept as the approved baseline: tasks move between Not Started, In Progress and Done groups inside an expanded milestone card (drag-and-drop and action menu, keyboard and touch); milestone cards are not draggable; standalone tasks sit in a separate card below the columns with three status lanes; on phones the three columns stay side by side and scroll sideways.*
- **VM-005-FR-037** [New | PRD FR-06, 9.4]: At phone width, each milestone section MUST show its three status groups one below another, each with its count, without sideways page scrolling. Task status MUST be changeable by the action menu, and drag-and-drop MUST remain available wherever the device supports it (VM-002-FR-022).
- **VM-005-FR-038** [New | PRD FR-15]: A dashboard or overview link to a milestone MUST open the board at that milestone, expanded, showing its tasks.

#### Page patterns and forms

- **VM-005-FR-010** [Preserved | PRD 7.4 | H 005/FR-001, 005/FR-002]: List pages MUST show records before the add form, which opens by a button and takes focus.
- **VM-005-FR-011** [Preserved | PRD 7.4 | H 005/FR-003]: Forms MUST group fields under headings and keep every field, rule and message.
- **VM-005-FR-012** [Preserved | PRD 7.4 | H 005/FR-007]: Leaving a form with unsaved typed changes MUST ask for confirmation. This covers the forms covered today and the new profile, milestone and task forms.
- **VM-005-FR-014** [New | PRD 7.4]: Tables MUST have readable headers, right-aligned amounts and counts, and a phone layout in which each value keeps its label.
- **VM-005-FR-015** [New | PRD 7.4]: Sections and vendor links MUST be scannable as cards or rows with one clear primary action each, keeping VM-004 behaviour. Section assignments MUST NOT be presented as milestone or task responsibility.
- **VM-005-FR-039** [New | PRD 7.4]: Project work MUST be called Milestone and Task. "Target date" applies only to milestones. "Activity", "item" and task "deadline" MUST NOT be used for project work.

#### Feedback and action safety

- **VM-005-FR-016** [Preserved | PRD 7.4 | H 004/FR-026, 005/FR-044]: A successful action MUST show a short message naming the record and action.
- **VM-005-FR-017** [Preserved | PRD 7.4 | H 004/FR-027]: Refusals MUST name fields and problems plainly, say when a role is not allowed, and never show internal details.
- **VM-005-FR-018** [Preserved | PRD 7.4 | H 004/FR-031]: Each empty list MUST state its message and, where allowed, the next action, using the wording the owning module gives.
- **VM-005-FR-019** [Preserved | PRD 7.4 | H 005/FR-039]: Loading MUST show placeholders in the shape of the content.
- **VM-005-FR-020** [Improved | PRD 7.4, 9.2 | H 005/FR-043, 005/FR-028]: Archiving, removing and switching user MUST ask for confirmation, operable by keyboard with focus returned. Each confirmation MUST describe the action's actual consequence as the owning module defines it. Archive and removal confirmations MUST name the record and its consequences, for example VM-004-FR-003 for removing a vendor from a project, and MUST say that nothing is deleted where that is true of the action. The Switch user confirmation MUST say that the current session ends and the sign-in screen opens (VM-001-FR-023). Restoring MUST NOT ask.
- **VM-005-FR-021** [Preserved | PRD 7.4 | H 005/FR-027]: Archived records MUST carry the shared badge and muted style and say they are kept and restorable.
- **VM-005-FR-022** [Preserved | PRD FR-16 | H 005/FR-042]: Dates MUST show day, short month and year, and date-times 24-hour, in India Standard Time.
- **VM-005-FR-023** [New | PRD 7.4]: If one part of a page fails to load, that part MUST say so and offer retry while the rest works.
- **VM-005-FR-040** [New | PRD 9.2]: The interface MUST offer no permanent deletion of any record beyond what an approved specification allows, such as a staff member removing their own profile picture, which VM-001 approves (VM-001 US-04 scenario 4; FR-027, FR-032). Financial actions MUST show only to roles VM-006 allows, MUST ask for the reasons VM-006 requires, and amounts MUST show only as VM-006 supplies them.

#### Accessibility and responsiveness

- **VM-005-FR-024** [Improved | PRD 9.4 | H 005/FR-041]: The application MUST meet WCAG 2.2 AA, including 4.5:1 for body text, 3:1 for large text, icons and control edges, and a visible focus indicator on every control and on near-black surfaces.
- **VM-005-FR-025** [Preserved | PRD 9.4 | H 004/FR-028, 005/FR-040]: Status MUST be text as well as colour. Icon-only controls MUST have a name and tooltip, and hover MUST NOT hide information available nowhere else.
- **VM-005-FR-026** [Improved | PRD 9.4 | H 004/FR-030, 005/FR-045]: Every page MUST work at 375, 390, 768 and 1280 pixels without sideways scrolling. Visual comparison uses screenshot widths where they exist, otherwise 1280 and 390.
- **VM-005-FR-027** [New | PRD 9.4]: Touch targets MUST be at least 44 pixels on phones, and content MUST stay usable at 200% zoom and with reduced motion.

#### Progress cues

- **VM-005-FR-028** [Improved | PRD 7.5]: When a task moves to Done, the message MUST name it and show the project progress supplied by VM-002-FR-030. When that progress is 100% with at least one task, the project MUST show "All tasks done" without changing any status. No cue shows for a project with no tasks.
- **VM-005-FR-029** [Improved | PRD 7.5]: The dashboard MUST say positively when no active project has an overdue milestone. No missing-update message may appear.
- **VM-005-FR-030** [New | PRD 7.5]: Cues MUST be worked out from existing records, store nothing, compare no people, and use no points, streaks, badges or leaderboards.
- **VM-005-FR-031** [New | PRD 3.1]: The overhaul MUST NOT change any permission, calculation, validation or stored record.

### Key Entities

None. This module stores nothing.

### Page coverage

| Screenshot | Shows | Used for | Not approved by it |
|---|---|---|---|
| `Screenshot 2026-11-19 122618.png` | Sign-in | Sign-in, forgot-password and invitation-acceptance layout: the dark panel and light form panel as shown, the unapproved tagline copy left out | SMS code sign-in; sign-in stays identifier and password (VM-001-FR-011) |
| `Screenshot 2026-11-19 122654.png` | Invite team | Staff and invitation page table and pill styling | Setup wizard, extra roles, "Sees money", Tally |
| `Screenshot 2026-11-19 122724.png` | Dashboard | Dashboard layout with VM-004 figures | Vendor pending, cost versus plan, quotes waiting, Tally upload, contract value |
| `Screenshot 2026-11-19 122809.png` | Projects list | Projects, Vendors, Client advances and Import history lists, with filters as chips in the screenshot's style (approved filters only) | Project codes, type, lead, stage |
| `Screenshot 2026-11-19 122900.png` | New project form | Add and edit forms | Work packages, project lead, contract value |
| `Screenshot 2026-11-19 123028.png` | Project detail timeline | Project header, tabs and cards around the Kanban board | Gantt bars (VM-002 out of scope) |
| `Screenshot 2026-11-19 123103.png` | BOM / modular kitchen | Table pattern for Client finance, schedules, pricing and imports | Bills of materials and quote requests (VM-008) |
| `Screenshot 2026-11-19 123224.png` | Client progress report preview | Card and document styling for history and documents | Client reports, external sharing or WhatsApp links |

Pages without a screenshot (vendor detail, Kanban board, profile, phone layouts, dialogs, loading, empty and error states) are approved as mock-ups before they are built (FR-042; DEC-04 decided 2026-12-02).

## Success Criteria

- **SC-001**: Every page in the coverage table has a side-by-side comparison with its screenshot at the screenshot's width, signed off by the Product Owner with no unapproved difference, and every other page matches its mock-up approved before build.
- **SC-006**: At 1280 by 800 pixels no page shows an empty side band, a panel stretched beyond its content, or empty space left by an omitted feature (FR-041).
- **SC-002**: Automated accessibility checks (Playwright, DEC-19) report no WCAG 2.2 A or AA violation on any page, and the required manual accessibility review finds no unresolved issue. Automated checks supplement the manual review and do not certify full WCAG conformance.
- **SC-003**: At least 4 of 5 pilot users complete each core journey, including moving a task, without help.
- **SC-004**: Every page reachable before the overhaul is reachable after it.
- **SC-005**: No existing behavioural test is weakened. Style tests change only where FR-001, FR-003 or FR-006 supersede them.

## Test scenarios

Beyond the acceptance scenarios: long text; 200% zoom; reduced motion; keyboard-only journeys including moving a task; focus on near-black surfaces; deep links into project tabs and milestones; tables as cards at 390 pixels; board at 375 pixels; failed task move; partial page failure; each role's navigation; profile with and without a picture; every status shown with its own text and treatment.

## Dependencies

- VM-001 to VM-004 and VM-006 supply content and rules. Style foundations come first; pages follow module by module. The Kanban board presentation needs VM-002's milestone and task model.

## Out of scope

- [Superseded | PRD 7.2 | H 005/FR-048] The historical ban on logo and name changes is replaced by the approved direction: the ICON wordmark shown in the screenshots is used until ICON supplies brand files (DEC-05). Budgets, quotations to vendors, reminders and acting as another person stay excluded.
- Any feature shown in a screenshot that the PRD has not approved, including client reports and external sharing.
- Manual milestone completion, task dates, task overdue flags and missing-update messages.
- Dark mode. Native or offline use.

## Recommendations (not requirements)

- A milestone-completion acknowledgement is listed in VM-002 as a recommendation awaiting approval, so it is not included here.
- Board filters, quick-add task and density options (VM-002 recommendations) would need approval before VM-005 presents them.

## Assumptions and unresolved decisions

- ASM-02: the screenshots' typeface MUST be used; it is identified by eye and the plan names it. Phone touch targets reach 44 pixels by padding, not by changing the type (FR-027).
- DEC-04 (decided 2026-12-02): pages without a screenshot are approved as mock-ups before they are built (FR-042). DEC-05: ICON brand files; until then the screenshots' ICON wordmark is used.
- DEC-19 (decided 2026-11-30): Playwright is the browser functional and regression testing tool, for development and CI only. Manual visual and accessibility reviews remain required; automated checks supplement them and do not certify full WCAG conformance.
